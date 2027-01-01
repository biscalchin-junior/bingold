import type { CharacterVoiceId } from './types';

export interface CharacterVoiceModel {
  id: CharacterVoiceId;
  name: string;
  shortName: string;
  emoji: string;
  description: string;
  /** ID do modelo neural real em Português do Brasil na biblioteca Fish Audio */
  defaultReferenceId: string;
  /** URL pública de amostra real do personagem para prévia antes mesmo de configurar a chave */
  sampleAudioUrl: string;
  /** Frase de estilo natural que combina com o personagem ao cantar */
  sampleCaption: string;
}

/**
 * Modelos neurais reais em Português do Brasil (PT-BR) verificados na biblioteca Fish Audio.
 * Muito próximos das dublagens brasileiras originais, sem filtros robóticos artificiais.
 */
export const CHARACTER_VOICE_MODELS: CharacterVoiceModel[] = [
  {
    id: 'mickey',
    name: 'Mickey Mouse (Dublagem BR)',
    shortName: 'Mickey',
    emoji: '🐭',
    description: 'Modelo neural em PT-BR baseado na voz brasileira do Mickey (30 mil+ usos)',
    defaultReferenceId: '6bdf37402f6041b9bd3e2de6f6dc693c',
    sampleAudioUrl: 'https://platform.r2.fish.audio/task/50c2f99427cf4f61bbfe00d98f309146.mp3',
    sampleCaption: 'Amostra real da voz brasileira do Mickey',
  },
  {
    id: 'pateta',
    name: 'Pateta (Dublagem BR)',
    shortName: 'Pateta',
    emoji: '🐶',
    description: 'Modelo neural em PT-BR com o timbre brasileiro característico do Pateta',
    defaultReferenceId: 'ed7f998788b44fa59b680d92226480b7',
    sampleAudioUrl: 'https://platform.r2.fish.audio/task/0b69ab42678c417db3b021324583944e.mp3',
    sampleCaption: 'Amostra real da voz brasileira do Pateta',
  },
  {
    id: 'donald',
    name: 'Pato Donald (Dublagem BR)',
    shortName: 'Pato Donald',
    emoji: '🦆',
    description: 'Modelo neural em PT-BR com a voz original do Pato Donald (9,6 mil+ usos)',
    defaultReferenceId: '113e63bd38eb43d2a6ea06af048fb2ab',
    sampleAudioUrl: 'https://platform.r2.fish.audio/task/5e0c33b15f2b405ba44c53babe94ade2.mp3',
    sampleCaption: 'Amostra real da voz brasileira do Pato Donald',
  },
  {
    id: 'silvio',
    name: 'Silvio Santos (Brasil)',
    shortName: 'Silvio Santos',
    emoji: '🎤',
    description: 'Modelo neural em PT-BR da voz clássica do Silvio Santos (20 mil+ usos)',
    defaultReferenceId: 'c1783e806b19495ea2db85ea2847ba01',
    sampleAudioUrl: 'https://platform.r2.fish.audio/task/31a0624c04fb44b3ac057bde1726d3bf.mp3',
    sampleCaption: 'Amostra real da voz do Silvio Santos',
  },
  {
    id: 'dercy',
    name: 'Dercy Gonçalves (Brasil)',
    shortName: 'Dercy',
    emoji: '👵',
    description: 'Modelo neural em PT-BR da voz inconfundível da Dercy Gonçalves',
    defaultReferenceId: '1122b5e0c9ab49389c8907394607fa8e',
    sampleAudioUrl: 'https://platform.r2.fish.audio/tasks/2026-07-30/109592f392ed4c1bbb35cda7d962e07d.mp3',
    sampleCaption: 'Amostra real da voz da Dercy Gonçalves',
  },
];

export interface FishAudioConfig {
  apiKey: string;
  model: 's3-pro-free' | 's2.1-pro-free' | 's3-pro' | 's2.1-pro';
  referenceOverrides: Partial<Record<CharacterVoiceId, string>>;
}

export interface FishSearchModelResult {
  id: string;
  title: string;
  description: string;
  taskCount: number;
  likeCount: number;
  sampleAudioUrl: string | null;
}

export interface CharacterPlaybackStatus {
  characterId: CharacterVoiceId;
  state: 'idle' | 'generating' | 'playing' | 'success' | 'error';
  message?: string;
}

const FISH_CONFIG_STORAGE_KEY = 'bingold_fish_audio_cfg_v1';
const FISH_CACHE_DB_NAME = 'bingold_fish_audio_cache_v2';
const FISH_CACHE_STORE = 'audio_clips';

export const DEFAULT_FISH_CONFIG: FishAudioConfig = {
  apiKey: '',
  model: 's3-pro-free',
  referenceOverrides: {},
};

/** Algumas vozes leem o ponto em voz alta ("ponto"): troca por vírgula ou exclamação. */
export function speakableText(text: string): string {
  return text.trim().replace(/\.+(?=\s)/g, ',').replace(/\.+$/, '!');
}

export function getCharacterVoiceModel(id: CharacterVoiceId): CharacterVoiceModel {
  return CHARACTER_VOICE_MODELS.find((m) => m.id === id) ?? CHARACTER_VOICE_MODELS[0];
}

export function getEffectiveReferenceId(
  id: CharacterVoiceId,
  config: FishAudioConfig
): string {
  const custom = config.referenceOverrides[id]?.trim();
  if (custom) return custom;
  return getCharacterVoiceModel(id).defaultReferenceId;
}

export function loadFishAudioConfig(): FishAudioConfig {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_FISH_CONFIG, referenceOverrides: {} };
    }
    const raw = window.localStorage.getItem(FISH_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_FISH_CONFIG, referenceOverrides: {} };
    const parsed = JSON.parse(raw) as Partial<FishAudioConfig>;
    const validModel =
      parsed.model === 's3-pro-free' ||
      parsed.model === 's2.1-pro-free' ||
      parsed.model === 's3-pro' ||
      parsed.model === 's2.1-pro'
        ? parsed.model
        : DEFAULT_FISH_CONFIG.model;
    return {
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '',
      model: validModel,
      referenceOverrides:
        parsed.referenceOverrides && typeof parsed.referenceOverrides === 'object'
          ? { ...parsed.referenceOverrides }
          : {},
    };
  } catch {
    return { ...DEFAULT_FISH_CONFIG, referenceOverrides: {} };
  }
}

export function saveFishAudioConfig(config: FishAudioConfig): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(FISH_CONFIG_STORAGE_KEY, JSON.stringify(config));
    }
  } catch {
    // Ignora
  }
}

interface CachedFishClip {
  key: string;
  blob: Blob;
  createdAt: number;
}

function openFishCacheDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível'));
      return;
    }
    const req = indexedDB.open(FISH_CACHE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(FISH_CACHE_STORE)) {
        db.createObjectStore(FISH_CACHE_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Erro ao abrir cache de áudio'));
  });
}

async function readCachedClip(key: string): Promise<Blob | null> {
  try {
    const db = await openFishCacheDb();
    const rec = await new Promise<CachedFishClip | undefined>((resolve, reject) => {
      const tx = db.transaction(FISH_CACHE_STORE, 'readonly');
      const req = tx.objectStore(FISH_CACHE_STORE).get(key);
      req.onsuccess = () => resolve(req.result as CachedFishClip | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rec?.blob ?? null;
  } catch {
    return null;
  }
}

async function writeCachedClip(key: string, blob: Blob): Promise<void> {
  try {
    const db = await openFishCacheDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(FISH_CACHE_STORE, 'readwrite');
      tx.objectStore(FISH_CACHE_STORE).put({
        key,
        blob,
        createdAt: Date.now(),
      } satisfies CachedFishClip);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignora erros de cache
  }
}

/**
 * Busca modelos brasileiros reais na biblioteca pública da Fish Audio via proxy local.
 */
export async function searchFishModelsPtBr(query: string): Promise<FishSearchModelResult[]> {
  const res = await fetch(`/api/fish-models?q=${encodeURIComponent(query)}`);
  if (!res.ok) {
    throw new Error(`Erro HTTP ${res.status} ao buscar modelos.`);
  }
  const data = (await res.json()) as {
    items?: Array<{
      _id?: string;
      title?: string;
      description?: string;
      task_count?: number;
      like_count?: number;
      samples?: Array<{ audio?: string }>;
    }>;
  };
  return (data.items || [])
    .filter((item) => Boolean(item._id && item.title))
    .map((item) => ({
      id: item._id!,
      title: item.title!,
      description: item.description || '',
      taskCount: item.task_count || 0,
      likeCount: item.like_count || 0,
      sampleAudioUrl: item.samples?.[0]?.audio || null,
    }));
}

/**
 * Motor das vozes neurais reais de personagens em PT-BR (Mickey, Pateta e Pato Donald)
 * usando a API oficial da Fish Audio + cache offline permanente em IndexedDB.
 */
export class FishAudioEngine {
  private audioCtx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeGain: GainNode | null = null;
  private activeAudio: HTMLAudioElement | null = null;
  private activeResolve: (() => void) | null = null;
  private playToken = 0;
  private blobMemCache = new Map<string, Blob>();
  private statusListeners = new Set<(status: CharacterPlaybackStatus) => void>();

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  /** Desbloqueia o AudioContext no clique do usuário para evitar bloqueio de autoplay após fetch. */
  unlockAudio(): void {
    this.ensureAudioContext();
  }

  onStatus(listener: (status: CharacterPlaybackStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  private emitStatus(status: CharacterPlaybackStatus): void {
    for (const listener of this.statusListeners) {
      listener(status);
    }
  }

  cancel(): void {
    this.playToken += 1;
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // Ignora
      }
      this.activeSource = null;
    }
    if (this.activeGain) {
      try {
        this.activeGain.disconnect();
      } catch {
        // Ignora
      }
      this.activeGain = null;
    }
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
      } catch {
        // Ignora
      }
      this.activeAudio = null;
    }
    if (this.activeResolve) {
      const resolve = this.activeResolve;
      this.activeResolve = null;
      resolve();
    }
  }

  /**
   * Reproduz a amostra real pública do personagem (funciona sem precisar de chave de API!).
   */
  async playSampleUrl(url: string, volume = 1.0): Promise<boolean> {
    if (typeof window === 'undefined' || !url) return false;
    this.unlockAudio();
    this.cancel();
    return this.playAudioElement(url, 1.0, volume);
  }

  private async playBlobWithWebAudio(blob: Blob, rate: number, volume: number, token: number): Promise<boolean> {
    const ctx = this.ensureAudioContext();
    if (!ctx) return false;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const raw = await blob.arrayBuffer();
      if (token !== this.playToken) return true;
      const decoded = await ctx.decodeAudioData(raw.slice(0));
      if (token !== this.playToken) return true;

      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.playbackRate.value = Math.max(0.7, Math.min(1.35, rate));

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0, Math.min(1.5, volume)), ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);

      this.activeSource = source;
      this.activeGain = gain;

      return await new Promise<boolean>((resolve) => {
        let settled = false;
        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          if (this.activeSource === source) this.activeSource = null;
          if (this.activeGain === gain) {
            try {
              gain.disconnect();
            } catch {
              // Ignora
            }
            this.activeGain = null;
          }
          if (this.activeResolve === finishCancel) this.activeResolve = null;
          resolve(ok);
        };
        const finishCancel = () => finish(true);

        this.activeResolve = finishCancel;
        source.onended = () => finish(true);
        source.start(ctx.currentTime + 0.01);
      });
    } catch {
      return false;
    }
  }

  private playAudioElement(url: string, rate: number, volume: number): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      const audio = new Audio(url);
      audio.volume = Math.max(0, Math.min(1, volume));
      audio.playbackRate = Math.max(0.7, Math.min(1.35, rate));
      audio.preservesPitch = true;

      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (this.activeAudio === audio) {
          this.activeAudio = null;
        }
        if (this.activeResolve === finishCancel) {
          this.activeResolve = null;
        }
        resolve(ok);
      };
      const finishCancel = () => finish(true);

      this.activeAudio = audio;
      this.activeResolve = finishCancel;
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);

      void audio.play().catch(() => finish(false));
    });
  }

  async synthesizeToCache(
    text: string,
    characterId: CharacterVoiceId,
    config: FishAudioConfig
  ): Promise<{ ok: boolean; blob?: Blob; error?: string }> {
    const referenceId = getEffectiveReferenceId(characterId, config);
    const spoken = speakableText(text);
    const cacheKey = `${referenceId}::${spoken}`;

    const memBlob = this.blobMemCache.get(cacheKey);
    if (memBlob) {
      return { ok: true, blob: memBlob };
    }

    const diskBlob = await readCachedClip(cacheKey);
    if (diskBlob) {
      this.blobMemCache.set(cacheKey, diskBlob);
      return { ok: true, blob: diskBlob };
    }

    if (!config.apiKey.trim()) {
      return {
        ok: false,
        error: 'Configure sua chave gratuita da Fish Audio para cantar com a voz real do personagem.',
      };
    }

    const response = await fetch('/api/fish-tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-fish-api-key': config.apiKey.trim(),
      },
      body: JSON.stringify({
        text: spoken,
        reference_id: referenceId,
        model: config.model,
      }),
    });

    if (!response.ok) {
      let errMsg = `Erro HTTP ${response.status} ao gerar áudio.`;
      try {
        const parsed = (await response.json()) as { error?: string };
        if (parsed?.error) errMsg = parsed.error;
      } catch {
        // Usa mensagem padrão
      }
      return { ok: false, error: errMsg };
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('audio/')) {
      return {
        ok: false,
        error:
          'O servidor local não retornou áudio (/api/fish-tts respondeu outro formato). Reinicie o servidor npm run dev.',
      };
    }

    const mp3Blob = await response.blob();
    if (mp3Blob.size < 256) {
      return { ok: false, error: 'Áudio vazio retornado pela API Fish Audio.' };
    }

    await writeCachedClip(cacheKey, mp3Blob);
    this.blobMemCache.set(cacheKey, mp3Blob);
    return { ok: true, blob: mp3Blob };
  }

  /**
   * Canta o texto usando o modelo neural real do personagem (com cache offline em IndexedDB).
   */
  async speak(
    text: string,
    characterId: CharacterVoiceId,
    config: FishAudioConfig,
    options: { rate: number; volume: number }
  ): Promise<{ ok: boolean; needsApiKey?: boolean; error?: string }> {
    if (typeof window === 'undefined' || !text.trim()) {
      return { ok: false };
    }

    this.unlockAudio();
    this.cancel();
    const token = this.playToken;
    const model = getCharacterVoiceModel(characterId);

    this.emitStatus({
      characterId,
      state: 'generating',
      message: `Gerando voz real de ${model.shortName}...`,
    });

    try {
      const synth = await this.synthesizeToCache(text, characterId, config);
      if (token !== this.playToken) return { ok: true };

      if (!synth.ok || !synth.blob) {
        const needsApiKey = !config.apiKey.trim();
        this.emitStatus({
          characterId,
          state: 'error',
          message: synth.error,
        });
        return { ok: false, needsApiKey, error: synth.error };
      }

      this.emitStatus({
        characterId,
        state: 'playing',
      });

      // Tenta primeiro via Web Audio API (imune a bloqueio de autoplay após fetch); fallback para <audio>
      let played = await this.playBlobWithWebAudio(
        synth.blob,
        options.rate,
        options.volume,
        token
      );
      if (!played && token === this.playToken) {
        const tempUrl = URL.createObjectURL(synth.blob);
        played = await this.playAudioElement(tempUrl, options.rate, options.volume);
        URL.revokeObjectURL(tempUrl);
      }

      if (token === this.playToken) {
        this.emitStatus(
          played
            ? {
                characterId,
                state: 'success',
                message: `Voz real de ${model.shortName} funcionando!`,
              }
            : {
                characterId,
                state: 'error',
                message: 'O navegador bloqueou ou não conseguiu reproduzir o áudio MP3.',
              }
        );
      }
      return { ok: played };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha de conexão com Fish Audio.';
      this.emitStatus({ characterId, state: 'error', message: msg });
      return { ok: false, error: msg };
    }
  }

  dispose(): void {
    this.cancel();
    this.blobMemCache.clear();
    this.statusListeners.clear();
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }
}
