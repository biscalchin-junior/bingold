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
  /** Instrução de emoção enviada à Fish Audio entre colchetes (ela interpreta, não fala) */
  style: string;
}

/**
 * Modelos neurais reais em Português do Brasil (PT-BR) verificados na biblioteca Fish Audio.
 * Muito próximos das dublagens brasileiras originais, sem filtros robóticos artificiais.
 */
export const CHARACTER_VOICE_MODELS: CharacterVoiceModel[] = [
  {
    id: 'mickey',
    style: 'very excited and cheerful, high energy',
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
    style: 'delighted, playful and silly',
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
    style: 'excited and agitated',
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
    style: 'very excited TV game show host, big smile, loud',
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
    style: 'irritated, loud and sarcastic, comedic',
    name: 'Dercy Gonçalves (Brasil)',
    shortName: 'Dercy',
    emoji: '👵',
    description: 'Modelo neural em PT-BR da voz inconfundível da Dercy Gonçalves',
    defaultReferenceId: '1122b5e0c9ab49389c8907394607fa8e',
    sampleAudioUrl: 'https://platform.r2.fish.audio/tasks/2026-07-30/109592f392ed4c1bbb35cda7d962e07d.mp3',
    sampleCaption: 'Amostra real da voz da Dercy Gonçalves',
  },
  {
    id: 'scooby',
    style: 'excited and playful',
    name: 'Scooby-Doo (Dublagem BR)',
    shortName: 'Scooby-Doo',
    emoji: '🐕',
    description: 'Modelo neural em PT-BR do Scooby-Doo na dublagem de Orlando Drummond',
    defaultReferenceId: 'c8b8480a0446417aacc4dbc198878d2a',
    sampleAudioUrl: 'https://platform.r2.fish.audio/task/dc4c60d3d4fc456c940b7b96138d30ce.mp3',
    sampleCaption: 'Amostra da voz do Scooby-Doo',
  },
  {
    id: 'salsicha',
    style: 'nervous and excited, laid-back slang',
    name: 'Salsicha (Dublagem BR)',
    shortName: 'Salsicha',
    emoji: '🥪',
    description: 'Modelo neural em PT-BR do Salsicha na dublagem de Mário Monjardim',
    defaultReferenceId: 'ccfee7542e51426980391b9c6b40a220',
    sampleAudioUrl: 'https://platform.r2.fish.audio/task/f5cedc495faa4593baf38092d41e1e7e.mp3',
    sampleCaption: 'Amostra da voz do Salsicha',
  },
  {
    id: 'cid',
    style: 'solemn, deep and slow narration',
    name: 'Cid Moreira (Narração)',
    shortName: 'Cid Moreira',
    emoji: '📖',
    description: 'Modelo neural em PT-BR na voz solene de narração do Cid Moreira',
    defaultReferenceId: '85ecdf7683d64d0884d818971dbfddb4',
    sampleAudioUrl: 'https://platform.r2.fish.audio/task/4b6c4b2fcfed40c39c7c4b409f0d2e5f.mp3',
    sampleCaption: 'Amostra da voz do Cid Moreira',
  },
  {
    id: 'patinhas',
    style: 'grumpy but enthusiastic old miser',
    name: 'Tio Patinhas (Dublagem BR)',
    shortName: 'Tio Patinhas',
    emoji: '🎩',
    description: 'O pato mais rico e pão-duro do mundo',
    defaultReferenceId: '73d33b947c66410db07c18464570c9e5',
    sampleAudioUrl: 'https://platform.r2.fish.audio/task/5d0e5ae1f0354a9cb5f05beb18014dc8.mp3',
    sampleCaption: 'Amostra da voz do Tio Patinhas',
  },
  {
    id: 'alvin',
    style: 'very excited and mischievous, high energy',
    name: 'Alvin (Alvin e os Esquilos)',
    shortName: 'Alvin',
    emoji: '🐿️',
    description: 'O esquilo agitado e cantor',
    defaultReferenceId: '97c9af2420154aa4a08d4eff7424b5c0',
    sampleAudioUrl: 'https://platform.r2.fish.audio/task/3c209f4ae19041e2b57f73f1469a3f58.mp3',
    sampleCaption: 'Amostra da voz do Alvin',
  },
  {
    id: 'simon',
    style: 'confident, precise and a bit sarcastic',
    name: 'Simon (Alvin e os Esquilos)',
    shortName: 'Simon',
    emoji: '🤓',
    description: 'O esquilo inteligente de óculos',
    defaultReferenceId: '269690ad190d402d8caf619c672f651e',
    sampleAudioUrl: 'https://platform.r2.fish.audio/task/77ff28a9859147aebe564bc7d5682a2d.mp3',
    sampleCaption: 'Amostra da voz do Simon',
  },
  {
    id: 'theodore',
    style: 'delighted, sweet and childlike',
    name: 'Theodore (Alvin e os Esquilos)',
    shortName: 'Theodore',
    emoji: '🌰',
    description: 'O esquilo fofo e comilão',
    defaultReferenceId: '936714d6f99d4cacbc8cc1d2225a2da4',
    sampleAudioUrl: 'https://platform.r2.fish.audio/task/67cf4a75fe7d4778aeb96617202977d6.mp3',
    sampleCaption: 'Amostra da voz do Theodore',
  },
  {
    id: 'xaropinho',
    style: 'annoying, loud, mischievous and comedic',
    name: 'Xaropinho',
    shortName: 'Xaropinho',
    emoji: '🐭',
    description: 'O ratinho encrenqueiro do programa do Ratinho',
    defaultReferenceId: '4893c2c4c706424fbeaa3cdf671b6052',
    sampleAudioUrl: 'https://platform.r2.fish.audio/task/40037cf363ff4e1ea1ae695cd2ee5a4d.mp3',
    sampleCaption: 'Amostra da voz do Xaropinho',
  },
  {
    id: 'chacrinha',
    style: 'shouting, ecstatic auditorium show host',
    name: 'Chacrinha',
    shortName: 'Chacrinha',
    emoji: '📯',
    description: 'O Velho Guerreiro animando o auditório',
    defaultReferenceId: 'f41080a457d84491a7d1b46449830be0',
    sampleAudioUrl: 'https://platform.r2.fish.audio/task/308f587a1a614d86995e5d1986c4a7dd.mp3',
    sampleCaption: 'Amostra da voz do Chacrinha',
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
const FISH_MODEL_FAST_KEY = 'bingold_fish_model_rapido_v1';
/** Passou disso, a bola é cantada pela voz do navegador para o jogo não ficar mudo. */
const FISH_MAX_WAIT_MS = 6000;

export const DEFAULT_FISH_CONFIG: FishAudioConfig = {
  apiKey: '',
  model: 's2.1-pro-free',
  referenceOverrides: {},
};

/** Algumas vozes leem o ponto em voz alta ("ponto"): troca por vírgula ou exclamação. */
export function speakableText(text: string): string {
  return text.trim().replace(/\.+(?=\s)/g, ';').replace(/\.+$/, '!');
}

/** Texto que vai para a voz: emoção do personagem + frase sem pontos. */
export function voiceText(text: string, characterId: CharacterVoiceId): string {
  return `[${getCharacterVoiceModel(characterId).style}] ${speakableText(text)}`;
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
    // O s3-pro-free levava ~46s por fala (medido em 01/01/2027); o s2.1-pro-free leva ~2s
    if (!window.localStorage.getItem(FISH_MODEL_FAST_KEY)) {
      window.localStorage.setItem(FISH_MODEL_FAST_KEY, '1');
      if (parsed.model === 's3-pro-free') {
        parsed.model = 's2.1-pro-free';
        // Grava já: a configuração é lida mais de uma vez ao abrir a tela
        window.localStorage.setItem(FISH_CONFIG_STORAGE_KEY, JSON.stringify(parsed));
      }
    }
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
  /** Gerações em andamento: evita pedir o mesmo áudio duas vezes. */
  private pendingSynth = new Map<string, Promise<{ ok: boolean; blob?: Blob; error?: string }>>();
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

  synthesizeToCache(
    text: string,
    characterId: CharacterVoiceId,
    config: FishAudioConfig
  ): Promise<{ ok: boolean; blob?: Blob; error?: string }> {
    const key = `${getEffectiveReferenceId(characterId, config)}::${config.model}::${voiceText(text, characterId)}`;
    let pending = this.pendingSynth.get(key);
    if (!pending) {
      pending = this.synthesizeNow(text, characterId, config).finally(() => this.pendingSynth.delete(key));
      this.pendingSynth.set(key, pending);
    }
    return pending;
  }

  private async synthesizeNow(
    text: string,
    characterId: CharacterVoiceId,
    config: FishAudioConfig
  ): Promise<{ ok: boolean; blob?: Blob; error?: string }> {
    const referenceId = getEffectiveReferenceId(characterId, config);
    const spoken = voiceText(text, characterId);
    const cacheKey = `${referenceId}::${config.model}::${spoken}`;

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
      // Se a Fish demorar, desiste desta fala; a geração continua e fica guardada para a próxima
      let timer: ReturnType<typeof setTimeout> | undefined;
      const synth = await Promise.race([
        this.synthesizeToCache(text, characterId, config),
        new Promise<{ ok: false; blob?: Blob; error: string }>((resolve) => {
          timer = setTimeout(
            () => resolve({ ok: false, error: 'A Fish Audio demorou: usei a voz do navegador.' }),
            FISH_MAX_WAIT_MS
          );
        }),
      ]).finally(() => clearTimeout(timer));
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

      // Velocidade normal: Web Audio (imune a bloqueio de autoplay após fetch).
      // Outra velocidade: <audio> primeiro, que acelera sem afinar a voz. Um é reserva do outro.
      const viaElement = async () => {
        const tempUrl = URL.createObjectURL(synth.blob!);
        const ok = await this.playAudioElement(tempUrl, options.rate, options.volume);
        URL.revokeObjectURL(tempUrl);
        return ok;
      };
      const viaWebAudio = () =>
        this.playBlobWithWebAudio(synth.blob!, options.rate, options.volume, token);
      const [first, second] =
        Math.abs(options.rate - 1) < 0.01 ? [viaWebAudio, viaElement] : [viaElement, viaWebAudio];
      let played = await first();
      if (!played && token === this.playToken) {
        played = await second();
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
