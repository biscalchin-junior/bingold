import http from 'node:http';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';
import { createCardHandler, lanAddress } from './cardServer';

const ipv4 = (address: string) => [{ address, family: 'IPv4', internal: false } as never];

describe('servidor das cartelas', () => {
  it('usa o endereço do Wi-Fi e ignora placa virtual', () => {
    expect(
      lanAddress({ 'vEthernet (WSL)': ipv4('172.25.160.1'), Ethernet: ipv4('192.168.0.9'), 'Wi-Fi': ipv4('192.168.1.5') })
    ).toBe('192.168.1.5');
  });

  it('não escolhe endereço público nem inventa um', () => {
    expect(lanAddress({ 'Wi-Fi': ipv4('8.8.8.8') })).toBeNull();
  });

  it('entrega só a página da cartela', async () => {
    const server = http.createServer(createCardHandler(path.resolve(process.cwd(), 'public/cartela.html')));
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const status = async (route: string, method = 'GET') => (await fetch(base + route, { method })).status;

    expect(await status('/')).toBe(200);
    expect(await status('/cartela.html?v=1')).toBe(200);
    expect(await status('/api/fish-tts', 'POST')).toBe(404);
    expect(await status('/../package.json')).toBe(404);
    expect(await status('/src/App.tsx')).toBe(404);
    server.closeAllConnections();
    server.close();
  });
});
