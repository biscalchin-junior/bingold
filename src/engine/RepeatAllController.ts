import type { BingoBall, RepeatAllOrder, RepeatAllSnapshot, RepeatAllStatus } from './types';

export interface RepeatAllHandlers {
  speakBall: (ball: BingoBall) => Promise<void>;
  cancelSpeech?: () => void;
  onBeforeBall?: (ball: BingoBall, index: number, total: number) => void;
  onFinished?: () => void;
}

/**
 * Controlador de "Repetir Todos com Pausa".
 * Pensado especialmente para conferência pausada com idosos:
 * lê cada número sorteado com uma pausa configurável (ex.: 4s) entre eles,
 * exibindo contagem regressiva e permitindo pausar, voltar 1, pular ou parar a qualquer instante.
 */
export class RepeatAllController {
  private status: RepeatAllStatus = 'idle';
  private order: RepeatAllOrder = 'ascending';
  private pauseSeconds = 4;
  private queue: BingoBall[] = [];
  private currentIndex = -1;
  private pauseRemainingMs = 0;
  private pauseTotalMs = 4000;

  private runToken = 0;
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private pauseResolve: (() => void) | null = null;

  private handlers: RepeatAllHandlers;
  private listeners = new Set<(snapshot: RepeatAllSnapshot) => void>();

  constructor(handlers: RepeatAllHandlers, initialPauseSeconds = 4, initialOrder: RepeatAllOrder = 'ascending') {
    this.handlers = handlers;
    this.pauseSeconds = Math.max(1, Math.min(15, initialPauseSeconds));
    this.pauseTotalMs = this.pauseSeconds * 1000;
    this.order = initialOrder;
  }

  subscribe(listener: (snapshot: RepeatAllSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): RepeatAllSnapshot {
    const currentBall =
      this.currentIndex >= 0 && this.currentIndex < this.queue.length
        ? this.queue[this.currentIndex]
        : null;

    return {
      status: this.status,
      order: this.order,
      pauseSeconds: this.pauseSeconds,
      queue: [...this.queue],
      currentIndex: this.currentIndex,
      currentBall,
      pauseRemainingMs: this.pauseRemainingMs,
      pauseTotalMs: this.pauseTotalMs,
    };
  }

  private emit(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  setPauseSeconds(seconds: number): void {
    const clamped = Math.max(1, Math.min(15, Math.round(seconds)));
    this.pauseSeconds = clamped;
    this.pauseTotalMs = clamped * 1000;
    if (this.status === 'pausing' && this.pauseRemainingMs > this.pauseTotalMs) {
      this.pauseRemainingMs = this.pauseTotalMs;
    }
    this.emit();
  }

  setOrder(order: RepeatAllOrder): void {
    this.order = order;
    this.emit();
  }

  start(drawnBalls: BingoBall[], overrideOrder?: RepeatAllOrder): void {
    if (drawnBalls.length === 0) return;

    this.clearTimers();
    this.runToken += 1;

    if (overrideOrder) {
      this.order = overrideOrder;
    }

    this.queue =
      this.order === 'ascending'
        ? [...drawnBalls].sort((a, b) => a.number - b.number)
        : [...drawnBalls].sort((a, b) => a.order - b.order);

    this.currentIndex = 0;
    this.pauseRemainingMs = 0;
    this.pauseTotalMs = this.pauseSeconds * 1000;

    void this.runFromCurrentIndex(this.runToken);
  }

  pause(): void {
    if (this.status !== 'speaking' && this.status !== 'pausing') return;
    this.runToken += 1;
    this.clearTimers();
    this.handlers.cancelSpeech?.();
    this.status = 'paused';
    this.emit();
  }

  resume(): void {
    if (this.status !== 'paused' || this.queue.length === 0) return;
    this.runToken += 1;
    const token = this.runToken;
    // Ao retomar, fala novamente o número atual para ninguém perder o fio
    void this.runFromCurrentIndex(token);
  }

  stepNext(): void {
    if (this.status === 'idle' || this.queue.length === 0) return;
    const nextIdx = Math.min(this.queue.length - 1, this.currentIndex + 1);
    this.jumpTo(nextIdx);
  }

  stepPrevious(): void {
    if (this.status === 'idle' || this.queue.length === 0) return;
    const prevIdx = Math.max(0, this.currentIndex - 1);
    this.jumpTo(prevIdx);
  }

  private jumpTo(index: number): void {
    this.runToken += 1;
    this.clearTimers();
    this.handlers.cancelSpeech?.();
    const wasPaused = this.status === 'paused';
    this.currentIndex = index;
    this.pauseRemainingMs = 0;
    if (wasPaused) {
      this.emit();
      return;
    }
    void this.runFromCurrentIndex(this.runToken);
  }

  stop(): void {
    this.runToken += 1;
    this.clearTimers();
    this.handlers.cancelSpeech?.();
    this.status = 'idle';
    this.queue = [];
    this.currentIndex = -1;
    this.pauseRemainingMs = 0;
    this.emit();
  }

  private clearTimers(): void {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    if (this.pauseResolve) {
      const resolve = this.pauseResolve;
      this.pauseResolve = null;
      resolve();
    }
  }

  private waitPause(durationMs: number, token: number): Promise<void> {
    if (durationMs <= 0 || token !== this.runToken) {
      return Promise.resolve();
    }

    this.status = 'pausing';
    this.pauseTotalMs = durationMs;
    this.pauseRemainingMs = durationMs;
    this.emit();

    return new Promise<void>((resolve) => {
      const startTime = Date.now();
      this.pauseResolve = resolve;

      this.tickInterval = setInterval(() => {
        if (token !== this.runToken) {
          this.clearTimers();
          return;
        }
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, durationMs - elapsed);
        this.pauseRemainingMs = remaining;
        this.emit();

        if (remaining <= 0) {
          this.clearTimers();
        }
      }, 100);
    });
  }

  private async runFromCurrentIndex(token: number): Promise<void> {
    while (this.currentIndex < this.queue.length) {
      if (token !== this.runToken) return;

      const ball = this.queue[this.currentIndex];
      this.status = 'speaking';
      this.pauseRemainingMs = 0;
      this.emit();

      this.handlers.onBeforeBall?.(ball, this.currentIndex, this.queue.length);
      await this.handlers.speakBall(ball);

      if (token !== this.runToken) return;

      const isLast = this.currentIndex >= this.queue.length - 1;
      if (!isLast) {
        await this.waitPause(this.pauseSeconds * 1000, token);
        if (token !== this.runToken) return;
        this.currentIndex += 1;
      } else {
        break;
      }
    }

    if (token !== this.runToken) return;

    this.status = 'idle';
    this.currentIndex = -1;
    this.pauseRemainingMs = 0;
    this.queue = [];
    this.emit();
    this.handlers.onFinished?.();
  }
}
