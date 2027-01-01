import type { SpeechStyle } from './types';

export interface VoiceClipPrompt {
  key: string;
  label: string;
  speakPrompt: string;
  group: 'prefixo' | 'unidades' | 'dez-a-dezenove' | 'dezenas';
  required: boolean;
}

/**
 * 31 gravações curtas que permitem cantar TODOS os números de 0 a 100 com a voz do operador.
 */
export const QUICK_VOICE_PROMPTS: VoiceClipPrompt[] = [
  { key: 'word_numero', label: 'Número', speakPrompt: 'Número', group: 'prefixo', required: false },
  { key: 'word_e', label: 'e', speakPrompt: 'e (como em "vinte E cinco")', group: 'prefixo', required: true },

  { key: 'num_0', label: '0', speakPrompt: 'Zero', group: 'unidades', required: false },
  { key: 'num_1', label: '1', speakPrompt: 'Um', group: 'unidades', required: true },
  { key: 'num_2', label: '2', speakPrompt: 'Dois', group: 'unidades', required: true },
  { key: 'num_3', label: '3', speakPrompt: 'Três', group: 'unidades', required: true },
  { key: 'num_4', label: '4', speakPrompt: 'Quatro', group: 'unidades', required: true },
  { key: 'num_5', label: '5', speakPrompt: 'Cinco', group: 'unidades', required: true },
  { key: 'num_6', label: '6', speakPrompt: 'Seis', group: 'unidades', required: true },
  { key: 'num_7', label: '7', speakPrompt: 'Sete', group: 'unidades', required: true },
  { key: 'num_8', label: '8', speakPrompt: 'Oito', group: 'unidades', required: true },
  { key: 'num_9', label: '9', speakPrompt: 'Nove', group: 'unidades', required: true },

  { key: 'num_10', label: '10', speakPrompt: 'Dez', group: 'dez-a-dezenove', required: true },
  { key: 'num_11', label: '11', speakPrompt: 'Onze', group: 'dez-a-dezenove', required: true },
  { key: 'num_12', label: '12', speakPrompt: 'Doze', group: 'dez-a-dezenove', required: true },
  { key: 'num_13', label: '13', speakPrompt: 'Treze', group: 'dez-a-dezenove', required: true },
  { key: 'num_14', label: '14', speakPrompt: 'Quatorze', group: 'dez-a-dezenove', required: true },
  { key: 'num_15', label: '15', speakPrompt: 'Quinze', group: 'dez-a-dezenove', required: true },
  { key: 'num_16', label: '16', speakPrompt: 'Dezesseis', group: 'dez-a-dezenove', required: true },
  { key: 'num_17', label: '17', speakPrompt: 'Dezessete', group: 'dez-a-dezenove', required: true },
  { key: 'num_18', label: '18', speakPrompt: 'Dezoito', group: 'dez-a-dezenove', required: true },
  { key: 'num_19', label: '19', speakPrompt: 'Dezenove', group: 'dez-a-dezenove', required: true },

  { key: 'num_20', label: '20', speakPrompt: 'Vinte', group: 'dezenas', required: true },
  { key: 'num_30', label: '30', speakPrompt: 'Trinta', group: 'dezenas', required: true },
  { key: 'num_40', label: '40', speakPrompt: 'Quarenta', group: 'dezenas', required: true },
  { key: 'num_50', label: '50', speakPrompt: 'Cinquenta', group: 'dezenas', required: true },
  { key: 'num_60', label: '60', speakPrompt: 'Sessenta', group: 'dezenas', required: true },
  { key: 'num_70', label: '70', speakPrompt: 'Setenta', group: 'dezenas', required: true },
  { key: 'num_80', label: '80', speakPrompt: 'Oitenta', group: 'dezenas', required: false },
  { key: 'num_90', label: '90', speakPrompt: 'Noventa', group: 'dezenas', required: false },
  { key: 'num_100', label: '100', speakPrompt: 'Cem', group: 'dezenas', required: false },
];

export interface SequenceStep {
  key: string;
  /** Pausa extra em segundos antes deste clipe (ex.: pausa entre o número e os algarismos) */
  gapBeforeSec?: number;
}

export function ballClipKey(number: number): string {
  return `ball_${number}`;
}

export function numberPieceKey(number: number): string {
  return `num_${number}`;
}

/**
 * Monta a sequência de clipes gravados necessária para cantar um número de 0 a 100.
 * Prioridade:
 *  1) Gravação direta da bola (`ball_N`)
 *  2) Peça direta (`num_N` para 0..19 ou dezenas exatas 20, 30, ..., 100)
 *  3) Composição em português (`num_40` + `word_e` + `num_7` para 47)
 * Retorna null se faltar algum clipe necessário para aquele número.
 */
export function buildRecordedSequence(
  number: number,
  recordedKeys: ReadonlySet<string>,
  style: SpeechStyle = 'clear-digits'
): SequenceStep[] | null {
  const directBall = ballClipKey(number);
  if (recordedKeys.has(directBall)) {
    return [{ key: directBall }];
  }

  const coreSteps: SequenceStep[] = [];
  const directPiece = numberPieceKey(number);

  if (recordedKeys.has(directPiece)) {
    coreSteps.push({ key: directPiece });
  } else if (number > 20 && number < 100 && number % 10 !== 0) {
    const tens = Math.floor(number / 10) * 10;
    const units = number % 10;
    const tensKey = numberPieceKey(tens);
    const unitsKey = numberPieceKey(units);

    if (!recordedKeys.has(tensKey) || !recordedKeys.has(unitsKey)) {
      return null;
    }

    coreSteps.push({ key: tensKey });
    if (recordedKeys.has('word_e')) {
      coreSteps.push({ key: 'word_e' });
    }
    coreSteps.push({ key: unitsKey });
  } else {
    return null;
  }

  const steps: SequenceStep[] = [];
  if (style !== 'number-only' && recordedKeys.has('word_numero')) {
    steps.push({ key: 'word_numero' });
  }
  steps.push(...coreSteps);

  // No modo com algarismos (ótimo para idosos), soletra os 2 dígitos depois de uma pausa curta
  if (style === 'clear-digits' && number >= 10 && number <= 99) {
    const d1Key = numberPieceKey(Math.floor(number / 10));
    const d2Key = numberPieceKey(number % 10);
    if (recordedKeys.has(d1Key) && recordedKeys.has(d2Key)) {
      steps.push({ key: d1Key, gapBeforeSec: 0.28 });
      steps.push({ key: d2Key, gapBeforeSec: 0.12 });
    }
  }

  return steps;
}

export interface RecordedCoverage {
  totalInRange: number;
  coveredCount: number;
  directCount: number;
  composedCount: number;
  missingNumbers: number[];
  percent: number;
}

export function calculateRecordedCoverage(
  recordedKeys: ReadonlySet<string>,
  minNumber: number,
  maxNumber: number
): RecordedCoverage {
  const totalInRange = Math.max(0, maxNumber - minNumber + 1);
  let directCount = 0;
  let composedCount = 0;
  const missingNumbers: number[] = [];

  for (let n = minNumber; n <= maxNumber; n++) {
    if (recordedKeys.has(ballClipKey(n)) || recordedKeys.has(numberPieceKey(n))) {
      directCount += 1;
    } else if (buildRecordedSequence(n, recordedKeys, 'classic') !== null) {
      composedCount += 1;
    } else {
      missingNumbers.push(n);
    }
  }

  const coveredCount = directCount + composedCount;
  const percent = totalInRange > 0 ? Math.round((coveredCount / totalInRange) * 100) : 0;

  return {
    totalInRange,
    coveredCount,
    directCount,
    composedCount,
    missingNumbers,
    percent,
  };
}

/**
 * Armazenamento persistente das gravações de voz do usuário em IndexedDB.
 */
const DB_NAME = 'bingold_custom_voice_db_v1';
const STORE_NAME = 'clips';

interface StoredClipRecord {
  key: string;
  blob: Blob;
  updatedAt: number;
}

function openVoiceDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível neste navegador.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Erro ao abrir banco de voz.'));
  });
}

/**
 * Detecta início e fim reais da voz em um AudioBuffer para cortar silêncio morto das pontas,
 * deixando a composição de números ("quarenta" + "e" + "sete") fluida e natural.
 */
export function trimAudioBufferSilence(
  ctx: AudioContext,
  buffer: AudioBuffer,
  threshold = 0.016
): AudioBuffer {
  const channels = buffer.numberOfChannels;
  const length = buffer.length;
  const sampleRate = buffer.sampleRate;
  if (length === 0) return buffer;

  let firstVoice = -1;
  let lastVoice = -1;

  for (let i = 0; i < length; i++) {
    let peak = 0;
    for (let ch = 0; ch < channels; ch++) {
      const val = Math.abs(buffer.getChannelData(ch)[i]);
      if (val > peak) peak = val;
    }
    if (peak >= threshold) {
      if (firstVoice === -1) firstVoice = i;
      lastVoice = i;
    }
  }

  // Se o áudio inteiro for muito baixo, devolve sem cortar para não perder a gravação
  if (firstVoice === -1 || lastVoice <= firstVoice) {
    return buffer;
  }

  const padBefore = Math.floor(sampleRate * 0.03);
  const padAfter = Math.floor(sampleRate * 0.055);
  const start = Math.max(0, firstVoice - padBefore);
  const end = Math.min(length, lastVoice + padAfter);
  const trimmedLen = Math.max(1, end - start);

  if (trimmedLen >= length - Math.floor(sampleRate * 0.04)) {
    return buffer;
  }

  const trimmed = ctx.createBuffer(channels, trimmedLen, sampleRate);
  for (let ch = 0; ch < channels; ch++) {
    const src = buffer.getChannelData(ch).subarray(start, end);
    trimmed.copyToChannel(src, ch);
  }
  return trimmed;
}

/**
 * Gerencia salvamento, cache decodificado e reprodução fluida da voz gravada do usuário.
 */
export class CustomVoiceEngine {
  private clips = new Map<string, Blob>();
  private decodedCache = new Map<string, AudioBuffer>();
  private audioCtx: AudioContext | null = null;
  private activeSources: AudioBufferSourceNode[] = [];
  private activeCleanup: (() => void) | null = null;
  private activeResolve: (() => void) | null = null;
  private playToken = 0;
  private loaded = false;
  private listeners = new Set<(keys: string[]) => void>();

  subscribe(listener: (keys: string[]) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const keys = this.getRecordedKeys();
    for (const listener of this.listeners) {
      listener(keys);
    }
  }

  getRecordedKeys(): string[] {
    return Array.from(this.clips.keys());
  }

  getRecordedKeySet(): Set<string> {
    return new Set(this.clips.keys());
  }

  hasClip(key: string): boolean {
    return this.clips.has(key);
  }

  async loadAll(): Promise<string[]> {
    if (this.loaded) return this.getRecordedKeys();
    try {
      const db = await openVoiceDb();
      const records = await new Promise<StoredClipRecord[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => resolve((req.result as StoredClipRecord[]) || []);
        req.onerror = () => reject(req.error);
      });
      db.close();

      this.clips.clear();
      this.decodedCache.clear();
      for (const rec of records) {
        if (rec?.key && rec?.blob) {
          this.clips.set(rec.key, rec.blob);
        }
      }
      this.loaded = true;
      this.emit();
      return this.getRecordedKeys();
    } catch {
      this.loaded = true;
      return this.getRecordedKeys();
    }
  }

  async saveClip(key: string, blob: Blob): Promise<void> {
    this.clips.set(key, blob);
    this.decodedCache.delete(key);
    this.emit();

    try {
      const db = await openVoiceDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put({ key, blob, updatedAt: Date.now() } satisfies StoredClipRecord);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      // Mantém em memória durante a sessão mesmo se IndexedDB falhar
    }
  }

  async deleteClip(key: string): Promise<void> {
    this.clips.delete(key);
    this.decodedCache.delete(key);
    this.emit();

    try {
      const db = await openVoiceDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      // Ignora
    }
  }

  async clearAll(): Promise<void> {
    this.cancel();
    this.clips.clear();
    this.decodedCache.clear();
    this.emit();

    try {
      const db = await openVoiceDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch {
      // Ignora
    }
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  private async getDecodedClip(key: string): Promise<AudioBuffer | null> {
    const cached = this.decodedCache.get(key);
    if (cached) return cached;

    const blob = this.clips.get(key);
    const ctx = this.ensureAudioContext();
    if (!blob || !ctx) return null;

    try {
      const arr = await blob.arrayBuffer();
      const rawBuffer = await ctx.decodeAudioData(arr.slice(0));
      const trimmed = trimAudioBufferSilence(ctx, rawBuffer);
      this.decodedCache.set(key, trimmed);
      return trimmed;
    } catch {
      return null;
    }
  }

  cancel(): void {
    this.playToken += 1;
    for (const src of this.activeSources) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // Ignora
      }
    }
    this.activeSources = [];
    if (this.activeCleanup) {
      this.activeCleanup();
      this.activeCleanup = null;
    }
    if (this.activeResolve) {
      const resolve = this.activeResolve;
      this.activeResolve = null;
      resolve();
    }
  }

  async playClip(
    key: string,
    options: { rate: number; volume: number }
  ): Promise<boolean> {
    return this.playSteps([{ key }], options);
  }

  async speakNumber(
    number: number,
    style: SpeechStyle,
    options: { rate: number; volume: number }
  ): Promise<boolean> {
    await this.loadAll();
    const steps = buildRecordedSequence(number, this.getRecordedKeySet(), style);
    if (!steps || steps.length === 0) return false;
    return this.playSteps(steps, options);
  }

  private async playSteps(
    steps: SequenceStep[],
    options: { rate: number; volume: number }
  ): Promise<boolean> {
    const ctx = this.ensureAudioContext();
    if (!ctx) return false;

    this.cancel();
    const token = this.playToken;

    const buffers: Array<{ buffer: AudioBuffer; gapBeforeSec: number }> = [];
    for (const step of steps) {
      const rawBuf = await this.getDecodedClip(step.key);
      if (token !== this.playToken) return true;
      if (!rawBuf) return false;
      buffers.push({ buffer: rawBuf, gapBeforeSec: step.gapBeforeSec ?? 0 });
    }

    if (buffers.length === 0) return false;

    const playbackRate = Math.max(0.7, Math.min(1.35, options.rate));
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(Math.max(0, Math.min(1.5, options.volume)), ctx.currentTime);
    gainNode.connect(ctx.destination);

    let cursor = ctx.currentTime + 0.02;
    const sources: AudioBufferSourceNode[] = [];

    buffers.forEach((item, idx) => {
      if (idx > 0) {
        if (item.gapBeforeSec > 0) {
          cursor += item.gapBeforeSec / playbackRate;
        } else {
          cursor = Math.max(ctx.currentTime + 0.02, cursor - 0.035);
        }
      }

      const src = ctx.createBufferSource();
      src.buffer = item.buffer;
      src.playbackRate.value = playbackRate;
      src.connect(gainNode);
      src.start(cursor);
      sources.push(src);

      cursor += item.buffer.duration / playbackRate;
    });

    const cleanup = () => {
      try {
        gainNode.disconnect();
      } catch {
        // Ignora
      }
    };

    this.activeSources = sources;
    this.activeCleanup = cleanup;
    const lastSource = sources[sources.length - 1];

    return new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (this.activeSources === sources) {
          this.activeSources = [];
        }
        if (this.activeCleanup === cleanup) {
          this.activeCleanup = null;
        }
        cleanup();
        if (this.activeResolve === finish) {
          this.activeResolve = null;
        }
        resolve(true);
      };

      this.activeResolve = finish;
      lastSource.onended = finish;
    });
  }

  dispose(): void {
    this.cancel();
    this.decodedCache.clear();
    this.listeners.clear();
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }
}
