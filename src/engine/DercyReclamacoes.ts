/**
 * Reclamações no jeito da Dercy Gonçalves, faladas quando a voz dela está escolhida.
 * São frases escritas para o jogo (não são falas reais dela), com palavrão leve.
 */

export type DercyMoment = 'nova-rodada' | 'acerto' | 'erro';

/** Números múltiplos deste valor vêm acompanhados de uma reclamação. */
export const DERCY_EVERY = 3;

const COMPLAINTS = [
  'Ai, que saco!',
  'Ô bolinha teimosa!',
  'Presta atenção, ô criatura!',
  'Que porcaria de globo!',
  'Tá surdo, meu filho?',
  'Ah, vá lamber sabão!',
  'Eu não aguento mais isso, cacete!',
  'Anota logo, que eu não tenho o dia todo!',
  'Quem foi que embaralhou essa joça?',
  'Tá olhando o quê? Marca essa porcaria!',
  'Se eu perder, eu viro a mesa!',
  'Minha dentadura quase caiu!',
  'Larga esse celular, ô peste!',
  'Ganha logo, que eu quero ir no banheiro!',
];

export const DERCY_MOMENTS: Record<DercyMoment, string> = {
  'nova-rodada': 'Lá vamos nós de novo! Ai, que canseira!',
  acerto: 'Até que enfim, meu Deus! Já não era sem tempo!',
  erro: 'Ô criatura, ainda não bateu! Vai te catar!',
};

/** Reclamação fixa por número (reaproveita o cache offline), ou null quando não há. */
export function dercyComplaint(number: number): string | null {
  if (number % DERCY_EVERY !== 0) return null;
  return COMPLAINTS[(number / DERCY_EVERY) % COMPLAINTS.length];
}
