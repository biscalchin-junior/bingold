import { secureRandomFloat, type RandomFloatFn } from './BingoEngine';

/** Cartelas digitais: sorteio dos números, conferência e o link que o celular abre. */

export const CARD_COLUMNS = 5;
export const MAX_CARDS_PER_RELEASE = 6;
export const FREE_CELL = -1;
export const EMPTY_CELL = -2;

const STORAGE_KEY = 'bingold_cards_v1';
/** Sem I, O, 0 e 1, para ninguém confundir ao ditar o código. */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface DigitalCard {
  code: string;
  name: string;
  round: number;
  /** Cartelas liberadas juntas (mesmo QR). */
  releaseId: string;
  numbers: number[];
}

export interface DigitalCardResult {
  /** Linhas e colunas fechadas, contando a partir de 1. */
  rows: number[];
  columns: number[];
  full: boolean;
  missing: number[];
}

/**
 * Posição de cada número, linha por linha, em 5 colunas: crescente de cima para baixo e da
 * esquerda para a direita. Cartela de 24 tem o centro livre. A página da cartela repete esta regra.
 */
export function cardLayout(numbers: number[]): number[] {
  const free = numbers.length === 24;
  const total = numbers.length + (free ? 1 : 0);
  const rows = Math.ceil(total / CARD_COLUMNS);
  const lastRowSize = total - CARD_COLUMNS * (rows - 1);
  const cells = new Array<number>(rows * CARD_COLUMNS).fill(EMPTY_CELL);
  let next = 0;
  for (let column = 0; column < CARD_COLUMNS; column++) {
    for (let row = 0; row < rows; row++) {
      if (row === rows - 1 && column >= lastRowSize) continue;
      cells[row * CARD_COLUMNS + column] = free && row === 2 && column === 2 ? FREE_CELL : numbers[next++];
    }
  }
  return cells;
}

export interface ReleaseRequest {
  quantity: number;
  /** Quantos números por cartela. */
  size: number;
  min: number;
  max: number;
  round: number;
  name: string;
  existing: DigitalCard[];
}

export function createRelease(request: ReleaseRequest, rng: RandomFloatFn = secureRandomFloat): DigitalCard[] {
  const pool = Array.from({ length: request.max - request.min + 1 }, (_, i) => request.min + i);
  const size = Math.max(1, Math.min(request.size, pool.length));
  const quantity = Math.max(1, Math.min(request.quantity, MAX_CARDS_PER_RELEASE));
  const taken = new Set(request.existing.map((c) => c.code));
  const name = request.name.trim().slice(0, 20);
  const cards: DigitalCard[] = [];

  for (let n = 0; n < quantity; n++) {
    const bag = [...pool];
    const numbers: number[] = [];
    for (let i = 0; i < size; i++) {
      numbers.push(...bag.splice(Math.floor(rng() * bag.length), 1));
    }
    let code = '';
    do {
      code = Array.from({ length: 4 }, () => CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)]).join('');
    } while (taken.has(code));
    taken.add(code);
    cards.push({
      code,
      name,
      round: request.round,
      releaseId: cards[0]?.code ?? code,
      numbers: numbers.sort((a, b) => a - b),
    });
  }
  return cards;
}

/** Vale o que o computador registrou e o que saiu no globo; os toques no celular não contam. */
export function checkDigitalCard(card: DigitalCard, drawn: ReadonlySet<number>): DigitalCardResult {
  const cells = cardLayout(card.numbers);
  const rowCount = cells.length / CARD_COLUMNS;
  const closed = (line: number[]) => {
    const used = line.filter((v) => v !== EMPTY_CELL);
    return used.length > 0 && used.every((v) => v === FREE_CELL || drawn.has(v));
  };
  const rows: number[] = [];
  const columns: number[] = [];
  for (let r = 0; r < rowCount; r++) {
    if (closed(cells.slice(r * CARD_COLUMNS, (r + 1) * CARD_COLUMNS))) rows.push(r + 1);
  }
  for (let c = 0; c < CARD_COLUMNS; c++) {
    if (closed(cells.filter((_, i) => i % CARD_COLUMNS === c))) columns.push(c + 1);
  }
  const missing = card.numbers.filter((n) => !drawn.has(n));
  return { rows, columns, full: missing.length === 0, missing };
}

/** Motivo para a cartela não valer agora, ou null. */
export function cardRejection(card: DigitalCard, round: number, min: number, max: number): string | null {
  if (card.round !== round) return `Esta cartela é da rodada ${card.round}. Agora é a rodada ${round}.`;
  if (card.numbers.some((n) => n < min || n > max)) return 'A faixa de números mudou: esta cartela não vale mais.';
  return null;
}

/** Endereço que o celular abre. O que vem depois do "#" não é enviado ao servidor. */
export function cardLink(base: string, cards: DigitalCard[]): string {
  const name = encodeURIComponent(cards[0].name).replace(/~/g, '%7E');
  const packed = cards.map((c) => c.code + c.numbers.map((n) => n.toString(36).padStart(2, '0')).join(''));
  return `${base}#1~${cards[0].round}~${name}~${packed.join('~')}`;
}

/** Ao começar uma rodada nova, sobram só as cartelas da anterior (para o "Jogo Anterior"). */
export function cardsAfterNewRound(cards: DigitalCard[], round: number): DigitalCard[] {
  return cards.filter((c) => c.round === round - 1);
}

export function loadCards(): DigitalCard[] {
  try {
    const parsed: unknown = JSON.parse(globalThis.window?.localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c): c is DigitalCard => typeof c?.code === 'string' && Array.isArray(c?.numbers) && typeof c?.round === 'number'
    );
  } catch {
    return [];
  }
}

export function saveCards(cards: DigitalCard[]): void {
  try {
    globalThis.window?.localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
  } catch {
    // Ignora erros de quota ou modo privado
  }
}
