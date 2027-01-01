/**
 * Bordões no estilo do Scooby-Doo (no começo e no fim de cada número).
 * A escolha depende só do número, para o áudio gerado ser reaproveitado do cache.
 */
const OPENINGS = [
  'Rô-rô!',
  'Salsicha, olha só!',
  'Zóinks!',
  'Cheirinho de biscoito!',
  'Ih, um fantasma! Ah, não, é bola!',
];

const ENDINGS = [
  'Scooby-Dooby-Doo!',
  'Rê-rê-rê!',
  'Quero um biscoito Scooby!',
  'Me segura, Salsicha!',
  'Que fome!',
];

export const SCOOBY_MOMENTS = {
  'nova-rodada': 'Scooby-Dooby-Doo! Lá vamos nós de novo!',
  acerto: 'Rê-rê! Mistério resolvido! Scooby-Dooby-Doo!',
  erro: 'Rô-rô! Ainda falta pista, Salsicha!',
} as const;

export function scoobyPhrase(number: number, announcement: string): string {
  return `${OPENINGS[number % OPENINGS.length]} ${announcement} ${ENDINGS[number % ENDINGS.length]}`;
}
