/**
 * Chamadas no tom solene de narração, para a voz do Cid Moreira.
 * São frases escritas para o jogo (não são falas reais dele nem trechos da Bíblia).
 * A escolha depende só do número, para o áudio gerado ser reaproveitado do cache.
 */
const OPENINGS = [
  'E aconteceu que, naquele dia,',
  'Em verdade vos digo:',
  'Boa noite!',
  'Ouvi, ó povo da mesa!',
  'Eis que do globo saiu',
  'E então se fez silêncio na sala...',
];

const ENDINGS = [
  'E o povo marcou o seu cartão.',
  'Quem tem ouvidos para ouvir, que anote.',
  'E viu-se que era bom.',
  'Jabulaaani!',
  'Bem-aventurado aquele que o tem na cartela.',
  'E houve grande alegria, e também alguma reclamação.',
];

export const CID_MOMENTS = {
  'nova-rodada': 'No princípio era o globo... e o globo girou outra vez.',
  acerto: 'Alegrai-vos! Pois alguém completou a sua cartela, e grande é o seu prêmio!',
  erro: 'Tende paciência, meu filho, pois ainda não é chegada a tua hora.',
} as const;

export function cidPhrase(number: number, announcement: string): string {
  return `${OPENINGS[number % OPENINGS.length]} ${announcement} ${ENDINGS[number % ENDINGS.length]}`;
}
