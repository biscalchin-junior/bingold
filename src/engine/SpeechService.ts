import { PiperNeuralEngine, NEURAL_VOICES } from './PiperNeuralEngine';
import { CustomVoiceEngine } from './CustomVoiceStore';
import { DERCY_MOMENTS, dercyComplaint } from './DercyReclamacoes';
import { MICKEY_MOMENTS, mickeyPhrase } from './MickeyBordoes';
import { SCOOBY_MOMENTS, scoobyPhrase } from './ScoobyBordoes';
import { SALSICHA_MOMENTS, salsichaPhrase } from './SalsichaBordoes';
import { CID_MOMENTS, cidPhrase } from './CidBordoes';
import { TURMA_BORDOES, turmaPhrase } from './TurmaBordoes';
import { SILVIO_CLIPS, silvioClipForDraw, silvioPhrase, silvioEnding, SILVIO_DRAW_CLIP_MAX_MS, type SilvioMoment } from './SilvioBordoes';
import {
  CHARACTER_VOICE_MODELS,
  FishAudioEngine,
  loadFishAudioConfig,
  type FishAudioConfig,
} from './FishAudioEngine';
import type {
  BingoBall,
  CharacterVoiceId,
  NeuralDownloadProgress,
  NeuralVoiceId,
  SpeechSettings,
  VoiceProfileDescriptor,
  VoiceProfileId,
} from './types';

export const VOICE_PROFILES: VoiceProfileDescriptor[] = [
  {
    id: 'clara-idosos',
    name: 'Locutora Clara (Padrão Idosos)',
    shortName: 'Locutora Clara',
    description: 'Voz feminina nítida e pausada, ideal para idosos anotarem',
    preferredGender: 'female',
    rate: 0.84,
    pitch: 1.02,
    style: 'clear-digits',
  },
  {
    id: 'locutor-grave',
    name: 'Locutor Masculino Grave',
    shortName: 'Locutor Grave',
    description: 'Timbre masculino firme e grave estilo apresentador de bingo',
    preferredGender: 'male',
    rate: 0.88,
    pitch: 0.72,
    style: 'clear-digits',
  },
  {
    id: 'radio-quermesse',
    name: 'Locutor de Quermesse / Rádio',
    shortName: 'Rádio / Quermesse',
    description: 'Voz animada e encorpada de festa comunitária',
    preferredGender: 'male',
    rate: 0.98,
    pitch: 0.82,
    style: 'classic',
  },
  {
    id: 'calma-senior',
    name: 'Voz Bem Calma (Sênior)',
    shortName: 'Bem Calma',
    description: 'Ritmo bem devagar e suave para máxima compreensão',
    preferredGender: 'female',
    rate: 0.68,
    pitch: 0.94,
    style: 'clear-digits',
  },
  {
    id: 'alegre-festa',
    name: 'Voz Alegre e Vibrante',
    shortName: 'Alegre',
    description: 'Tom mais alto e descontraído para bingo em família',
    preferredGender: 'female',
    rate: 1.02,
    pitch: 1.24,
    style: 'classic',
  },
  {
    id: 'divertida-aguda',
    name: 'Voz Divertida / Estilizada',
    shortName: 'Divertida',
    description: 'Timbre diferenciado e brincalhão para rodadas especiais',
    preferredGender: 'any',
    rate: 0.94,
    pitch: 1.42,
    style: 'classic',
  },
];

export const DEFAULT_SPEECH_SETTINGS: SpeechSettings = {
  enabled: true,
  voiceSource: 'profile',
  profileId: 'clara-idosos',
  voiceURI: null,
  neuralVoiceId: 'pt_BR-faber-medium',
  characterVoiceId: 'mickey',
  rate: 0.84,
  pitch: 1.02,
  volume: 1.0,
  style: 'clear-digits',
  useNicknames: false,
  soundEffectsEnabled: true,
  silvioBordoes: true,
  mickeyBordoes: true,
  scoobyBordoes: true,
  salsichaBordoes: true,
  cidBordoes: true,
  turmaBordoes: true,
  randomVoices: false,
};

const SPEECH_STORAGE_KEY = 'bingold_speech_settings_v2';

const DIGIT_WORDS_PT: Record<string, string> = {
  '0': 'zero',
  '1': 'um',
  '2': 'dois',
  '3': 'três',
  '4': 'quatro',
  '5': 'cinco',
  '6': 'seis',
  '7': 'sete',
  '8': 'oito',
  '9': 'nove',
};

/**
 * Bordão engraçado de cada número, de 0 a 100 (opcional, ativável pelo operador).
 */
export const BINGO_NICKNAMES_PT_BR: Record<number, string> = {
  0: 'Bola zero, o começo de tudo',
  1: 'Começou o jogo',
  2: 'Um casalzinho',
  3: 'Três porquinhos fugindo do lobo',
  4: 'Quatro pés de cadeira, senta aí',
  5: 'Cinco dedos, toca aqui',
  6: 'Meia dúzia, traz o pão',
  7: 'Machadinha',
  8: 'Quem acertar ganha um biscoito',
  9: 'Se chover ninguém se move',
  10: 'Craque de bola',
  11: 'Um atrás do outro',
  12: 'Dúzia de ovos, cuidado pra não quebrar',
  13: 'Número da sorte',
  14: 'O vizinho pediu açúcar de novo',
  15: 'Menina moça',
  16: 'Perdi a chinela outra vez',
  17: 'O cachorro comeu o chiclete',
  18: 'Já pode lavar a louça',
  19: 'Quem não anotou que se mexa',
  20: 'Olha o requinte',
  21: 'Comeram o pudim, não sobrou nenhum',
  22: 'Dois patinhos na lagoa',
  23: 'Acorda que é a sua vez',
  24: 'O pato caiu no prato',
  25: 'Alguém viu o meu brinco',
  26: 'O tio roncou outra vez',
  27: 'Pintou o sete',
  28: 'Café com biscoito',
  29: 'A dentadura se move',
  30: 'Quem sujou que pinta',
  31: 'Quem comeu todo o atum',
  32: 'Deixa o feijão pra depois',
  33: 'Idade de Cristo',
  34: 'Quem deixou a louça no quarto',
  35: 'Visita chegando, passa o trinco',
  36: 'Fala baixo, freguês',
  37: 'Grudou o chiclete',
  38: 'Esse bingo tá afoito',
  39: 'Do sofá ninguém me remove',
  40: 'Quarentão, já dói as costas',
  41: 'Barriga roncando de jejum',
  42: 'O almoço fica pra depois',
  43: 'Tropeçou outra vez',
  44: 'Gato no telhado do teatro',
  45: 'Fim do primeiro tempo',
  46: 'Cochilou, perdeu a vez',
  47: 'O tio só promete',
  48: 'Vovô dançando afoito',
  49: 'Quase lá e ninguém se comove',
  50: 'Meio século',
  51: 'Uma boa ideia',
  52: 'Arroz com feijão pra nós dois',
  53: 'O gato miou em japonês',
  54: 'O controle sumiu no sofá do quarto',
  55: 'A tia chegou de brinco',
  56: 'O primo comeu por três',
  57: 'Cuidado com o tapete',
  58: 'Lá vem bolo e biscoito',
  59: 'Espiar o vizinho não resolve',
  60: 'Sessentão e ainda inteirão',
  61: 'No bolso não tem nenhum',
  62: 'Os óculos estão na testa',
  63: 'A vovó ganhou outra vez',
  64: 'Meia furada no sapato',
  65: 'Fila preferencial, com afinco',
  66: 'Meia dúzia dupla',
  67: 'A tia descobriu a internet',
  68: 'Calma, não fica afoito',
  69: 'Um pra cima, outro pra baixo',
  70: 'Setentão dança até sem violão',
  71: 'Olho no espertinho da mesa',
  72: 'Primeiro o bingo, a louça depois',
  73: 'O cunhado pediu emprestado outra vez',
  74: 'Saiu pastel no prato',
  75: 'Fim da cartela tradicional',
  76: 'Ninguém mexe, que eu contei três vezes',
  77: 'Dois machados, sai de baixo',
  78: 'Pode molhar o biscoito',
  79: 'A cadeira range quando se move',
  80: 'Oitentão, mais esperto que a gente',
  81: 'Rapa a panela que não sobra nenhum',
  82: 'O cochilo vem depois',
  83: 'O papagaio falou inglês',
  84: 'Esconde o brigadeiro do gato',
  85: 'Dentadura no copo, eu não brinco',
  86: 'Sumiu a chinela de vocês',
  87: 'O vovô joga confete',
  88: 'Dois gordinhos',
  89: 'Quase noventa e ainda se move',
  90: 'A velha',
  91: 'Não sobrou pão nenhum',
  92: 'Feijoada agora, soneca depois',
  93: 'Só grita bingo quem for a vez',
  94: 'Quem ronca dorme fora do quarto',
  95: 'Calma com a pressa, que eu não brinco',
  96: 'De cabeça pra baixo é tudo outra vez',
  97: 'Segura o sorvete que ele derrete',
  98: 'Acabou o biscoito',
  99: 'Quem perder lava a louça',
  100: 'Centenário, cem',
};

export function spellDigitsPtBr(number: number): string {
  const str = String(number);
  if (str.length < 2) return '';
  return str
    .split('')
    .map((digit) => DIGIT_WORDS_PT[digit] ?? digit)
    .join(', ');
}

/**
 * Monta a frase falada em português brasileiro claro (somente números, sem cantar letras),
 * pensada para idosos ouvirem sem confusão.
 */
export function buildBallAnnouncement(ball: BingoBall, settings: SpeechSettings): string {
  const { number } = ball;
  const digits = number >= 10 && number <= 99 ? spellDigitsPtBr(number) : '';
  const nickname = settings.useNicknames ? BINGO_NICKNAMES_PT_BR[number] : undefined;

  let base = '';
  if (settings.style === 'number-only') {
    base = number === 0 ? 'Zero' : `${number}`;
  } else if (settings.style === 'clear-digits') {
    const prefix = `Número ${number}`;
    base = digits ? `${prefix}. ${digits}.` : `${prefix}.`;
  } else {
    base = `Número ${number}.`;
  }

  if (nickname && settings.style !== 'number-only') {
    return `${base} ${nickname}!`;
  }

  return base;
}

export function getVoiceProfile(profileId: VoiceProfileId): VoiceProfileDescriptor {
  return VOICE_PROFILES.find((p) => p.id === profileId) ?? VOICE_PROFILES[0];
}

export function applyVoiceProfile(
  current: SpeechSettings,
  profileId: VoiceProfileId
): SpeechSettings {
  const profile = getVoiceProfile(profileId);
  return {
    ...current,
    voiceSource: 'profile',
    profileId: profile.id,
    rate: profile.rate,
    pitch: profile.pitch,
    style: profile.style ?? current.style,
  };
}

export function loadSpeechSettings(): SpeechSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_SPEECH_SETTINGS };
    }
    const raw = window.localStorage.getItem(SPEECH_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SPEECH_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<SpeechSettings>;
    const validSource =
      parsed.voiceSource === 'profile' ||
      parsed.voiceSource === 'system' ||
      parsed.voiceSource === 'neural' ||
      parsed.voiceSource === 'recorded' ||
      parsed.voiceSource === 'character'
        ? parsed.voiceSource
        : DEFAULT_SPEECH_SETTINGS.voiceSource;

    const validNeural = NEURAL_VOICES.some((v) => v.id === parsed.neuralVoiceId)
      ? (parsed.neuralVoiceId as NeuralVoiceId)
      : DEFAULT_SPEECH_SETTINGS.neuralVoiceId;

    const validProfile = VOICE_PROFILES.some((p) => p.id === parsed.profileId)
      ? (parsed.profileId as VoiceProfileId)
      : DEFAULT_SPEECH_SETTINGS.profileId;

    const validCharacter = CHARACTER_VOICE_MODELS.some((c) => c.id === parsed.characterVoiceId)
      ? (parsed.characterVoiceId as CharacterVoiceId)
      : DEFAULT_SPEECH_SETTINGS.characterVoiceId;

    return {
      ...DEFAULT_SPEECH_SETTINGS,
      ...parsed,
      voiceSource: validSource,
      profileId: validProfile,
      neuralVoiceId: validNeural,
      characterVoiceId: validCharacter,
      rate: Math.max(0.55, Math.min(1.4, Number(parsed.rate ?? DEFAULT_SPEECH_SETTINGS.rate))),
      pitch: Math.max(0.5, Math.min(1.6, Number(parsed.pitch ?? DEFAULT_SPEECH_SETTINGS.pitch))),
      volume: Math.max(0, Math.min(1, Number(parsed.volume ?? DEFAULT_SPEECH_SETTINGS.volume))),
    };
  } catch {
    return { ...DEFAULT_SPEECH_SETTINGS };
  }
}

export function saveSpeechSettings(settings: SpeechSettings): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SPEECH_STORAGE_KEY, JSON.stringify(settings));
    }
  } catch {
    // Ignora
  }
}

const MALE_VOICE_HINT = /antonio|daniel|duarte|humberto|fabio|julio|donato|nicolau|valerio|andrew|brian|male|masculin/i;
const FEMALE_VOICE_HINT = /maria|francisca|thalita|raquel|brenda|elza|giovanna|leila|leticia|manuela|yara|luciana|heloisa|google português|ava|emma|female|feminin/i;

export function isBrazilianPortugueseVoice(voice: Pick<SpeechSynthesisVoice, 'lang' | 'name'>): boolean {
  const lang = voice.lang.toLowerCase().replace('_', '-');
  if (lang === 'pt-br') return true;
  if (lang.startsWith('pt') && /brasil|brazil/i.test(voice.name)) return true;
  return false;
}

/**
 * Serviço unificado de Voz do Bingold (somente vozes brasileiras pt-BR):
 * 1) Minha Voz Gravada pelo operador
 * 2) Vozes Neurais IA brasileiras (Piper WebAssembly — Faber e Edresson)
 * 3) 6 Perfis de Locutor prontos com timbres distintos
 * 4) Vozes em Português do Brasil instaladas no navegador/Windows
 */
export class SpeechService {
  private voices: SpeechSynthesisVoice[] = [];
  private activeTimer: ReturnType<typeof setTimeout> | null = null;
  private speakDelayTimer: ReturnType<typeof setTimeout> | null = null;
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private activeResolve: (() => void) | null = null;
  private pollTimers: ReturnType<typeof setTimeout>[] = [];
  /** Muda a cada cancel(): impede que um sorteio antigo continue depois do bordão. */
  private generation = 0;
  /** Quantas falas ou trechos ainda estão tocando (o auto-sorteio espera zerar). */
  private pending = 0;

  isBusy(): boolean {
    return this.pending > 0;
  }

  private track<T>(task: Promise<T>): Promise<T> {
    this.pending += 1;
    return task.finally(() => {
      this.pending -= 1;
    });
  }
  private voiceChangeListeners = new Set<(voices: SpeechSynthesisVoice[]) => void>();
  private neuralEngine = new PiperNeuralEngine();
  readonly customVoice = new CustomVoiceEngine();
  readonly fishAudio = new FishAudioEngine();
  private fishConfig: FishAudioConfig = loadFishAudioConfig();

  setFishConfig(config: FishAudioConfig): void {
    this.fishConfig = config;
  }

  constructor() {
    if (this.isSupported()) {
      this.refreshVoices();
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', this.handleVoicesChanged);
      } else {
        window.speechSynthesis.onvoiceschanged = this.handleVoicesChanged;
      }

      // Contorno para o carregamento assíncrono de vozes no Chrome/Edge no Windows
      for (const delay of [150, 450, 1000, 2200]) {
        const t = setTimeout(() => this.refreshVoices(), delay);
        this.pollTimers.push(t);
      }
    }
  }

  private handleVoicesChanged = (): void => {
    this.refreshVoices();
  };

  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    );
  }

  onNeuralProgress(listener: (progress: NeuralDownloadProgress) => void): () => void {
    return this.neuralEngine.onProgress(listener);
  }

  getStoredNeuralVoices(): Promise<NeuralVoiceId[]> {
    return this.neuralEngine.getStoredVoiceIds();
  }

  preloadNeuralVoice(voiceId: NeuralVoiceId): Promise<boolean> {
    return this.neuralEngine.preloadVoice(voiceId);
  }

  refreshVoices(): SpeechSynthesisVoice[] {
    if (!this.isSupported()) return [];
    const list = window.speechSynthesis.getVoices() || [];
    const sorted = list
      .filter((v) => isBrazilianPortugueseVoice(v))
      .sort((a, b) => a.name.localeCompare(b.name));

    const changed =
      sorted.length !== this.voices.length ||
      sorted.some((v, idx) => v.voiceURI !== this.voices[idx]?.voiceURI);

    this.voices = sorted;
    if (changed) {
      for (const listener of this.voiceChangeListeners) {
        listener(this.voices);
      }
    }
    return this.voices;
  }

  getVoices(): SpeechSynthesisVoice[] {
    if (this.voices.length === 0) {
      this.refreshVoices();
    }
    return [...this.voices];
  }

  onVoicesChange(listener: (voices: SpeechSynthesisVoice[]) => void): () => void {
    this.voiceChangeListeners.add(listener);
    return () => {
      this.voiceChangeListeners.delete(listener);
    };
  }

  pickVoiceForSettings(settings: SpeechSettings): {
    voice: SpeechSynthesisVoice | null;
    matchedGender: boolean;
  } {
    const voices = this.getVoices();
    if (voices.length === 0) return { voice: null, matchedGender: false };

    if (settings.voiceSource === 'system' && settings.voiceURI) {
      const exact = voices.find((v) => v.voiceURI === settings.voiceURI);
      if (exact) return { voice: exact, matchedGender: true };
    }

    const ptBrVoices = voices.filter(
      (v) => v.lang.toLowerCase().replace('_', '-') === 'pt-br'
    );
    const ptAllVoices =
      ptBrVoices.length > 0
        ? ptBrVoices
        : voices.filter((v) => v.lang.toLowerCase().startsWith('pt'));

    const candidates = ptAllVoices.length > 0 ? ptAllVoices : voices;

    if (settings.voiceSource === 'profile') {
      const profile = getVoiceProfile(settings.profileId);
      if (profile.preferredGender === 'male') {
        const male = candidates.find((v) => MALE_VOICE_HINT.test(v.name));
        if (male) return { voice: male, matchedGender: true };
        return { voice: candidates[0], matchedGender: false };
      }
      if (profile.preferredGender === 'female') {
        const female = candidates.find((v) => FEMALE_VOICE_HINT.test(v.name));
        if (female) return { voice: female, matchedGender: true };
      }
    }

    const natural = candidates.find((v) =>
      /francisca|antonio|thalita|google|maria|daniel|natural|online/i.test(v.name)
    );
    return { voice: natural ?? candidates[0], matchedGender: true };
  }

  cancel(): void {
    this.generation += 1;
    this.neuralEngine.cancel();
    this.customVoice.cancel();
    this.fishAudio.cancel();
    if (this.speakDelayTimer) {
      clearTimeout(this.speakDelayTimer);
      this.speakDelayTimer = null;
    }
    if (this.activeTimer) {
      clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    if (this.activeUtterance) {
      this.activeUtterance.onend = null;
      this.activeUtterance.onerror = null;
      this.activeUtterance = null;
    }
    if (this.isSupported()) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // Ignora
      }
    }
    if (this.activeResolve) {
      const resolve = this.activeResolve;
      this.activeResolve = null;
      resolve();
    }
  }

  private speakWithBrowser(text: string, settings: SpeechSettings): Promise<void> {
    if (!this.isSupported()) return Promise.resolve();

    const wasBusy = window.speechSynthesis.speaking || window.speechSynthesis.pending;
    if (wasBusy) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignora
      }
    }

    return new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (this.speakDelayTimer) {
          clearTimeout(this.speakDelayTimer);
          this.speakDelayTimer = null;
        }
        if (this.activeTimer) {
          clearTimeout(this.activeTimer);
          this.activeTimer = null;
        }
        if (this.activeUtterance) {
      this.activeUtterance.onend = null;
      this.activeUtterance.onerror = null;
      this.activeUtterance = null;
    }
        if (this.activeResolve === finish) {
          this.activeResolve = null;
        }
        resolve();
      };

      this.activeResolve = finish;

      const startSpeaking = () => {
        if (settled) return;
        try {
          const utterance = new SpeechSynthesisUtterance(text);
          // Mantém referência na instância para impedir coleta de lixo prematura no Chrome
          this.activeUtterance = utterance;
          utterance.lang = 'pt-BR';
          utterance.rate = settings.rate;
          utterance.volume = settings.volume;

          const { voice, matchedGender } = this.pickVoiceForSettings(settings);
          let effectivePitch = settings.pitch;
          if (
            settings.voiceSource === 'profile' &&
            matchedGender &&
            getVoiceProfile(settings.profileId).preferredGender === 'male' &&
            effectivePitch < 0.85
          ) {
            effectivePitch = 0.94;
          }
          utterance.pitch = Math.max(0.5, Math.min(1.6, effectivePitch));

          if (voice) {
            utterance.voice = voice;
            utterance.lang = voice.lang || 'pt-BR';
          }

          utterance.onend = finish;
          utterance.onerror = finish;

          const estimatedMs = Math.max(
            2600,
            Math.round((text.length * 120) / Math.max(0.5, settings.rate)) + 2600
          );
          this.activeTimer = setTimeout(finish, estimatedMs);

          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          window.speechSynthesis.speak(utterance);
        } catch {
          finish();
        }
      };

      // Pequeno intervalo após cancel() evita o bug clássico do Chrome/Windows que silencia a fala
      if (wasBusy) {
        this.speakDelayTimer = setTimeout(startSpeaking, 55);
      } else {
        startSpeaking();
      }
    });
  }

  speakText(text: string, settings: SpeechSettings): Promise<void> {
    return this.track(this.runSpeakText(text, settings));
  }

  private async runSpeakText(text: string, settings: SpeechSettings): Promise<void> {
    if (!settings.enabled || !text.trim()) {
      return;
    }

    this.cancel();

    if (settings.voiceSource === 'character') {
      const res = await this.fishAudio.speak(
        text,
        settings.characterVoiceId,
        this.fishConfig,
        {
          rate: settings.rate,
          volume: settings.volume,
        }
      );
      if (res.ok) return;
      // Fallback para voz brasileira do navegador se estiver sem chave ou offline
    }

    if (settings.voiceSource === 'neural') {
      const ok = await this.neuralEngine.speak(text, settings.neuralVoiceId, {
        rate: settings.rate,
        volume: settings.volume,
      });
      if (ok) return;
      // Fallback silencioso e seguro para a voz do navegador se a voz neural falhar/estiver offline
    }

    await this.speakWithBrowser(text, settings);
  }

  speakBall(ball: BingoBall, settings: SpeechSettings): Promise<void> {
    return this.track(this.runSpeakBall(ball, settings));
  }

  private async runSpeakBall(ball: BingoBall, settings: SpeechSettings): Promise<void> {
    if (!settings.enabled) return;

    if (settings.voiceSource === 'recorded') {
      this.cancel();
      const ok = await this.customVoice.speakNumber(ball.number, settings.style, {
        rate: settings.rate,
        volume: settings.volume,
      });
      if (ok) return;
      // Se o número ainda não foi gravado pelo usuário, usa fallback na voz padrão
    }

    const announcement = buildBallAnnouncement(ball, settings);
    await this.speakText(announcement, settings);
  }

  /** Toca um trecho gravado do Silvio. Retorna false se outra fala interrompeu. */
  private async playSilvioClip(
    url: string,
    settings: SpeechSettings,
    maxMs?: number
  ): Promise<boolean> {
    this.cancel();
    const generation = this.generation;
    const playing = this.fishAudio.playSampleUrl(url, settings.volume);
    // fishAudio.cancel() encerra só o trecho; a fala do número continua.
    const limit = maxMs ? setTimeout(() => this.fishAudio.cancel(), maxMs) : null;
    await playing;
    if (limit) clearTimeout(limit);
    return generation === this.generation;
  }

  private isDercy(settings: SpeechSettings): boolean {
    return settings.voiceSource === 'character' && settings.characterVoiceId === 'dercy';
  }

  /** Bordões do personagem escolhido (Mickey ou Scooby), se estiverem ligados. */
  private ownBordoes(settings: SpeechSettings) {
    if (settings.voiceSource !== 'character') return null;
    if (settings.characterVoiceId === 'mickey' && settings.mickeyBordoes) {
      return { moments: MICKEY_MOMENTS, phrase: mickeyPhrase };
    }
    if (settings.characterVoiceId === 'scooby' && settings.scoobyBordoes) {
      return { moments: SCOOBY_MOMENTS, phrase: scoobyPhrase };
    }
    if (settings.characterVoiceId === 'salsicha' && settings.salsichaBordoes) {
      return { moments: SALSICHA_MOMENTS, phrase: salsichaPhrase };
    }
    if (settings.characterVoiceId === 'cid' && settings.cidBordoes) {
      return { moments: CID_MOMENTS, phrase: cidPhrase };
    }
    const id = settings.characterVoiceId;
    if (settings.turmaBordoes && id in TURMA_BORDOES) {
      const turma = TURMA_BORDOES[id as keyof typeof TURMA_BORDOES];
      return {
        moments: turma.moments,
        phrase: (number: number, announcement: string) => turmaPhrase(turma, number, announcement),
      };
    }
    return null;
  }

  /** Som de um momento do jogo. Retorna false se outra fala interrompeu. */
  playMoment(
    moment: Exclude<SilvioMoment, 'primeira-bola' | 'sorteio'>,
    settings: SpeechSettings
  ): Promise<boolean> {
    return this.track(this.runPlayMoment(moment, settings));
  }

  private async runPlayMoment(
    moment: Exclude<SilvioMoment, 'primeira-bola' | 'sorteio'>,
    settings: SpeechSettings
  ): Promise<boolean> {
    if (!settings.enabled) return true;
    // Dercy, Mickey e Scooby falam no lugar dos trechos do Silvio.
    const own = this.isDercy(settings)
      ? DERCY_MOMENTS[moment]
      : (this.ownBordoes(settings)?.moments[moment] ?? null);
    if (own) {
      const speaking = this.speakText(own, settings);
      const generation = this.generation;
      await speaking;
      return generation === this.generation;
    }
    if (!settings.silvioBordoes) return true;
    return this.playSilvioClip(SILVIO_CLIPS[moment][0], settings);
  }

  /**
   * Anuncia uma bola recém-sorteada, com bordão. Repetições usam speakBall (sem bordão),
   * para quem está anotando ouvir só o número.
   */
  speakDrawnBall(ball: BingoBall, settings: SpeechSettings): Promise<void> {
    return this.track(this.runSpeakDrawnBall(ball, settings));
  }

  private async runSpeakDrawnBall(ball: BingoBall, settings: SpeechSettings): Promise<void> {
    if (!settings.enabled || settings.voiceSource === 'recorded') {
      return this.speakBall(ball, settings);
    }

    const clip = this.drawClip(ball, settings);
    if (clip) {
      if (!(await this.playSilvioClip(clip, settings, SILVIO_DRAW_CLIP_MAX_MS))) return;
      return this.speakBall(ball, settings);
    }
    return this.speakText(this.drawnText(ball, settings), settings);
  }

  /** Trecho gravado do Silvio que toca antes desta bola, se houver. */
  private drawClip(ball: BingoBall, settings: SpeechSettings): string | null {
    if (!settings.silvioBordoes || this.isDercy(settings) || this.ownBordoes(settings)) return null;
    return silvioClipForDraw(ball.order);
  }

  /** Frase falada quando a bola sai, com o bordão do personagem escolhido. */
  private drawnText(ball: BingoBall, settings: SpeechSettings): string {
    const announcement = buildBallAnnouncement(ball, settings);
    if (settings.style === 'number-only') return announcement;
    if (this.isDercy(settings)) {
      const complaint = dercyComplaint(ball.number);
      return complaint ? `${announcement} ${complaint}` : announcement;
    }
    const bordoes = this.ownBordoes(settings);
    if (bordoes) return bordoes.phrase(ball.number, announcement);
    const silvioVoice =
      settings.voiceSource === 'character' && settings.characterVoiceId === 'silvio';
    return silvioVoice && settings.silvioBordoes && !this.drawClip(ball, settings)
      ? `${silvioPhrase(ball.number)} ${announcement} ${silvioEnding(ball.number)}`
      : announcement;
  }

  /**
   * Gera e guarda o áudio de uma bola antes de ela ser falada (só vozes de personagem).
   * 'sorteio' é a chamada com bordão; 'repetir' é só o número.
   */
  async prepareBall(ball: BingoBall, settings: SpeechSettings, moment: 'sorteio' | 'repetir'): Promise<void> {
    if (!settings.enabled || settings.voiceSource !== 'character') return;
    const text =
      moment === 'sorteio' && !this.drawClip(ball, settings)
        ? this.drawnText(ball, settings)
        : buildBallAnnouncement(ball, settings);
    try {
      await this.fishAudio.synthesizeToCache(text, settings.characterVoiceId, this.fishConfig);
    } catch {
      // Sem internet agora: o áudio é gerado na hora da fala
    }
  }

  dispose(): void {
    this.cancel();
    this.neuralEngine.dispose();
    this.customVoice.dispose();
    this.fishAudio.dispose();
    for (const t of this.pollTimers) {
      clearTimeout(t);
    }
    this.pollTimers = [];
    if (this.isSupported() && typeof window.speechSynthesis.removeEventListener === 'function') {
      window.speechSynthesis.removeEventListener('voiceschanged', this.handleVoicesChanged);
    }
    this.voiceChangeListeners.clear();
  }
}
