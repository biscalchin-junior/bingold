# Escopo — desenho de vitória e botão BINGO no celular
Data: 01/01/2027 · Status: aprovado (por escrito no chat em 01/01/2027)

Complementa `escopo-cartelas-digitais.md` e passa a incluir o aviso do celular para o computador e a diagonal,
que lá estavam fora do escopo.

- **Problema:** o que vale como vitória era fixo, e quem ganhava precisava gritar e ditar o código.
- **Decisão:** quem sorteia escolhe o desenho que vale (linha, coluna, diagonal, X, quatro cantos, moldura, L, T,
  cartela cheia ou desenho próprio). A cartela no celular mostra o desenho e tem um botão **BINGO!** que trava o
  sorteio quando os números daquele desenho já saíram.
- **Fora de escopo:** pagamento, penalidade por aviso errado, marcar sozinho, botão para cartela de papel.

## Regras e bordas
- O desenho vale para a rodada inteira, igual para todos; dá para trocar até sair a primeira bola.
- Pode marcar mais de um: cada desenho é um prêmio, que sai uma vez por rodada. Quem fechar na mesma bola empata.
- Vale o que saiu no globo, não as marcas do celular. Se não bateu, o celular avisa e o jogo segue.
- O sorteio fica travado (botão, Espaço e automático) até clicar em "Continuar sorteio".
- Celular sem conexão na hora: mostra que não chegou; usa-se o "Conferir" com o código.

## Rede e segurança
A porta 3120 passa a aceitar um único tipo de envio: o código de 4 letras de uma cartela, com limite de tamanho e
de frequência. O bingo continua em 127.0.0.1.

## Critério de pronto
Celular com o desenho fechado trava o sorteio; sem os números, nada trava; o celular continua sem acesso ao bingo;
testes e montagem passam.
