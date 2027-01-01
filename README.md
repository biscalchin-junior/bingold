# Bingold

Sorteador de bingo para jogar em família: globo animado, voz em português, vozes de personagens e cartelas no celular.
Roda só no seu computador; não precisa ser publicado na internet.

## Instalação (uma vez)

1. Instale o [Node.js](https://nodejs.org).
2. Baixe este repositório e, na pasta dele, rode `npm install`.

## Para ligar

No Windows, dê dois cliques em `ligar-bingo.cmd` (pode criar um atalho dele na área de trabalho). Ou rode:

```bash
npm run dev
```

O bingo abre em `http://127.0.0.1:5173`. **Deixe a janela preta aberta enquanto estiver jogando.** Para desligar, feche-a.

## Como jogar

| Quero | Faço |
| --- | --- |
| Sortear um número | **Sortear bola** (ou tecla Espaço) |
| Ouvir de novo o último | **Repetir Último** (ou tecla R) |
| Ouvir todos, com pausa, para quem está anotando | **Repetir Todos** (ou tecla T) |
| Sortear sozinho | **Auto-sorteio** |
| Devolver a última bola | **Desfazer** |
| Começar outra rodada | **Nova Rodada** (toque duas vezes para confirmar) |
| Voltar à rodada zerada sem querer | **Jogo Anterior** |
| Conferir quem bateu | **Conferir** |

Em **Configurar** ficam a voz, a faixa de números e o tamanho da cartela:

| Faixa | Números por cartela |
| --- | --- |
| 1 a 75 (padrão) ou 0 a 75 | 24 (com centro livre) |
| 1 a 100 ou 0 a 100 | 25 |
| 1 a 90 | 15 |

Também dá para escolher outra quantidade.

## Vozes

Em **Configurar → Voz do locutor**:

- **Sem conta:** vozes do navegador, vozes neurais (Piper) ou a sua própria voz gravada.
- **Personagens** (Mickey, Pateta, Donald, Silvio Santos, Dercy, Scooby-Doo, Salsicha, Cid Moreira, Tio Patinhas, Alvin, Simon, Theodore, Xaropinho e Chacrinha): precisam de uma chave grátis da [Fish Audio](https://fish.audio), colada em **Conta Fish Audio**. A chave fica só no seu navegador. É preciso internet para gerar as falas.
- **Versão da voz:** no cartão de cada personagem, toque em 1, 2, 3… para ouvir e escolher. A velocidade fica no mesmo cartão. Tudo é salvo sozinho.
- **Vozes Aleatórias:** cada número com um personagem; você escolhe quem participa.

Use o motor `s2.1-pro-free` (o padrão): cada fala leva cerca de 2 segundos. Se a Fish demorar mais de 6 segundos, o número sai na voz do navegador.

## Cartelas no celular

Os participantes jogam no próprio celular. O computador entrega a cartela pela rede Wi-Fi da casa.

### Preparação (uma vez, no computador)

No Windows, o Wi-Fi precisa estar como **rede privada**, senão o celular não alcança o computador:
**Configurações → Rede e Internet → Wi-Fi → propriedades da rede → Rede privada**.
Se o Windows perguntar se libera o **Node.js** na rede, permita em redes privadas.

Faça isso só no Wi-Fi da sua casa. Não use as cartelas no celular em Wi-Fi público.

### O que vale como vitória

Na janela **Cartelas**, marque o que vale na rodada: qualquer linha, qualquer coluna, diagonal, X, quatro cantos, moldura, L, T, cartela cheia ou **Meu desenho** (toque nas casas da grade). Só aparecem os desenhos que cabem no tamanho da cartela.

- Vale igual para todos e não muda depois que sai a primeira bola.
- Dá para marcar mais de um: cada desenho é um prêmio, que sai uma vez por rodada. Quem fechar na mesma bola empata.

### Em cada jogo (quem está sorteando)

1. Ligue o bingo e clique em **Cartelas**.
2. Escreva o nome (opcional), escolha de 1 a 6 cartelas e clique em **Liberar cartelas**.
3. Mostre o **QR code** para a pessoa, ou use **Copiar link** e mande para ela.
4. Quando alguém tocar em **BINGO!** no celular e os números tiverem saído, o sorteio **trava** e mostra quem ganhou. Clique em **Continuar sorteio** para seguir. Se preferir, abra **Conferir** e digite o **código** da cartela.
5. Na rodada seguinte as cartelas antigas não valem. Use **Liberar de novo para os mesmos** e mostre os novos QR codes.

### Para quem está jogando

1. Entre no **mesmo Wi-Fi** do computador.
2. Aponte a câmera para o QR code (ou abra o link).
3. Toque nos números que saírem; toque de novo para desmarcar.
4. Veja no alto o desenho que precisa fechar. Fechou? Toque em **BINGO!**. Se o aviso não chegar, grite e diga o **código** da cartela.
5. Deixe a página aberta.

Quem confere é o computador: marcar um número que não saiu não faz ninguém ganhar.

## Quando algo não funciona

| Problema | O que fazer |
| --- | --- |
| Sem som | Confira o volume do Windows e qual saída de som está escolhida. |
| Voz de personagem não sai | Confira a internet e a chave em **Conta Fish Audio**; o motor deve ser `s2.1-pro-free`. |
| "Port 5173 is already in use" | Feche o outro programa (ou a outra janela do bingo) e ligue de novo. |
| O celular não abre a cartela | Mesmo Wi-Fi (não o de visitantes), rede marcada como privada e bingo ligado. |
| A cartela não recarrega | O computador precisa estar ligado. As marcas continuam salvas no celular. |

## O que fica visível na rede

O bingo e o intermediário das vozes respondem só no próprio computador (`127.0.0.1`). No Wi-Fi, na porta 3120, existem apenas a página da cartela e o aviso de bingo, que aceita só o código de uma cartela. Nomes e números das cartelas ficam no computador e no celular de quem recebeu.

## Tecnologia

- **React 19** e **TypeScript**, com **Vite**
- **Canvas** para o globo e **Web Audio API** para os efeitos sonoros
- **Web Speech API**, **Piper TTS** (WebAssembly com ONNX Runtime) e, opcionalmente, **Fish Audio** para as vozes
- **qrcode-generator** para o QR code das cartelas
- **IndexedDB** e **localStorage** para guardar áudios e o andamento do jogo
- **Vitest** para os testes
- Desenvolvido com auxílio de inteligência artificial (**Claude Code**, da Anthropic)

## Testes

```bash
npm test
npm run build
```

## Áudios gravados

Os trechos de áudio gravados não fazem parte deste repositório. Sem eles o jogo funciona normalmente. Para usar os seus, coloque arquivos MP3 em `public/sons/silvio/` com os nomes listados em `src/engine/SilvioBordoes.ts`.

## Créditos

Ideias de projetos abertos de bingo: [ngblaylock/bingo-caller](https://github.com/ngblaylock/bingo-caller), [marc-jones/bingo_caller](https://github.com/marc-jones/bingo_caller), [asl97/Bingo-Spinner](https://github.com/asl97/Bingo-Spinner) e [mihailgaberov/bingo-blower](https://github.com/mihailgaberov/bingo-blower).

Projeto de diversão, sem ligação com SBT, Disney, Fish Audio ou as pessoas e personagens citados.
