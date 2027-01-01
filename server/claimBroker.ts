import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * Leva o "BINGO!" do celular até a tela do sorteio (que é quem sabe o que saiu) e devolve a resposta.
 * A tela se conecta por 127.0.0.1; o celular nunca fala com ela direto.
 */
export interface ClaimAnswer {
  kind: string;
  message: string;
}

const MAX_PENDING = 20;

export function createClaimBroker(timeoutMs = 8000) {
  const screens = new Set<ServerResponse>();
  const pending = new Map<string, (answer: ClaimAnswer) => void>();

  /** Canal aberto pela tela do sorteio (eventos do servidor). */
  const connect = (req: IncomingMessage, res: ServerResponse) => {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
    res.write(': conectado\n\n');
    screens.add(res);
    const ping = setInterval(() => res.write(': vivo\n\n'), 25000);
    req.on('close', () => {
      clearInterval(ping);
      screens.delete(res);
    });
  };

  const ask = (code: string): Promise<ClaimAnswer> => {
    // Com duas abas abertas, responde a mais recente
    const screen = [...screens].pop();
    if (!screen || pending.size >= MAX_PENDING) {
      return Promise.resolve({ kind: 'offline', message: 'O sorteio não respondeu. Grite o bingo!' });
    }
    const id = randomUUID();
    return new Promise((resolve) => {
      const timer = setTimeout(() => finish({ kind: 'offline', message: 'O sorteio não respondeu. Grite o bingo!' }), timeoutMs);
      const finish = (answer: ClaimAnswer) => {
        clearTimeout(timer);
        pending.delete(id);
        resolve(answer);
      };
      pending.set(id, finish);
      screen.write(`data: ${JSON.stringify({ id, code })}\n\n`);
    });
  };

  const answer = (id: string, reply: ClaimAnswer) => pending.get(id)?.(reply);

  return { connect, ask, answer };
}
