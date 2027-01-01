import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { ClaimAnswer } from './claimBroker';

/**
 * Servidor das cartelas digitais. É o único pedaço do Bingold visível no Wi-Fi: entrega a página
 * da cartela e recebe o aviso de bingo (só o código). O bingo e a chave da Fish ficam em 127.0.0.1.
 */
export const CARD_SERVER_PORT = 3120;

const VIRTUAL_ADAPTERS = /vethernet|virtual|vmware|vbox|docker|wsl|loopback|bluetooth|hamachi|tailscale|zerotier|vpn/i;

export interface CardServerStatus {
  /** Endereço que o celular abre, ou null quando não há como. */
  url: string | null;
  error: string | null;
}

/** Endereço do computador na rede de casa (Wi-Fi antes do cabo); nunca 0.0.0.0 nem placa virtual. */
export function lanAddress(interfaces: NodeJS.Dict<os.NetworkInterfaceInfo[]> = os.networkInterfaces()): string | null {
  const isPrivate = (ip: string) => /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
  const candidates = Object.entries(interfaces)
    .filter(([name]) => !VIRTUAL_ADAPTERS.test(name))
    .flatMap(([name, list]) =>
      (list ?? [])
        .filter((i) => i.family === 'IPv4' && !i.internal && isPrivate(i.address))
        .map((i) => ({ name, address: i.address }))
    );
  const wifi = candidates.find((c) => /wi-?fi|wlan|sem fio/i.test(c.name));
  return (wifi ?? candidates[0])?.address ?? null;
}

const CODE = /^[A-HJ-NP-Z2-9]{4}$/;
/** Um celular não consegue avisar em rajada. */
const CLAIM_INTERVAL_MS = 1500;

type Ask = (code: string) => Promise<ClaimAnswer>;

function readCode(req: http.IncomingMessage): Promise<string | null> {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk: Buffer) => {
      body += chunk.toString('utf8');
      if (body.length > 200) {
        resolve(null);
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        const { code } = JSON.parse(body) as { code?: unknown };
        resolve(typeof code === 'string' && CODE.test(code) ? code : null);
      } catch {
        resolve(null);
      }
    });
    req.on('error', () => resolve(null));
  });
}

/** Só a página da cartela e o aviso de bingo; qualquer outro caminho ou método é recusado. */
export function createCardHandler(pageFile: string, ask?: Ask): http.RequestListener {
  const lastClaim = new Map<string, number>();

  const reply = (res: http.ServerResponse, status: number, answer: ClaimAnswer) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(answer));
  };

  return async (req, res) => {
    const route = (req.url ?? '/').split('?')[0];

    if (ask && req.method === 'POST' && route === '/bingo' && req.headers['content-type']?.includes('application/json')) {
      const from = req.socket.remoteAddress ?? '';
      const now = Date.now();
      if (now - (lastClaim.get(from) ?? 0) < CLAIM_INTERVAL_MS) {
        reply(res, 429, { kind: 'wait', message: 'Espere um instante e toque de novo.' });
        return;
      }
      lastClaim.set(from, now);
      const code = await readCode(req);
      if (!code) reply(res, 400, { kind: 'invalid', message: 'Código inválido.' });
      else reply(res, 200, await ask(code));
      return;
    }

    const allowed = (req.method === 'GET' || req.method === 'HEAD') && (route === '/' || route === '/cartela.html');
    if (!allowed) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Não encontrado');
      return;
    }
    try {
      const page = fs.readFileSync(pageFile);
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
      });
      res.end(req.method === 'HEAD' ? undefined : page);
    } catch {
      res.writeHead(500);
      res.end();
    }
  };
}

export function createCardServerController(ask?: Ask, pageFile = path.resolve(process.cwd(), 'public/cartela.html')) {
  let server: http.Server | null = null;
  let host = '';

  const close = () => {
    server?.closeAllConnections();
    server?.close();
    server = null;
    host = '';
  };

  /** Liga (ou religa, se o endereço do computador mudou) e diz o endereço atual. */
  const ensure = (): Promise<CardServerStatus> => {
    const address = lanAddress();
    if (!address) {
      close();
      return Promise.resolve({ url: null, error: 'O computador não está ligado a um Wi-Fi ou rede de casa.' });
    }
    const url = `http://${address}:${CARD_SERVER_PORT}/`;
    if (server?.listening && host === address) return Promise.resolve({ url, error: null });

    close();
    return new Promise((resolve) => {
      const next = http.createServer(createCardHandler(pageFile, ask));
      next.once('error', (err: NodeJS.ErrnoException) => {
        resolve({
          url: null,
          error:
            err.code === 'EADDRINUSE'
              ? `A porta ${CARD_SERVER_PORT} já está em uso. Feche a outra janela do bingo.`
              : `Não consegui ligar o servidor das cartelas (${err.code ?? 'erro'}).`,
        });
      });
      next.listen(CARD_SERVER_PORT, address, () => {
        server = next;
        host = address;
        console.log(`[cartelas] celulares no mesmo Wi-Fi: ${url}`);
        resolve({ url, error: null });
      });
    });
  };

  return { ensure, close };
}
