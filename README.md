# Bingold

Sorteador de bingo para jogar em família: globo animado, voz em português e repetição pausada para quem está anotando.

## O que faz

- Sorteia de 0 a 100, com cartela configurável e cartelinha na tela
- Canta os números em português, com opção de vozes neurais, de personagens ou a sua própria voz gravada
- Repete o último número ou todos, com pausa
- Auto-sorteio, desfazer, nova rodada e conferência de cartela
- Bordões e reclamações no estilo de apresentadores de TV

## Tecnologia

- **React 19** e **TypeScript**, com **Vite**
- **Canvas** para o globo e **Web Audio API** para os efeitos sonoros
- **Web Speech API**, **Piper TTS** (WebAssembly com ONNX Runtime) e, opcionalmente, **Fish Audio** para as vozes
- **IndexedDB** e **localStorage** para guardar áudios e o andamento do jogo
- **Vitest** para os testes
- Desenvolvido com auxílio de inteligência artificial (**Claude Code**, da Anthropic)

## Como rodar

Precisa do [Node.js](https://nodejs.org).

```bash
npm install
npm run dev
```

Abra `http://127.0.0.1:5173`.

As vozes de personagem precisam de uma chave da [Fish Audio](https://fish.audio), colada na tela do próprio app. Ela fica só no seu navegador.

Os trechos de áudio gravados não fazem parte deste repositório. Sem eles o jogo funciona normalmente. Para usar os seus, coloque arquivos MP3 em `public/sons/silvio/` com os nomes listados em `src/engine/SilvioBordoes.ts`.

## Testes

```bash
npm test
npm run build
```

## Créditos

Ideias de projetos abertos de bingo: [ngblaylock/bingo-caller](https://github.com/ngblaylock/bingo-caller), [marc-jones/bingo_caller](https://github.com/marc-jones/bingo_caller), [asl97/Bingo-Spinner](https://github.com/asl97/Bingo-Spinner) e [mihailgaberov/bingo-blower](https://github.com/mihailgaberov/bingo-blower).

Projeto de diversão, sem ligação com SBT, Disney, Fish Audio ou as pessoas e personagens citados.
