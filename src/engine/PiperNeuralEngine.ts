import type {
  NeuralDownloadProgress,
  NeuralVoiceDescriptor,
  NeuralVoiceId,
} from './types';

export const NEURAL_VOICES: NeuralVoiceDescriptor[] = [
  {
    id: 'pt_BR-faber-medium',
    name: 'Faber — Locutor Brasileiro (IA HD)',
    region: 'Português (Brasil)',
    gender: 'Masculina',
    description: 'Voz neural masculina brasileira natural e clara (salva offline após o 1º uso)',
    approxSizeMb: 63,
  },
  {
    id: 'pt_BR-edresson-low',
    name: 'Edresson — Brasileiro Leve (IA)',
    region: 'Português (Brasil)',
    gender: 'Masculina',
    description: 'Voz neural masculina brasileira com síntese rápida em qualquer PC',
    approxSizeMb: 60,
  },
];

type PiperModule = typeof import('@mintplex-labs/piper-tts-web');

/**
 * Motor de Vozes Neurais IA no navegador usando Piper TTS (WebAssembly + ONNX).
 * - Baixa o modelo 1 única vez e guarda em cache local (OPFS) para uso offline.
 * - Mantém cache em memória dos áudios já falados para repetição instantânea.
 * - Corrige a troca de voz no singleton TtsSession._instance da biblioteca.
 */
export class PiperNeuralEngine {
  private piperPromise: Promise<PiperModule> | null = null;
  private activeVoiceId: NeuralVoiceId | null = null;
  private audioCtx: AudioContext | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeCleanup: (() => void) | null = null;
  private activeResolve: (() => void) | null = null;
  private activeToken = 0;
  private wavBlobCache = new Map<string, Blob>();
  private progressListeners = new Set<(progress: NeuralDownloadProgress) => void>();

  private loadPiper(): Promise<PiperModule> {
    if (!this.piperPromise) {
      this.piperPromise = import('@mintplex-labs/piper-tts-web');
    }
    return this.piperPromise;
  }

  onProgress(listener: (progress: NeuralDownloadProgress) => void): () => void {
    this.progressListeners.add(listener);
    return () => {
      this.progressListeners.delete(listener);
    };
  }

  private emitProgress(progress: NeuralDownloadProgress): void {
    for (const listener of this.progressListeners) {
      listener(progress);
    }
  }

  async getStoredVoiceIds(): Promise<NeuralVoiceId[]> {
    try {
      const piper = await this.loadPiper();
      const storedList = await piper.stored();
      const allowed = new Set<string>(NEURAL_VOICES.map((v) => v.id));
      return storedList.filter((id): id is NeuralVoiceId => allowed.has(id));
    } catch {
      return [];
    }
  }

  async preloadVoice(voiceId: NeuralVoiceId): Promise<boolean> {
    try {
      const piper = await this.loadPiper();
      this.emitProgress({
        voiceId,
        status: 'downloading',
        percent: 5,
        message: 'Preparando voz neural IA...',
      });

      await piper.download(voiceId, (p) => {
        const percent =
          p.total > 0 ? Math.min(99, Math.round((p.loaded / p.total) * 100)) : 50;
        this.emitProgress({
          voiceId,
          status: 'downloading',
          percent,
          message: `Baixando modelo da voz (${percent}%)...`,
        });
      });

      this.emitProgress({
        voiceId,
        status: 'ready',
        percent: 100,
        message: 'Voz neural pronta para uso offline!',
      });
      return true;
    } catch (error) {
      this.emitProgress({
        voiceId,
        status: 'error',
        percent: 0,
        message:
          error instanceof Error
            ? `Não foi possível baixar a voz neural (${error.message}).`
            : 'Não foi possível baixar a voz neural.',
      });
      return false;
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

  cancel(): void {
    this.activeToken += 1;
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

  private async ensureSession(voiceId: NeuralVoiceId) {
    const piper = await this.loadPiper();

    // Reseta o singleton quando o operador troca de voz neural
    if (this.activeVoiceId !== voiceId) {
      piper.TtsSession._instance = null;
      this.activeVoiceId = voiceId;
    }

    const session = await piper.TtsSession.create({
      voiceId,
      wasmPaths: {
        onnxWasm: '/ort/',
        piperData: `${piper.WASM_BASE}.data`,
        piperWasm: `${piper.WASM_BASE}.wasm`,
      },
      progress: (p) => {
        if (p.url === piper.INFERENCE_PROGRESS_URL) return;
        const percent =
          p.total > 0 ? Math.min(99, Math.round((p.loaded / p.total) * 100)) : 40;
        this.emitProgress({
          voiceId,
          status: 'downloading',
          percent,
          message: `Baixando voz neural (${percent}%)...`,
        });
      },
    });

    this.emitProgress({
      voiceId,
      status: 'ready',
      percent: 100,
    });

    return session;
  }

  /**
   * Sintetiza e reproduz o texto com a voz neural brasileira selecionada (Piper WebAssembly).
   */
  async speak(
    text: string,
    voiceId: NeuralVoiceId,
    options: { rate: number; volume: number }
  ): Promise<boolean> {
    if (typeof window === 'undefined' || !text.trim()) return false;
    const ctx = this.ensureAudioContext();
    if (!ctx) return false;

    this.cancel();
    const token = this.activeToken;
    const cacheKey = `${voiceId}::${text.trim()}`;

    try {
      let wavBlob = this.wavBlobCache.get(cacheKey);
      if (!wavBlob) {
        this.emitProgress({
          voiceId,
          status: 'synthesizing',
          percent: 100,
          message: 'Preparando áudio da voz neural...',
        });

        const session = await this.ensureSession(voiceId);
        if (token !== this.activeToken) return true;

        wavBlob = await session.predict(text.trim());
        if (token !== this.activeToken) return true;

        if (this.wavBlobCache.size > 160) {
          const oldestKey = this.wavBlobCache.keys().next().value;
          if (oldestKey) {
            this.wavBlobCache.delete(oldestKey);
          }
        }
        this.wavBlobCache.set(cacheKey, wavBlob);

        this.emitProgress({
          voiceId,
          status: 'ready',
          percent: 100,
        });
      }

      if (token !== this.activeToken) return true;

      const rawArr = await wavBlob.arrayBuffer();
      const decoded = await ctx.decodeAudioData(rawArr.slice(0));
      if (token !== this.activeToken) return true;

      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.playbackRate.value = Math.max(0.65, Math.min(1.4, options.rate));

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0, Math.min(1.5, options.volume)), ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);

      const cleanup = () => {
        try {
          gain.disconnect();
        } catch {
          // Ignora
        }
      };

      this.activeSource = source;
      this.activeCleanup = cleanup;

      return await new Promise<boolean>((resolve) => {
        let settled = false;
        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          if (this.activeSource === source) {
            this.activeSource = null;
          }
          if (this.activeCleanup === cleanup) {
            this.activeCleanup = null;
          }
          cleanup();
          if (this.activeResolve === finishCancel) {
            this.activeResolve = null;
          }
          resolve(ok);
        };
        const finishCancel = () => finish(true);

        this.activeResolve = finishCancel;
        source.onended = () => finish(true);
        source.start(ctx.currentTime + 0.015);
      });
    } catch (error) {
      this.emitProgress({
        voiceId,
        status: 'error',
        percent: 0,
        message:
          error instanceof Error
            ? `Voz neural indisponível no momento (${error.message}). Usando voz do navegador.`
            : 'Voz neural indisponível. Usando voz do navegador.',
      });
      return false;
    }
  }

  dispose(): void {
    this.cancel();
    this.wavBlobCache.clear();
    this.progressListeners.clear();
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }
}
