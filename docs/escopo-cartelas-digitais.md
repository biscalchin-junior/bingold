# Escopo — cartelas digitais no celular
Data: 01/01/2027 · Status: aprovado (por escrito no chat em 01/01/2027)

- **Problema:** os participantes dependem de cartela de papel, e a conferência é digitada à mão.
- **Decisão:** o operador libera as cartelas no computador (quantidade e nome opcional) e mostra um QR/link.
  O celular, no mesmo Wi-Fi, abre a cartela; a pessoa marca tocando. Cada cartela tem um código curto; o
  "Conferir" recebe o código e diz se fechou linha, coluna ou cartela cheia. Rodada nova = cartela nova.
- **Já existe (avaliado):** "Conferir" (`checkCard` em `src/engine/BingoEngine.ts`), `cardNumbersCount` e a rodada
  (`roundNumber`). Mercado não pesquisado.
- **Alternativas descartadas:** cartela de papel impressa (mais barata; o pedido é celular); página publicada na
  internet (o bingo não vai para a internet); marcação automática e aviso de bingo pelo celular (exigem conexão o
  jogo todo).
- **Fora de escopo:** venda/pagamento, diagonal, marcar sozinho, aviso do celular para o computador, aplicativo
  instalado, impressão.

## Regras e bordas
- Quantidade segue a configuração: 15 = 3×5; 24 = 5×5 com centro livre; 25 = 5×5; 30 = 6×5; outro valor = 5 colunas,
  última linha incompleta. Linha = horizontal, coluna = vertical; centro livre conta como marcado.
- Números sorteados dentro da faixa, sem repetir na cartela, em ordem crescente por coluna.
- Até 6 cartelas por QR.
- Os toques no celular não valem para a conferência: vale o registro do computador.
- Código de rodada anterior: "Conferir" avisa que a cartela não vale. "Jogo Anterior" traz as cartelas junto.
- Marcas ficam salvas no celular; bloquear a tela não perde nada.

## Dados e privacidade
Nome opcional e números ficam no computador e no celular de quem recebeu. Os dados da cartela viajam na parte
do link depois do "#", que não é enviada ao servidor. Rodada nova descarta as cartelas antigas (menos a anterior).

## Rede (exceção à regra de portas)
Servidor separado, que entrega só a página da cartela, ligado no endereço do computador no Wi-Fi, porta 3120.
O bingo e o intermediário da Fish continuam em 127.0.0.1. Nunca usar 0.0.0.0. O atalho "Bingo" liga os dois.

## Riscos e plano B
1. Wi-Fi de visitante ou firewall do Windows bloqueia o celular: testar a conexão antes do resto; usar a rede
   principal da casa; sem solução, cartela de papel.
2. Celular recarrega a página com o computador desligado: não abre; manter o computador ligado durante o jogo.
3. Confusão a cada rodada (todos escaneiam de novo): a cartela mostra o número da rodada; um botão libera de novo
   para os mesmos nomes.

## Critério de pronto
Com o computador sem internet e no Wi-Fi da casa: um Android e um iPhone escaneiam e veem a cartela com a
quantidade configurada; marcam, bloqueiam a tela, voltam e as marcas continuam; o operador digita o código e o
"Conferir" diz o que fechou; do celular não se abre o bingo (porta 5173); testes e montagem passam.

## Etapas e modelo de IA recomendado
1. Prova de conexão: o celular abre uma página de teste — mais capaz (expõe porta na rede).
2. Gerar cartelas, página da cartela e tela de liberar (com QR) — intermediário.
3. "Conferir" por código, com linha, coluna e cheia — intermediário.

## Perguntas ainda abertas
Nenhuma.
