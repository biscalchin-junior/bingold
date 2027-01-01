/**
 * Bordões no estilo do Mickey (frases curtas e alegres, no começo e no fim de cada número).
 * A escolha depende só do número, para o áudio gerado ser reaproveitado do cache.
 */
const OPENINGS = [
  'Oi, pessoal!',
  'Ha-ha! Olha só!',
  'Oba!',
  'Puxa vida!',
  'Atenção, amiguinhos!',
];

const ENDINGS = [
  'Ha-ha!',
  'Que legal!',
  'Não é o máximo?',
  'Isso aí, amigão!',
  'Puxa, que sorte!',
  'Vamos nessa!',
  'Uau!',
];

export const MICKEY_MOMENTS = {
  'nova-rodada': 'Oi, pessoal! Vamos começar de novo! Ha-ha!',
  acerto: 'Oba! Você conseguiu! Ha-ha!',
  erro: 'Puxa vida! Ainda falta um pouquinho!',
} as const;

export function mickeyPhrase(number: number, announcement: string): string {
  return `${OPENINGS[number % OPENINGS.length]} ${announcement} ${ENDINGS[number % ENDINGS.length]}`;
}
