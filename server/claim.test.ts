import http from 'node:http';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';
import { createCardHandler } from './cardServer';
import { createClaimBroker } from './claimBroker';

const listen = async (server: http.Server) => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
};
const shout = (base: string, body: string) =>
  fetch(`${base}/bingo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });

describe('aviso de bingo do celular', () => {
  it('leva o código até a tela do sorteio e devolve a resposta', async () => {
    const broker = createClaimBroker();
    const screen = http.createServer(broker.connect);
    const phones = http.createServer(createCardHandler(path.resolve('public/cartela.html'), broker.ask));
    const [screenUrl, phoneUrl] = [await listen(screen), await listen(phones)];
    const events = (await fetch(screenUrl)).body!.getReader();
    await events.read();

    const response = shout(phoneUrl, JSON.stringify({ code: 'AB23' }));
    const event = new TextDecoder().decode((await events.read()).value);
    const { id, code } = JSON.parse(event.replace('data: ', ''));
    expect(code).toBe('AB23');
    broker.answer(id, { kind: 'won', message: 'BINGO!' });
    expect(await (await response).json()).toEqual({ kind: 'won', message: 'BINGO!' });

    // Aviso em rajada é recusado
    expect((await shout(phoneUrl, JSON.stringify({ code: 'AB23' }))).status).toBe(429);
    for (const server of [screen, phones]) {
      server.closeAllConnections();
      server.close();
    }
  });

  it('recusa conteúdo estranho e avisa quando o sorteio não está aberto', async () => {
    const broker = createClaimBroker();
    const phones = http.createServer(createCardHandler(path.resolve('public/cartela.html'), broker.ask));
    const base = await listen(phones);
    expect((await shout(base, '{"code":"<script>"}')).status).toBe(400);
    expect((await broker.ask('AB23')).kind).toBe('offline');
    phones.closeAllConnections();
    phones.close();
  });
});
