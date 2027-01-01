import { secureRandomFloat, type RandomFloatFn } from './BingoEngine';
import { CHARACTER_VOICE_MODELS } from './FishAudioEngine';
import { applyVoiceRate } from './VoiceRate';
import type { BingoBall, CharacterVoiceId, SpeechSettings } from './types';

/**
 * Modo "vozes aleatórias": cada bola sorteada é cantada por um personagem diferente do anterior,
 * e o "repetir" usa a mesma voz que cantou aquele número.
 */
export class RandomVoices {
  private byNumber = new Map<number, CharacterVoiceId>();
  private last: CharacterVoiceId | null = null;
  /** Vozes já decididas para as próximas bolas, para o áudio ficar pronto antes. */
  private planned = new Map<number, CharacterVoiceId>();

  constructor(private rng: RandomFloatFn = secureRandomFloat) {}

  forDraw(ball: BingoBall, settings: SpeechSettings): SpeechSettings {
    if (!settings.randomVoices) return settings;
    const planned = this.planned.get(ball.number);
    const pool = this.pool(settings);
    const id = this.usable(planned, this.last, pool) ? planned! : this.pick(this.last, pool);
    this.planned.delete(ball.number);
    this.last = id;
    this.byNumber.set(ball.number, id);
    return this.asCharacter(settings, id);
  }

  /** Voz de cada uma das próximas bolas, na ordem em que vão sair. */
  preview(balls: BingoBall[], settings: SpeechSettings): SpeechSettings[] {
    if (!settings.randomVoices) return balls.map(() => settings);
    let previous = this.last;
    const pool = this.pool(settings);
    return balls.map((ball) => {
      const planned = this.planned.get(ball.number);
      const id = this.usable(planned, previous, pool) ? planned! : this.pick(previous, pool);
      this.planned.set(ball.number, id);
      previous = id;
      return this.asCharacter(settings, id);
    });
  }

  /** Personagens marcados; sem nenhum marcado, entram todos. */
  private pool(settings: SpeechSettings): CharacterVoiceId[] {
    const all = CHARACTER_VOICE_MODELS.map((m) => m.id);
    const chosen = all.filter((id) => settings.randomPool?.includes(id));
    return chosen.length ? chosen : all;
  }

  private usable(
    id: CharacterVoiceId | undefined,
    previous: CharacterVoiceId | null,
    pool: CharacterVoiceId[]
  ): boolean {
    return Boolean(id && pool.includes(id) && (id !== previous || pool.length === 1));
  }

  private pick(previous: CharacterVoiceId | null, pool: CharacterVoiceId[]): CharacterVoiceId {
    const others = pool.filter((id) => id !== previous);
    const options = others.length ? others : pool;
    return options[Math.floor(this.rng() * options.length)];
  }

  forRepeat(ball: BingoBall, settings: SpeechSettings): SpeechSettings {
    const id = settings.randomVoices ? this.byNumber.get(ball.number) : undefined;
    return id ? this.asCharacter(settings, id) : settings;
  }

  private asCharacter(settings: SpeechSettings, id: CharacterVoiceId): SpeechSettings {
    const next = applyVoiceRate(settings, { ...settings, voiceSource: 'character', characterVoiceId: id });
    // Os trechos gravados do Silvio só entram quando é a vez dele
    return { ...next, silvioBordoes: settings.silvioBordoes && id === 'silvio' };
  }
}
