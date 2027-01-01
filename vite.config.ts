import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin, type PreviewServer, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { createCardServerController } from './server/cardServer';
import { createClaimBroker } from './server/claimBroker';

const ORT_FILES = ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm'];

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf-8');
        resolve(text ? (JSON.parse(text) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

/**
 * Plugins locais do Bingold:
 * 1) /ort/* — serve os binários locais exatos do onnxruntime-web para as vozes Piper IA
 * 2) /api/fish-tts e /api/fish-models — proxy local sem CORS para a API oficial da Fish Audio
 *    (vozes reais em PT-BR do Mickey, Pateta, Pato Donald e demais personagens)
 */
function bingoldBackendPlugin(): Plugin {
  const ortDistDir = path.resolve(process.cwd(), 'node_modules/onnxruntime-web/dist');

  const attachMiddlewares = (middlewares: {
    use: (
      route: string,
      handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => void
    ) => void;
  }) => {
    // 1. Binários locais ONNX WASM
    middlewares.use('/ort', (req, res, next) => {
      const cleanName = (req.url || '').split('?')[0].replace(/^\/+/, '');
      if (!ORT_FILES.includes(cleanName)) {
        next();
        return;
      }
      const filePath = path.join(ortDistDir, cleanName);
      if (!fs.existsSync(filePath)) {
        next();
        return;
      }
      res.setHeader(
        'Content-Type',
        cleanName.endsWith('.wasm') ? 'application/wasm' : 'application/javascript; charset=utf-8'
      );
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.end(fs.readFileSync(filePath));
    });

    // 2. Busca pública de modelos PT-BR no catálogo Fish Audio (sem necessidade de chave)
    middlewares.use('/api/fish-models', async (req, res) => {
      try {
        const parsedUrl = new URL(req.url || '/', 'http://127.0.0.1');
        const query = (parsedUrl.searchParams.get('q') || '').trim();
        const upstream = `https://api.fish.audio/model?title=${encodeURIComponent(query)}&language=pt&sort_by=task_count&page_size=12`;
        const response = await fetch(upstream);
        const body = await response.text();
        res.statusCode = response.status;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(body);
      } catch (err) {
        res.statusCode = 502;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            error: err instanceof Error ? err.message : 'Erro ao consultar catálogo Fish Audio.',
          })
        );
      }
    });

    // 3. Síntese TTS real via Fish Audio (resolve CORS e mantém a chave apenas no ambiente local)
    middlewares.use('/api/fish-tts', async (req, res) => {
      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Use POST em /api/fish-tts.' }));
        return;
      }

      try {
        const body = await readJsonBody(req);
        const headerKey =
          typeof req.headers['x-fish-api-key'] === 'string'
            ? req.headers['x-fish-api-key'].trim()
            : '';
        const apiKey = headerKey || (process.env.FISH_API_KEY || '').trim();

        if (!apiKey) {
          res.statusCode = 401;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              error: 'Chave da API Fish Audio não informada. Configure sua chave gratuita no Bingold.',
            })
          );
          return;
        }

        const text = typeof body.text === 'string' ? body.text.trim() : '';
        const referenceId = typeof body.reference_id === 'string' ? body.reference_id.trim() : '';
        const preferredModel =
          typeof body.model === 'string' && body.model.trim() ? body.model.trim() : 's2.1-pro-free';

        if (!text || !referenceId) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Campos text e reference_id são obrigatórios.' }));
          return;
        }

        const callFish = (modelHeader: string) =>
          fetch('https://api.fish.audio/v1/tts', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
              model: modelHeader,
            },
            body: JSON.stringify({
              text,
              reference_id: referenceId,
              format: 'mp3',
              mp3_bitrate: 192,
              latency: 'normal',
            }),
          });

        const fallbackOrder = [
          preferredModel,
          's2.1-pro-free',
          's3-pro-free',
          's3-pro',
          's2.1-pro',
          's1',
        ].filter((m, idx, arr) => arr.indexOf(m) === idx);

        let upstream: Response | null = null;
        let usedModel = preferredModel;
        let lastErrText = '';

        for (const candidateModel of fallbackOrder) {
          const attempt = await callFish(candidateModel);
          console.log(
            `[fish-tts] ref=${referenceId.slice(0, 8)} model=${candidateModel} -> HTTP ${attempt.status}`
          );
          if (attempt.ok) {
            upstream = attempt;
            usedModel = candidateModel;
            break;
          }
          lastErrText = await attempt.text().catch(() => '');
          upstream = attempt;
          // Se a chave é inválida (401), não adianta testar outros modelos
          if (attempt.status === 401) {
            break;
          }
        }

        if (!upstream || !upstream.ok) {
          const status = upstream?.status ?? 502;
          console.log(`[fish-tts] FAILED HTTP ${status}: ${lastErrText.slice(0, 200)}`);
          let friendly = `Fish Audio retornou erro HTTP ${status}.`;
          if (status === 401) {
            friendly =
              'Chave da API Fish Audio inválida ou revogada (HTTP 401). Confira se copiou a chave inteira em fish.audio/app/api-keys.';
          } else if (status === 402) {
            friendly =
              'A Fish Audio recusou por falta de créditos de API (HTTP 402). Verifique em fish.audio se sua conta tem saldo de API ou acesso ao modelo gratuito.';
          } else if (status === 429) {
            friendly = 'Limite temporário de requisições da Fish Audio atingido (HTTP 429). Aguarde alguns segundos e tente novamente.';
          }
          const detail = lastErrText ? ` Detalhe: ${lastErrText.slice(0, 220)}` : '';
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: `${friendly}${detail}` }));
          return;
        }

        const audioBuf = Buffer.from(await upstream.arrayBuffer());
        console.log(`[fish-tts] OK model=${usedModel} bytes=${audioBuf.length}`);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('X-Fish-Model-Used', usedModel);
        res.setHeader('Cache-Control', 'public, max-age=604800');
        res.end(audioBuf);
      } catch (err) {
        res.statusCode = 502;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            error: err instanceof Error ? err.message : 'Falha ao conectar com Fish Audio.',
          })
        );
      }
    });
  };

  /** Liga o servidor das cartelas junto com o bingo e informa o endereço à tela (só em 127.0.0.1). */
  const attachCardServer = (server: Pick<ViteDevServer, 'httpServer' | 'middlewares'> | PreviewServer) => {
    const claims = createClaimBroker();
    const cards = createCardServerController(claims.ask);
    server.middlewares.use('/api/bingo-avisos', claims.connect);
    server.middlewares.use('/api/bingo-resposta', async (req, res) => {
      if (req.method === 'POST' && req.headers['content-type']?.includes('application/json')) {
        const body = await readJsonBody(req);
        claims.answer(String(body.id), { kind: String(body.kind), message: String(body.message) });
      }
      res.statusCode = 204;
      res.end();
    });
    server.httpServer?.once('listening', () => void cards.ensure());
    server.httpServer?.once('close', cards.close);
    server.middlewares.use('/api/cartelas-rede', async (_req, res) => {
      const status = await cards.ensure();
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(status));
    });
  };

  return {
    name: 'bingold-backend',
    configureServer(server) {
      attachMiddlewares(server.middlewares);
      attachCardServer(server);
    },
    configurePreviewServer(server) {
      attachMiddlewares(server.middlewares);
      attachCardServer(server);
    },
    writeBundle(options) {
      const outDir = options.dir ? path.resolve(options.dir) : path.resolve(process.cwd(), 'dist');
      const targetDir = path.join(outDir, 'ort');
      fs.mkdirSync(targetDir, { recursive: true });
      for (const file of ORT_FILES) {
        const src = path.join(ortDistDir, file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, path.join(targetDir, file));
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), bingoldBackendPlugin()],
  optimizeDeps: {
    exclude: ['@mintplex-labs/piper-tts-web', 'onnxruntime-web'],
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
  },
});
