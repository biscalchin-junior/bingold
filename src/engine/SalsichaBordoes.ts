/**
 * Bordões no estilo do Salsicha (no começo e no fim de cada número).
 * A escolha depende só do número, para o áudio gerado ser reaproveitado do cache.
 */
const OPENINGS = [
  'Puxa, Scooby!',
  'Zóinks!',
  'Cara, olha isso!',
  'Xi, meu chapa!',
  'Tipo assim, saca só!',
  'Ai, que fome!',
];

const ENDINGS = [
  'Bora fazer um lanche!',
  'Cadê meu sanduíche?',
  'Vamos dar no pé!',
  'Tô fora de fantasma!',
  'Sinistro, cara!',
];

export const SALSICHA_MOMENTS = {
  'nova-rodada': 'Puxa, Scooby, vai começar de novo! Só se tiver lanche!',
  acerto: 'Demais, cara! Isso merece um sanduíche gigante!',
  erro: 'Xi, meu chapa, ainda não deu! Deve ser coisa de fantasma!',
} as const;

export function salsichaPhrase(number: number, announcement: string): string {
  return `${OPENINGS[number % OPENINGS.length]} ${announcement} ${ENDINGS[number % ENDINGS.length]}`;
}
