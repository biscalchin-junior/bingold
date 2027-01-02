/**
 * Bordões do Silvio Santos: trechos gravados (public/sons/silvio) tocados nos momentos do jogo
 * e frases faladas junto com o número quando a voz do Silvio está selecionada.
 * Os trechos vêm do MyInstants (material de TV): uso em família; publicar ou vender exige autorização.
 */

export type SilvioMoment = 'primeira-bola' | 'sorteio' | 'nova-rodada' | 'acerto' | 'erro';

const BASE = '/sons/silvio';

export const SILVIO_CLIPS: Record<SilvioMoment, string[]> = {
  'primeira-bola': [`${BASE}/ma-oe.mp3`],
  sorteio: [`${BASE}/e-ta-bom.mp3`, `${BASE}/bem-bolada.mp3`, `${BASE}/risada.mp3`],
  'nova-rodada': [`${BASE}/vem-ai.mp3`],
  acerto: [`${BASE}/certa-resposta.mp3`],
  erro: [`${BASE}/que-pena.mp3`],
};

/** A cada quantas bolas entra um bordão gravado antes do número. */
export const SILVIO_CLIP_EVERY = 5;

/** Corta o bordão antes do número, para não atrasar o sorteio automático. */
export const SILVIO_DRAW_CLIP_MAX_MS = 3500;

const PHRASES = [
  'Ma ôe!',
  'Ma ôe, olha só!',
  'Quem quer dinheiro?',
  'É bom ou não é?',
  'Olha o aviãozinho!',
  'Está certo disso?',
  'Vem pra cá, vem pra cá!',
  'É com você, Lombardi!',
  'Rá, rá! Ri, ri!',
  'Bem bolado, bem bolada!',
  'Valendo um milhão de reais!',
  'Atenção para a pergunta do milhão!',
  'Pergunta valendo barras de ouro!',
  'Essa é pra quem chegou na última pergunta!',
  'Olha a bolinha do milhão!',
];

/** Fechos no clima do Show do Milhão, adaptados ao bingo. */
const ENDINGS = [
  'Está certo disso?',
  'Posso conferir a cartela?',
  'Você pode parar, pular ou pedir ajuda aos universitários!',
  'Tem na cartela? Qual é a sua resposta?',
  'Não tem na cartela? Então pula!',
  'Os universitários já marcaram!',
  'As placas confirmam!',
  'Barras de ouro, que valem mais do que dinheiro!',
  'Na dúvida, peça ajuda às cartas!',
  'Quem marcar errado perde tudo!',
  'Quer parar ou quer continuar?',
];

/** Frase fixa por número, para o áudio gerado ser reaproveitado do cache offline. */
export function silvioPhrase(number: number): string {
  return PHRASES[number % PHRASES.length];
}

export function silvioEnding(number: number): string {
  return ENDINGS[number % ENDINGS.length];
}

/** Anúncio do ganhador, como a resposta que vale o prêmio final. */
export function silvioWinner(name: string): string {
  return `Certa resposta! ${name}, você acaba de ganhar um milhão em barras de ouro, que valem mais do que dinheiro! Bingo!`;
}

/** Trecho a tocar antes da bola sorteada, ou null quando aquela bola não leva bordão. */
export function silvioClipForDraw(order: number): string | null {
  if (order === 1) return SILVIO_CLIPS['primeira-bola'][0];
  if (order % SILVIO_CLIP_EVERY !== 0) return null;
  const list = SILVIO_CLIPS.sorteio;
  return list[(order / SILVIO_CLIP_EVERY - 1) % list.length];
}
