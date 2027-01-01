import {
  CARD_COLUMNS,
  cardLayout,
  cardRejection,
  EMPTY_CELL,
  FREE_CELL,
  type DigitalCard,
} from './Cards';

/** Desenhos que valem como vitória e a conferência de quem avisou que bateu. */

export type PatternId =
  | 'row'
  | 'column'
  | 'diagonal'
  | 'x'
  | 'corners'
  | 'frame'
  | 'l'
  | 't'
  | 'full'
  | 'custom';

export interface PatternChoice {
  id: PatternId;
  /** Só no desenho próprio: posições na grade da cartela. */
  cells?: number[];
}

export const PATTERN_NAMES: Record<PatternId, string> = {
  row: 'Qualquer linha',
  column: 'Qualquer coluna',
  diagonal: 'Diagonal',
  x: 'X',
  corners: 'Quatro cantos',
  frame: 'Moldura',
  l: 'L',
  t: 'T',
  full: 'Cartela cheia',
  custom: 'Meu desenho',
};

export const PRESET_PATTERNS = (Object.keys(PATTERN_NAMES) as PatternId[]).filter((id) => id !== 'custom');

export const DEFAULT_PATTERNS: PatternChoice[] = [{ id: 'row' }, { id: 'column' }, { id: 'full' }];

/** Grade de uma cartela com essa quantidade de números (serve para saber quais casas existem). */
export function gridFor(size: number): number[] {
  return cardLayout(Array.from({ length: size }, (_, i) => i + 1));
}

/**
 * Jeitos de fechar o desenho nesta grade (qualquer um vale). Vazio quando o desenho não cabe
 * nesse tamanho de cartela.
 */
export function patternAlternatives(choice: PatternChoice, grid: number[]): number[][] {
  const rows = grid.length / CARD_COLUMNS;
  const exists = (i: number) => i >= 0 && i < grid.length && grid[i] !== EMPTY_CELL;
  const at = (r: number, c: number) => r * CARD_COLUMNS + c;
  const columns = Array.from({ length: CARD_COLUMNS }, (_, c) => c);
  const lines = Array.from({ length: rows }, (_, r) => r);
  const whole = (cells: number[]) => (cells.every(exists) ? [[...new Set(cells)]] : []);
  const down = [0, 1, 2, 3, 4].map((i) => at(i, i));
  const up = [0, 1, 2, 3, 4].map((i) => at(i, 4 - i));

  const build = (): number[][] => {
    switch (choice.id) {
      case 'row':
        return lines.map((r) => columns.map((c) => at(r, c)).filter(exists));
      case 'column':
        return columns.map((c) => lines.map((r) => at(r, c)).filter(exists));
      case 'diagonal':
        return rows === 5 ? [down, up] : [];
      case 'x':
        return rows === 5 ? whole([...down, ...up]) : [];
      case 'corners':
        return rows > 1 ? whole([at(0, 0), at(0, 4), at(rows - 1, 0), at(rows - 1, 4)]) : [];
      case 'frame':
        return rows > 2
          ? whole([
              ...columns.flatMap((c) => [at(0, c), at(rows - 1, c)]),
              ...lines.flatMap((r) => [at(r, 0), at(r, 4)]),
            ])
          : [];
      case 'l':
        return rows > 1 ? whole([...lines.map((r) => at(r, 0)), ...columns.map((c) => at(rows - 1, c))]) : [];
      case 't':
        return rows > 1 ? whole([...columns.map((c) => at(0, c)), ...lines.map((r) => at(r, 2))]) : [];
      case 'full':
        return [grid.map((_, i) => i).filter(exists)];
      case 'custom':
        return [(choice.cells ?? []).filter(exists)];
    }
  };
  // Um desenho precisa ter pelo menos um número; só o centro livre não ganha nada
  return build().filter((cells) => cells.some((i) => grid[i] !== FREE_CELL));
}

export interface Prize {
  /** Quantas bolas tinham saído quando o prêmio foi ganho: até a próxima, vale empate. */
  at: number;
  codes: string[];
}

export type Prizes = Partial<Record<PatternId, Prize>>;

export type ClaimKind = 'won' | 'repeated' | 'taken' | 'not-yet' | 'invalid';

export interface ClaimOutcome {
  kind: ClaimKind;
  message: string;
  card: DigitalCard | null;
  /** Nomes dos desenhos que bateram (ganhos agora, ou já saídos). */
  names: string[];
  /** Quantos números faltam para o desenho mais perto de fechar. */
  missing: number;
  prizes: Prizes;
}

export interface ClaimContext {
  cards: DigitalCard[];
  round: number;
  min: number;
  max: number;
  drawn: number[];
  choices: PatternChoice[];
  prizes: Prizes;
}

/** Vale o que saiu no globo e o registro do computador; as marcas do celular não contam. */
export function claimCard(code: string, context: ClaimContext): ClaimOutcome {
  const { cards, round, min, max, drawn, choices, prizes } = context;
  const card = cards.find((c) => c.code === code) ?? null;
  const problem = card ? cardRejection(card, round, min, max) : 'Código não encontrado.';
  if (!card || problem) {
    return { kind: 'invalid', message: problem!, card, names: [], missing: 0, prizes };
  }

  const layout = cardLayout(card.numbers);
  const out = new Set(drawn);
  const next: Prizes = { ...prizes };
  const won: string[] = [];
  const repeated: string[] = [];
  const taken: string[] = [];
  let missing = card.numbers.length;

  for (const choice of choices) {
    const alternatives = patternAlternatives(choice, layout);
    if (!alternatives.length) continue;
    const left = Math.min(
      ...alternatives.map((cells) => cells.filter((i) => layout[i] !== FREE_CELL && !out.has(layout[i])).length)
    );
    missing = Math.min(missing, left);
    if (left > 0) continue;

    const name = PATTERN_NAMES[choice.id];
    const prize = prizes[choice.id];
    if (prize?.codes.includes(code)) repeated.push(name);
    else if (prize && drawn.length > prize.at) taken.push(name);
    else {
      won.push(name);
      next[choice.id] = { at: prize?.at ?? drawn.length, codes: [...(prize?.codes ?? []), code] };
    }
  }

  const base = { card, missing, prizes: next };
  if (won.length) return { ...base, kind: 'won', names: won, message: `BINGO! ${won.join(' e ')}.` };
  if (repeated.length) {
    return { ...base, kind: 'repeated', names: repeated, message: 'Esse bingo já foi registrado.' };
  }
  if (taken.length) {
    return { ...base, kind: 'taken', names: taken, message: `Fechou ${taken.join(' e ')}, mas esse prêmio já saiu.` };
  }
  return { ...base, kind: 'not-yet', names: [], message: 'Ainda não bateu.' };
}

/** Desenhos no formato do link: o celular só precisa mostrar, quem confere é o computador. */
export function packPatterns(choices: PatternChoice[], size: number): string {
  const grid = gridFor(size);
  return choices
    .filter((choice) => patternAlternatives(choice, grid).length > 0)
    .map((choice) => {
      if (choice.id === 'row' || choice.id === 'column' || choice.id === 'full') return choice.id;
      const cells = new Set(patternAlternatives(choice, grid).flat());
      return `${choice.id}:${grid.map((_, i) => (cells.has(i) ? '1' : '0')).join('')}`;
    })
    .join('.');
}

export interface CardRules {
  choices: PatternChoice[];
  /** Prêmios já saídos, por rodada. */
  prizes: Record<number, Prizes>;
}

const STORAGE_KEY = 'bingold_card_rules_v1';

export function loadCardRules(): CardRules {
  try {
    const parsed = JSON.parse(globalThis.window?.localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<CardRules>;
    const choices = Array.isArray(parsed.choices) ? parsed.choices.filter((c) => c?.id in PATTERN_NAMES) : [];
    return { choices: choices.length ? choices : DEFAULT_PATTERNS, prizes: parsed.prizes ?? {} };
  } catch {
    return { choices: DEFAULT_PATTERNS, prizes: {} };
  }
}

export function saveCardRules(rules: CardRules): void {
  try {
    globalThis.window?.localStorage.setItem(STORAGE_KEY, JSON.stringify(rules));
  } catch {
    // Ignora erros de quota ou modo privado
  }
}
