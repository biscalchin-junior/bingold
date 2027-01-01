import type { SpeechSettings } from './types';

/** Identifica a voz escolhida, para cada uma guardar a própria velocidade. */
export function voiceKey(s: SpeechSettings): string {
  if (s.voiceSource === 'character') return `character:${s.characterVoiceId}`;
  if (s.voiceSource === 'neural') return `neural:${s.neuralVoiceId}`;
  if (s.voiceSource === 'system') return `system:${s.voiceURI ?? ''}`;
  if (s.voiceSource === 'recorded') return 'recorded';
  return `profile:${s.profileId}`;
}

/** Aplica a velocidade guardada ao trocar de voz (voz nunca usada começa no normal). */
export function applyVoiceRate(prev: SpeechSettings, next: SpeechSettings): SpeechSettings {
  const prevKey = voiceKey(prev);
  const key = voiceKey(next);
  const rateByVoice = { ...prev.rateByVoice };
  if (key !== prevKey) rateByVoice[prevKey] = prev.rate;
  const fallback = key === prevKey ? prev.rate : next.voiceSource === 'profile' ? next.rate : 1;
  return { ...next, rate: rateByVoice[key] ?? fallback, rateByVoice };
}

/** Guarda a velocidade que o operador deixou para a voz escolhida. */
export function setVoiceRate(s: SpeechSettings, rate: number): SpeechSettings {
  return { ...s, rate, rateByVoice: { ...s.rateByVoice, [voiceKey(s)]: rate } };
}

/** Velocidade que uma voz vai usar, escolhida ou não. */
export function rateFor(s: SpeechSettings, voice: SpeechSettings): number {
  const key = voiceKey(voice);
  if (key === voiceKey(s)) return s.rate;
  return s.rateByVoice?.[key] ?? (voice.voiceSource === 'profile' ? voice.rate : 1);
}

/** Guarda a velocidade de qualquer voz sem trocar a que está escolhida. */
export function setRateFor(s: SpeechSettings, voice: SpeechSettings, rate: number): SpeechSettings {
  const key = voiceKey(voice);
  if (key === voiceKey(s)) return setVoiceRate(s, rate);
  return { ...s, rateByVoice: { ...s.rateByVoice, [key]: rate } };
}
