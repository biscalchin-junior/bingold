import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

/**
 * Servidor das cartelas digitais. É o único pedaço do Bingold visível no Wi-Fi e entrega
 * apenas a página da cartela: o bingo e a chave da Fish Audio ficam em 127.0.0.1.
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

/** Responde só a página da cartela; qualquer outro caminho ou método é recusado. */
export function createCardHandler(pageFile: string): http.RequestListener {
  return (req, res) => {
    const route = (req.url ?? '/').split('?')[0];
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

export function createCardServerController(pageFile = path.resolve(process.cwd(), 'public/cartela.html')) {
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
      const next = http.createServer(createCardHandler(pageFile));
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
