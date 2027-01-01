export type BingoPresetId =
  | '0-75'
  | '1-75'
  | '0-100'
  | '1-100'
  | '1-90'
  | 'custom';

export type BingoLetter = 'B' | 'I' | 'N' | 'G' | 'O';

export interface BallColor {
  id: string;
  main: string;
  light: string;
  dark: string;
  ring: string;
  text: string;
}

export interface BingoConfig {
  presetId: BingoPresetId;
  minNumber: number;
  maxNumber: number;
  /** Quantidade de números na cartela comprada pelo jogador */
  cardNumbersCount: number;
  /** Mantido por compatibilidade de tipo; sorteador exibe e canta somente números */
  useBingoLetters: boolean;
}

export interface BingoPreset {
  id: Exclude<BingoPresetId, 'custom'>;
  name: string;
  shortLabel: string;
  description: string;
  config: BingoConfig;
}

export interface BingoBall {
  number: number;
  letter: BingoLetter | null;
  color: BallColor;
  /** Ordem em que a bola saiu (1 = primeira bola da rodada) */
  order: number;
  drawnAt: number;
}

export interface BingoState {
  config: BingoConfig;
  remainingPool: number[];
  drawnBalls: BingoBall[];
  roundNumber: number;
  startedAt: number | null;
}

export interface CardCheckResult {
  enteredNumbers: number[];
  matchedNumbers: number[];
  missingNumbers: number[];
  outOfRangeNumbers: number[];
  isComplete: boolean;
  progressPercent: number;
}

export type SpeechStyle = 'clear-digits' | 'classic' | 'number-only';

export type VoiceSourceType = 'profile' | 'system' | 'neural' | 'recorded' | 'character';

export type CharacterVoiceId = 'mickey' | 'pateta' | 'donald' | 'silvio' | 'dercy' | 'scooby' | 'salsicha' | 'cid' | 'patinhas' | 'alvin' | 'simon' | 'theodore' | 'xaropinho' | 'chacrinha';

export type VoiceProfileId =
  | 'clara-idosos'
  | 'locutor-grave'
  | 'radio-quermesse'
  | 'calma-senior'
  | 'alegre-festa'
  | 'divertida-aguda';

export type NeuralVoiceId = 'pt_BR-faber-medium' | 'pt_BR-edresson-low';

export interface NeuralVoiceDescriptor {
  id: NeuralVoiceId;
  name: string;
  region: string;
  gender: 'Masculina' | 'Feminina';
  description: string;
  approxSizeMb: number;
}

export interface VoiceProfileDescriptor {
  id: VoiceProfileId;
  name: string;
  shortName: string;
  description: string;
  preferredGender: 'female' | 'male' | 'any';
  rate: number;
  pitch: number;
  style?: SpeechStyle;
}

export interface NeuralDownloadProgress {
  voiceId: NeuralVoiceId;
  status: 'idle' | 'downloading' | 'synthesizing' | 'ready' | 'error';
  percent: number;
  message?: string;
}

export interface SpeechSettings {
  enabled: boolean;
  /** Origem selecionada: perfil pronto, voz específica do navegador ou voz neural IA (Piper) */
  voiceSource: VoiceSourceType;
  /** Perfil pronto quando voiceSource === 'profile' */
  profileId: VoiceProfileId;
  /** URI específica do navegador quando voiceSource === 'system' */
  voiceURI: string | null;
  /** Modelo neural Piper quando voiceSource === 'neural' */
  neuralVoiceId: NeuralVoiceId;
  /** Personagem real em PT-BR (Fish Audio) quando voiceSource === 'character' */
  characterVoiceId: CharacterVoiceId;
  rate: number;
  pitch: number;
  volume: number;
  style: SpeechStyle;
  useNicknames: boolean;
  soundEffectsEnabled: boolean;
  /** Liga os trechos gravados e as frases do Silvio Santos nos momentos do jogo. */
  silvioBordoes: boolean;
  mickeyBordoes: boolean;
  scoobyBordoes: boolean;
  salsichaBordoes: boolean;
  cidBordoes: boolean;
  /** Bordões do Tio Patinhas e dos Esquilos. */
  turmaBordoes: boolean;
  /** Cada bola cantada por um personagem sorteado. */
  randomVoices: boolean;
  /** Quem entra no modo aleatório (sem valor = todos). */
  randomPool?: CharacterVoiceId[];
  /** Velocidade guardada para cada voz. */
  rateByVoice?: Record<string, number>;
}

export type RepeatAllOrder = 'ascending' | 'draw-order';

export type RepeatAllStatus = 'idle' | 'speaking' | 'pausing' | 'paused';

export interface RepeatAllSnapshot {
  status: RepeatAllStatus;
  order: RepeatAllOrder;
  pauseSeconds: number;
  queue: BingoBall[];
  currentIndex: number;
  currentBall: BingoBall | null;
  pauseRemainingMs: number;
  pauseTotalMs: number;
}

export type ThemeMode = 'colorful' | 'classic' | 'high-contrast';
