import {
  DEFAULT_BINGO_CONFIG,
  getBallColor,
  getBingoLetter,
} from './presets';
import type { BingoBall, BingoConfig, BingoState, CardCheckResult } from './types';

export type RandomFloatFn = () => number;

const STORAGE_KEY = 'bingold_engine_state_v2';
const PREVIOUS_KEY = 'bingold_engine_previous_v1';

/**
 * Gerador aleatório criptograficamente forte com fallback para Math.random.
 * Inspirado nos motores open-source de sorteio (ngblaylock/bingo-caller, marc-jones/bingo_caller).
 */
export function secureRandomFloat(): number {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] / 0x100000000;
  }
  return Math.random();
}

/**
 * Embaralhamento Fisher-Yates imparcial (O(n)).
 */
export function fisherYatesShuffle<T>(items: readonly T[], rng: RandomFloatFn = secureRandomFloat): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

export function sanitizeConfig(raw: BingoConfig): BingoConfig {
  const minNumber = Math.max(0, Math.min(99, Math.floor(raw.minNumber)));
  const maxNumber = Math.max(minNumber + 1, Math.min(100, Math.floor(raw.maxNumber)));
  const totalBalls = maxNumber - minNumber + 1;
  const cardNumbersCount = Math.max(
    1,
    Math.min(totalBalls, Math.floor(raw.cardNumbersCount || 24))
  );
  return {
    presetId: raw.presetId,
    minNumber,
    maxNumber,
    cardNumbersCount,
    useBingoLetters: false,
  };
}

export function createNumberPool(minNumber: number, maxNumber: number): number[] {
  const pool: number[] = [];
  for (let n = minNumber; n <= maxNumber; n++) {
    pool.push(n);
  }
  return pool;
}

/**
 * Bola inventada para o teste de voz: número aleatório da faixa, sem mexer no jogo.
 * A ordem também é sorteada, para o teste às vezes trazer os bordões gravados.
 */
export function randomTestBall(config: BingoConfig, rng: RandomFloatFn = secureRandomFloat): BingoBall {
  const total = config.maxNumber - config.minNumber + 1;
  const number = config.minNumber + Math.floor(rng() * total);
  return {
    number,
    letter: getBingoLetter(number, config),
    color: getBallColor(number, config),
    order: 1 + Math.floor(rng() * total),
    drawnAt: Date.now(),
  };
}

/**
 * Motor Principal de Serviço do Bingold.
 * Reúne as melhores práticas dos motores de bingo open-source do GitHub:
 * - Embaralhamento Fisher-Yates imparcial com Web Crypto API
 * - Persistência resiliente em localStorage (inspirado em Captain63/bingo-caller e danividalg/bingoWebApp)
 * - Histórico ordenado, desfazer última bola, conferência de cartela e suporte flexível (0–75, 0–100, etc.)
 */
export class BingoEngine {
  private state: BingoState;
  /** Último jogo zerado, guardado para poder voltar a ele. */
  private previous: BingoState | null = null;
  private rng: RandomFloatFn;
  private listeners = new Set<(state: BingoState) => void>();

  constructor(initialConfig: BingoConfig = DEFAULT_BINGO_CONFIG, rng: RandomFloatFn = secureRandomFloat) {
    this.rng = rng;
    const config = sanitizeConfig(initialConfig);
    this.state = {
      config,
      remainingPool: fisherYatesShuffle(createNumberPool(config.minNumber, config.maxNumber), this.rng),
      drawnBalls: [],
      roundNumber: 1,
      startedAt: null,
    };
  }

  static fromState(state: BingoState, rng: RandomFloatFn = secureRandomFloat): BingoEngine {
    const engine = new BingoEngine(state.config, rng);
    engine.state = {
      config: sanitizeConfig(state.config),
      remainingPool: [...state.remainingPool],
      drawnBalls: state.drawnBalls.map((b) => ({ ...b })),
      roundNumber: Math.max(1, state.roundNumber || 1),
      startedAt: state.startedAt ?? null,
    };
    return engine;
  }

  static loadFromStorage(rng: RandomFloatFn = secureRandomFloat): BingoEngine {
    const engine = BingoEngine.loadCurrent(rng);
    try {
      const raw = globalThis.window?.localStorage?.getItem(PREVIOUS_KEY);
      const saved = raw ? (JSON.parse(raw) as BingoState) : null;
      if (saved?.config && Array.isArray(saved.remainingPool) && Array.isArray(saved.drawnBalls)) {
        engine.previous = BingoEngine.fromState(saved, rng).getState();
      }
    } catch {
      // Jogo anterior corrompido: segue sem ele
    }
    return engine;
  }

  private static loadCurrent(rng: RandomFloatFn): BingoEngine {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return new BingoEngine(DEFAULT_BINGO_CONFIG, rng);
      }
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return new BingoEngine(DEFAULT_BINGO_CONFIG, rng);
      }
      const parsed = JSON.parse(raw) as Partial<BingoState>;
      if (
        !parsed ||
        !parsed.config ||
        !Array.isArray(parsed.remainingPool) ||
        !Array.isArray(parsed.drawnBalls)
      ) {
        return new BingoEngine(DEFAULT_BINGO_CONFIG, rng);
      }

      const config = sanitizeConfig(parsed.config);
      const validSet = new Set(createNumberPool(config.minNumber, config.maxNumber));

      const seen = new Set<number>();
      const drawnBalls: BingoBall[] = [];
      for (const ball of parsed.drawnBalls) {
        if (
          typeof ball?.number === 'number' &&
          validSet.has(ball.number) &&
          !seen.has(ball.number)
        ) {
          seen.add(ball.number);
          drawnBalls.push({
            number: ball.number,
            letter: getBingoLetter(ball.number, config),
            color: getBallColor(ball.number, config),
            order: drawnBalls.length + 1,
            drawnAt: typeof ball.drawnAt === 'number' ? ball.drawnAt : Date.now(),
          });
        }
      }

      const remainingPool: number[] = [];
      for (const num of parsed.remainingPool) {
        if (typeof num === 'number' && validSet.has(num) && !seen.has(num)) {
          seen.add(num);
          remainingPool.push(num);
        }
      }
      // Completa números que possam ter faltado em estado corrompido
      for (const num of validSet) {
        if (!seen.has(num)) {
          remainingPool.push(num);
        }
      }

      return BingoEngine.fromState(
        {
          config,
          remainingPool,
          drawnBalls,
          roundNumber: typeof parsed.roundNumber === 'number' ? parsed.roundNumber : 1,
          startedAt: typeof parsed.startedAt === 'number' ? parsed.startedAt : null,
        },
        rng
      );
    } catch {
      return new BingoEngine(DEFAULT_BINGO_CONFIG, rng);
    }
  }

  saveToStorage(): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      }
    } catch {
      // Ignora erros de quota ou modo privado
    }
  }

  subscribe(listener: (state: BingoState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snapshot = this.getState();
    this.saveToStorage();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  getState(): BingoState {
    return {
      config: { ...this.state.config },
      remainingPool: [...this.state.remainingPool],
      drawnBalls: this.state.drawnBalls.map((b) => ({ ...b })),
      roundNumber: this.state.roundNumber,
      startedAt: this.state.startedAt,
    };
  }

  getTotalBalls(): number {
    return this.state.config.maxNumber - this.state.config.minNumber + 1;
  }

  getRemainingCount(): number {
    return this.state.remainingPool.length;
  }

  getDrawnCount(): number {
    return this.state.drawnBalls.length;
  }

  getLastDrawn(): BingoBall | null {
    const { drawnBalls } = this.state;
    return drawnBalls.length > 0 ? { ...drawnBalls[drawnBalls.length - 1] } : null;
  }

  getSortedDrawn(): BingoBall[] {
    return [...this.state.drawnBalls].sort((a, b) => a.number - b.number);
  }

  getAllNumbers(): number[] {
    return createNumberPool(this.state.config.minNumber, this.state.config.maxNumber);
  }

  isDrawn(number: number): boolean {
    return this.state.drawnBalls.some((b) => b.number === number);
  }

  isFinished(): boolean {
    return this.state.remainingPool.length === 0;
  }

  /** As próximas bolas que vão sair, sem sortear: serve para gerar o áudio antes. */
  peekNext(count: number): BingoBall[] {
    const { remainingPool, drawnBalls, config } = this.state;
    return remainingPool
      .slice(-count)
      .reverse()
      .map((number, i) => ({
        number,
        letter: getBingoLetter(number, config),
        color: getBallColor(number, config),
        order: drawnBalls.length + 1 + i,
        drawnAt: 0,
      }));
  }

  /**
   * Sorteia a próxima bolinha disponível sem repetição.
   */
  drawNext(): BingoBall | null {
    if (this.state.remainingPool.length === 0) {
      return null;
    }

    const nextPool = [...this.state.remainingPool];
    const nextNumber = nextPool.pop()!;
    const { config } = this.state;

    const ball: BingoBall = {
      number: nextNumber,
      letter: getBingoLetter(nextNumber, config),
      color: getBallColor(nextNumber, config),
      order: this.state.drawnBalls.length + 1,
      drawnAt: Date.now(),
    };

    this.state = {
      ...this.state,
      remainingPool: nextPool,
      drawnBalls: [...this.state.drawnBalls, ball],
      startedAt: this.state.startedAt ?? ball.drawnAt,
    };

    this.emit();
    return { ...ball };
  }

  /**
   * Desfaz a última bolinha sorteada e devolve ao globo embaralhado.
   */
  undoLast(): BingoBall | null {
    if (this.state.drawnBalls.length === 0) {
      return null;
    }

    const nextDrawn = [...this.state.drawnBalls];
    const removed = nextDrawn.pop()!;
    const nextPool = fisherYatesShuffle([...this.state.remainingPool, removed.number], this.rng);

    this.state = {
      ...this.state,
      remainingPool: nextPool,
      drawnBalls: nextDrawn,
      startedAt: nextDrawn.length === 0 ? null : this.state.startedAt,
    };

    this.emit();
    return { ...removed };
  }

  hasPreviousRound(): boolean {
    return this.previous !== null;
  }

  /**
   * Volta ao jogo anterior. Se o jogo atual já tem bolas, os dois trocam de lugar,
   * para nada se perder com um clique errado.
   */
  restorePreviousRound(): boolean {
    if (!this.previous) return false;
    const restored = this.previous;
    this.setPrevious(this.state.drawnBalls.length > 0 ? this.getState() : null);
    this.state = restored;
    this.emit();
    return true;
  }

  private setPrevious(state: BingoState | null): void {
    this.previous = state;
    try {
      const storage = globalThis.window?.localStorage;
      if (state) storage?.setItem(PREVIOUS_KEY, JSON.stringify(state));
      else storage?.removeItem(PREVIOUS_KEY);
    } catch {
      // Ignora erros de quota ou modo privado
    }
  }

  /**
   * Reinicia o globo mantendo a configuração atual e avançando o número da rodada.
   */
  resetRound(): void {
    if (this.state.drawnBalls.length > 0) this.setPrevious(this.getState());
    const { config, roundNumber } = this.state;
    this.state = {
      config,
      remainingPool: fisherYatesShuffle(createNumberPool(config.minNumber, config.maxNumber), this.rng),
      drawnBalls: [],
      roundNumber: roundNumber + 1,
      startedAt: null,
    };
    this.emit();
  }

  /**
   * Aplica nova configuração de faixa / cartela e prepara um novo globo embaralhado.
   */
  reconfigure(nextConfig: BingoConfig): void {
    if (this.state.drawnBalls.length > 0) this.setPrevious(this.getState());
    const config = sanitizeConfig(nextConfig);
    this.state = {
      config,
      remainingPool: fisherYatesShuffle(createNumberPool(config.minNumber, config.maxNumber), this.rng),
      drawnBalls: [],
      roundNumber: this.state.drawnBalls.length > 0 ? this.state.roundNumber + 1 : this.state.roundNumber,
      startedAt: null,
    };
    this.emit();
  }

  /**
   * Atualiza apenas a quantidade de números da cartela comprada ou modo de letras sem reiniciar o sorteio,
   * desde que a faixa (min/max) não tenha mudado.
   */
  updateMetaConfig(partial: Partial<Pick<BingoConfig, 'cardNumbersCount' | 'useBingoLetters'>>): void {
    const merged = sanitizeConfig({
      ...this.state.config,
      ...partial,
    });
    const updatedDrawn = this.state.drawnBalls.map((ball) => ({
      ...ball,
      letter: getBingoLetter(ball.number, merged),
      color: getBallColor(ball.number, merged),
    }));

    this.state = {
      ...this.state,
      config: merged,
      drawnBalls: updatedDrawn,
    };
    this.emit();
  }

  /**
   * Confere se uma cartela digitada pelo operador já completou os números sorteados.
   */
  checkCard(rawNumbers: number[]): CardCheckResult {
    const { minNumber, maxNumber } = this.state.config;
    const unique = Array.from(new Set(rawNumbers.filter((n) => Number.isInteger(n))));
    const drawnSet = new Set(this.state.drawnBalls.map((b) => b.number));

    const outOfRangeNumbers: number[] = [];
    const validNumbers: number[] = [];

    for (const num of unique) {
      if (num < minNumber || num > maxNumber) {
        outOfRangeNumbers.push(num);
      } else {
        validNumbers.push(num);
      }
    }

    const matchedNumbers = validNumbers.filter((n) => drawnSet.has(n)).sort((a, b) => a - b);
    const missingNumbers = validNumbers.filter((n) => !drawnSet.has(n)).sort((a, b) => a - b);
    const progressPercent =
      validNumbers.length > 0 ? Math.round((matchedNumbers.length / validNumbers.length) * 100) : 0;

    return {
      enteredNumbers: unique,
      matchedNumbers,
      missingNumbers,
      outOfRangeNumbers,
      isComplete: validNumbers.length > 0 && missingNumbers.length === 0 && outOfRangeNumbers.length === 0,
      progressPercent,
    };
  }
}
