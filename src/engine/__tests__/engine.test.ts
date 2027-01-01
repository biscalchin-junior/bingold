import { FISH_VOICE_OPTIONS } from '../FishVoiceOptions';
import { voiceText } from '../FishAudioEngine';
import { RandomVoices } from '../RandomVoices';
import { randomTestBall } from '../BingoEngine';
import { BINGO_NICKNAMES_PT_BR } from '../SpeechService';
import { applyVoiceRate, setVoiceRate } from '../VoiceRate';
import { speakableText } from '../FishAudioEngine';
import { mickeyPhrase } from '../MickeyBordoes';
import { describe, expect, it, vi } from 'vitest';
import { BingoEngine, fisherYatesShuffle } from '../BingoEngine';
import { BINGO_PRESETS, DEFAULT_BINGO_CONFIG, getBingoLetter } from '../presets';
import {
  applyVoiceProfile,
  buildBallAnnouncement,
  DEFAULT_SPEECH_SETTINGS,
  isBrazilianPortugueseVoice,
  spellDigitsPtBr,
  VOICE_PROFILES,
} from '../SpeechService';
import { NEURAL_VOICES } from '../PiperNeuralEngine';
import { SILVIO_CLIPS, silvioClipForDraw, silvioPhrase } from '../SilvioBordoes';
import { dercyComplaint } from '../DercyReclamacoes';
import {
  QUICK_VOICE_PROMPTS,
  ballClipKey,
  buildRecordedSequence,
  calculateRecordedCoverage,
} from '../CustomVoiceStore';
import {
  CHARACTER_VOICE_MODELS,
  DEFAULT_FISH_CONFIG,
  getCharacterVoiceModel,
  getEffectiveReferenceId,
} from '../FishAudioEngine';
import { RepeatAllController } from '../RepeatAllController';
import { GlobePhysics } from '../GlobePhysics';
import type { BingoBall } from '../types';

function createSeededRng(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('BingoEngine', () => {
  it('usa por padrão cartela 1 a 75 (24 números) sem cantar letras', () => {
    expect(DEFAULT_BINGO_CONFIG.minNumber).toBe(1);
    expect(DEFAULT_BINGO_CONFIG.maxNumber).toBe(75);
    expect(DEFAULT_BINGO_CONFIG.cardNumbersCount).toBe(24);
    expect(DEFAULT_BINGO_CONFIG.useBingoLetters).toBe(false);

    const engine = new BingoEngine(DEFAULT_BINGO_CONFIG, createSeededRng(99));
    expect(engine.getTotalBalls()).toBe(75);

    const seen = new Set<number>();
    while (!engine.isFinished()) {
      const ball = engine.drawNext()!;
      expect(ball.letter).toBeNull();
      expect(ball.number).toBeGreaterThanOrEqual(1);
      expect(ball.number).toBeLessThanOrEqual(75);
      seen.add(ball.number);
    }
    expect(seen.size).toBe(75);
    expect(seen.has(0)).toBe(false);
  });

  it('sorteia todas as 76 bolinhas de 0 a 75 sem repetição e sem letras', () => {
    const preset075 = BINGO_PRESETS.find((p) => p.id === '0-75')!.config;
    const engine = new BingoEngine(preset075, createSeededRng(101));

    expect(engine.getTotalBalls()).toBe(76);
    const seen = new Set<number>();

    for (let i = 0; i < 76; i++) {
      const ball = engine.drawNext();
      expect(ball).not.toBeNull();
      expect(ball!.letter).toBeNull();
      expect(ball!.number).toBeGreaterThanOrEqual(0);
      expect(ball!.number).toBeLessThanOrEqual(75);
      expect(seen.has(ball!.number)).toBe(false);
      seen.add(ball!.number);
    }

    expect(seen.size).toBe(76);
    expect(seen.has(0)).toBe(true);
    expect(seen.has(75)).toBe(true);
    expect(engine.isFinished()).toBe(true);
    expect(engine.drawNext()).toBeNull();
  });

  it('sorteia todas as 101 bolinhas de 0 a 100 sem repetição e sem letras', () => {
    const preset0100 = BINGO_PRESETS.find((p) => p.id === '0-100')!.config;
    const engine = new BingoEngine(preset0100, createSeededRng(202));

    expect(engine.getTotalBalls()).toBe(101);
    const drawn: BingoBall[] = [];
    while (!engine.isFinished()) {
      const ball = engine.drawNext();
      if (ball) drawn.push(ball);
    }

    expect(drawn).toHaveLength(101);
    expect(drawn.every((b) => b.letter === null)).toBe(true);
    const sorted = engine.getSortedDrawn().map((b) => b.number);
    expect(sorted[0]).toBe(0);
    expect(sorted[100]).toBe(100);
  });

  it('nunca atribui letras aos números (cartela somente linhas e números)', () => {
    const cfg = { minNumber: 1, maxNumber: 75, useBingoLetters: true };
    expect(getBingoLetter(1, cfg)).toBeNull();
    expect(getBingoLetter(22, cfg)).toBeNull();
    expect(getBingoLetter(44, cfg)).toBeNull();
    expect(getBingoLetter(75, cfg)).toBeNull();
  });

  it('desfaz a última bolinha e devolve ao globo mantendo integridade do total', () => {
    const engine = new BingoEngine(DEFAULT_BINGO_CONFIG, createSeededRng(303));
    const first = engine.drawNext()!;
    const second = engine.drawNext()!;

    expect(engine.getDrawnCount()).toBe(2);
    expect(engine.getRemainingCount()).toBe(73);

    const undone = engine.undoLast();
    expect(undone?.number).toBe(second.number);
    expect(engine.getDrawnCount()).toBe(1);
    expect(engine.getRemainingCount()).toBe(74);
    expect(engine.getLastDrawn()?.number).toBe(first.number);
    expect(engine.isDrawn(second.number)).toBe(false);
  });

  it('confere a cartela real de 24 números (1 a 75) e identifica bingo completo ou pendente', () => {
    const engine = new BingoEngine(DEFAULT_BINGO_CONFIG, createSeededRng(404));
    // Números exatos da cartela N° 2001 (5x5 com centro livre = 24 números)
    const realCard24 = [
      10, 15, 12, 5, 6,
      16, 19, 22, 26, 25,
      44, 38, 40, 32,
      59, 57, 55, 56, 50,
      69, 74, 70, 73, 66,
    ];

    // Antes de sortear tudo, falta marcar
    engine.drawNext();
    const partial = engine.checkCard(realCard24);
    expect(partial.isComplete).toBe(false);
    expect(partial.outOfRangeNumbers).toEqual([]);
    expect(partial.enteredNumbers).toHaveLength(24);

    // Após sortear todas as 75 bolas, a cartela inteira completa
    while (!engine.isFinished()) {
      engine.drawNext();
    }
    const complete = engine.checkCard(realCard24);
    expect(complete.isComplete).toBe(true);
    expect(complete.progressPercent).toBe(100);
    expect(complete.missingNumbers).toEqual([]);
  });

  it('embaralhamento Fisher-Yates preserva exatamente todos os elementos', () => {
    const input = Array.from({ length: 50 }, (_, i) => i);
    const shuffled = fisherYatesShuffle(input, createSeededRng(7));
    expect(shuffled).toHaveLength(50);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(input);
    expect(shuffled).not.toEqual(input);
  });
});

describe('SpeechService helpers', () => {
  it('soletra algarismos em português para clareza com idosos', () => {
    expect(spellDigitsPtBr(47)).toBe('quatro, sete');
    expect(spellDigitsPtBr(60)).toBe('seis, zero');
    expect(spellDigitsPtBr(7)).toBe('');
  });

  it('monta locução clara sem cantar letras (apenas número e algarismos)', () => {
    const ball: BingoBall = {
      number: 44,
      letter: null,
      color: { id: 'green', main: '#059669', light: '#6ee7b7', dark: '#064e3b', ring: '#10b981', text: '#fff' },
      order: 5,
      drawnAt: 0,
    };

    expect(buildBallAnnouncement(ball, DEFAULT_SPEECH_SETTINGS)).toBe('Número 44. quatro, quatro.');
    expect(
      buildBallAnnouncement(ball, { ...DEFAULT_SPEECH_SETTINGS, style: 'classic' })
    ).toBe('Número 44.');
    expect(
      buildBallAnnouncement(ball, { ...DEFAULT_SPEECH_SETTINGS, style: 'number-only' })
    ).toBe('44');
    expect(buildBallAnnouncement(ball, DEFAULT_SPEECH_SETTINGS)).not.toMatch(/Letra/i);
  });

  it('oferece múltiplos perfis de locutor e somente vozes brasileiras (pt-BR)', () => {
    expect(VOICE_PROFILES.length).toBeGreaterThanOrEqual(6);
    expect(NEURAL_VOICES.length).toBe(2);
    expect(NEURAL_VOICES.every((v) => v.id.startsWith('pt_BR-'))).toBe(true);
    expect(isBrazilianPortugueseVoice({ lang: 'pt-BR', name: 'Microsoft Maria' })).toBe(true);
    expect(isBrazilianPortugueseVoice({ lang: 'pt-PT', name: 'Microsoft Raquel' })).toBe(false);
    expect(isBrazilianPortugueseVoice({ lang: 'en-US', name: 'Microsoft David' })).toBe(false);

    const grave = applyVoiceProfile(DEFAULT_SPEECH_SETTINGS, 'locutor-grave');
    expect(grave.voiceSource).toBe('profile');
    expect(grave.profileId).toBe('locutor-grave');
    expect(grave.pitch).toBeLessThan(0.8);

    const calma = applyVoiceProfile(DEFAULT_SPEECH_SETTINGS, 'calma-senior');
    expect(calma.rate).toBeLessThan(0.75);
  });
});

describe('RepeatAllController', () => {
  it('repete todos os números em ordem crescente com pausa entre eles', async () => {
    vi.useFakeTimers();
    const spoken: number[] = [];
    const onFinished = vi.fn();

    const balls: BingoBall[] = [42, 7, 19].map((num, idx) => ({
      number: num,
      letter: null,
      color: { id: 'blue', main: '#2563eb', light: '#93c5fd', dark: '#1e3a8a', ring: '#3b82f6', text: '#fff' },
      order: idx + 1,
      drawnAt: idx,
    }));

    const controller = new RepeatAllController(
      {
        speakBall: async (ball) => {
          spoken.push(ball.number);
        },
        onFinished,
      },
      2,
      'ascending'
    );

    controller.start(balls, 'ascending');
    await Promise.resolve();
    expect(spoken).toEqual([7]);
    expect(controller.getSnapshot().status).toBe('pausing');

    await vi.advanceTimersByTimeAsync(2100);
    expect(spoken).toEqual([7, 19]);

    await vi.advanceTimersByTimeAsync(2100);
    expect(spoken).toEqual([7, 19, 42]);
    expect(controller.getSnapshot().status).toBe('idle');
    expect(onFinished).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
  });

  it('permite pausar, ajustar tempo de pausa e parar no meio da repetição', async () => {
    vi.useFakeTimers();
    const spoken: number[] = [];
    const balls: BingoBall[] = [10, 20, 30].map((num, idx) => ({
      number: num,
      letter: null,
      color: { id: 'blue', main: '#2563eb', light: '#93c5fd', dark: '#1e3a8a', ring: '#3b82f6', text: '#fff' },
      order: idx + 1,
      drawnAt: idx,
    }));

    const controller = new RepeatAllController(
      {
        speakBall: async (ball) => {
          spoken.push(ball.number);
        },
      },
      4,
      'draw-order'
    );

    controller.start(balls, 'draw-order');
    await Promise.resolve();
    expect(spoken).toEqual([10]);

    controller.pause();
    expect(controller.getSnapshot().status).toBe('paused');

    await vi.advanceTimersByTimeAsync(10000);
    expect(spoken).toEqual([10]);

    controller.stop();
    expect(controller.getSnapshot().status).toBe('idle');
    vi.useRealTimers();
  });

  it('cancela a fala anterior antes de pular para o próximo ou voltar ao anterior', async () => {
    vi.useFakeTimers();
    const events: string[] = [];
    const balls: BingoBall[] = [5, 15, 25].map((num, idx) => ({
      number: num,
      letter: null,
      color: { id: 'blue', main: '#2563eb', light: '#93c5fd', dark: '#1e3a8a', ring: '#3b82f6', text: '#fff' },
      order: idx + 1,
      drawnAt: idx,
    }));

    const controller = new RepeatAllController(
      {
        speakBall: async (ball) => {
          events.push(`speak:${ball.number}`);
        },
        cancelSpeech: () => {
          events.push('cancel');
        },
      },
      3,
      'ascending'
    );

    controller.start(balls, 'ascending');
    await Promise.resolve();
    controller.stepNext();
    await Promise.resolve();
    controller.stepPrevious();
    await Promise.resolve();

    expect(events).toEqual(['speak:5', 'cancel', 'speak:15', 'cancel', 'speak:5']);

    controller.stop();
    vi.useRealTimers();
  });
});

describe('GlobePhysics', () => {
  it('mantém todas as bolinhas dentro dos limites do globo durante o giro', () => {
    const physics = new GlobePhysics(100);
    const config = DEFAULT_BINGO_CONFIG;
    const pool = Array.from({ length: 75 }, (_, i) => i + 1);

    physics.syncPool(pool, config);
    physics.kickTurbulence();

    for (let frame = 0; frame < 120; frame++) {
      physics.step(1 / 60, true);
    }

    expect(physics.balls.length).toBeGreaterThan(0);
    for (const ball of physics.balls) {
      const dist = Math.hypot(ball.x, ball.y);
      expect(dist).toBeLessThanOrEqual(physics.cageRadius);
      expect(Number.isFinite(ball.x)).toBe(true);
      expect(Number.isFinite(ball.y)).toBe(true);
    }
  });
});

describe('CustomVoiceStore (Minha Voz Gravada)', () => {
  it('monta todos os 75 números (1 a 75) usando as peças do Modo Rápido', () => {
    const keys75 = new Set(
      QUICK_VOICE_PROMPTS.filter(
        (p) => !['num_0', 'num_80', 'num_90', 'num_100'].includes(p.key)
      ).map((p) => p.key)
    );

    const cov = calculateRecordedCoverage(keys75, 1, 75);
    expect(cov.totalInRange).toBe(75);
    expect(cov.coveredCount).toBe(75);
    expect(cov.percent).toBe(100);
    expect(cov.missingNumbers).toEqual([]);

    // Testa composição de número composto com prefixo + algarismos (modo idosos)
    const seq47 = buildRecordedSequence(47, keys75, 'clear-digits');
    expect(seq47?.map((s) => s.key)).toEqual([
      'word_numero',
      'num_40',
      'word_e',
      'num_7',
      'num_4',
      'num_7',
    ]);

    // Modo curto toca apenas o número sem "Número" e sem repetir algarismos
    const seq47Short = buildRecordedSequence(47, keys75, 'number-only');
    expect(seq47Short?.map((s) => s.key)).toEqual(['num_40', 'word_e', 'num_7']);
  });

  it('cobre 100% de 0 a 100 com todas as 31 peças e prioriza gravação direta da bola', () => {
    const allKeys = new Set(QUICK_VOICE_PROMPTS.map((p) => p.key));
    const cov100 = calculateRecordedCoverage(allKeys, 0, 100);
    expect(cov100.totalInRange).toBe(101);
    expect(cov100.coveredCount).toBe(101);
    expect(cov100.percent).toBe(100);

    // Se gravou a bola 22 diretamente (ex.: com apelido), usa direto ball_22
    allKeys.add(ballClipKey(22));
    const seq22 = buildRecordedSequence(22, allKeys, 'clear-digits');
    expect(seq22).toEqual([{ key: 'ball_22' }]);

    // Sem peças gravadas, retorna null para acionar fallback automático
    expect(buildRecordedSequence(44, new Set(), 'classic')).toBeNull();
  });
});

describe('FishAudioEngine (Vozes reais PT-BR de Mickey, Pateta, Pato Donald, Silvio Santos, Dercy, Scooby, Salsicha, Cid, Patinhas, Esquilos, Xaropinho e Chacrinha)', () => {
  it('expõe modelos neurais reais PT-BR com amostra pública para os 14 personagens', () => {
    expect(CHARACTER_VOICE_MODELS.map((m) => m.id)).toEqual([
      'mickey',
      'pateta',
      'donald',
      'silvio',
      'dercy',
      'scooby',
      'salsicha',
      'cid',
      'patinhas',
      'alvin',
      'simon',
      'theodore',
      'xaropinho',
      'chacrinha',
    ]);
    for (const model of CHARACTER_VOICE_MODELS) {
      expect(model.defaultReferenceId.length).toBeGreaterThanOrEqual(20);
      expect(model.sampleAudioUrl.startsWith('https://')).toBe(true);
    }
    expect(getCharacterVoiceModel('mickey').defaultReferenceId).toBe(
      '6bdf37402f6041b9bd3e2de6f6dc693c'
    );
    expect(getCharacterVoiceModel('silvio').defaultReferenceId).toBe(
      'c1783e806b19495ea2db85ea2847ba01'
    );
    expect(getCharacterVoiceModel('dercy').defaultReferenceId).toBe(
      '1122b5e0c9ab49389c8907394607fa8e'
    );
  });

  it('respeita substituição customizada de reference_id por personagem', () => {
    expect(getEffectiveReferenceId('pateta', DEFAULT_FISH_CONFIG)).toBe(
      'ed7f998788b44fa59b680d92226480b7'
    );
    const customCfg = {
      ...DEFAULT_FISH_CONFIG,
      referenceOverrides: { pateta: 'custom_ref_12345' },
    };
    expect(getEffectiveReferenceId('pateta', customCfg)).toBe('custom_ref_12345');
  });
});

describe('Bordões do Silvio Santos', () => {
  it('toca trecho na primeira bola e a cada 5, alternando', () => {
    expect(silvioClipForDraw(1)).toBe(SILVIO_CLIPS['primeira-bola'][0]);
    expect(silvioClipForDraw(2)).toBeNull();
    expect(silvioClipForDraw(5)).toBe(SILVIO_CLIPS.sorteio[0]);
    expect(silvioClipForDraw(10)).toBe(SILVIO_CLIPS.sorteio[1]);
    expect(silvioClipForDraw(20)).toBe(SILVIO_CLIPS.sorteio[0]);
  });

  it('usa a mesma frase para o mesmo número (reaproveita o cache)', () => {
    expect(silvioPhrase(44)).toBe(silvioPhrase(44));
    expect(silvioPhrase(0)).toBe('Ma ôe!');
  });
});

describe('Reclamações da Dercy', () => {
  it('reclama só nos múltiplos de 3, sempre igual para o mesmo número', () => {
    expect(dercyComplaint(44)).toBeNull();
    expect(dercyComplaint(45)).not.toBeNull();
    expect(dercyComplaint(45)).toBe(dercyComplaint(45));
    expect(dercyComplaint(0)).toBe('Ai, que saco!');
  });
});

describe('voltar ao jogo anterior', () => {
  it('recupera o jogo zerado sem perder o atual', () => {
    const engine = new BingoEngine();
    expect(engine.restorePreviousRound()).toBe(false);
    engine.drawNext();
    engine.drawNext();
    const first = engine.getState();

    engine.resetRound();
    expect(engine.restorePreviousRound()).toBe(true);
    expect(engine.getState()).toEqual(first);
    expect(engine.hasPreviousRound()).toBe(false);

    engine.resetRound();
    engine.drawNext();
    const second = engine.getState();
    engine.restorePreviousRound();
    expect(engine.getState()).toEqual(first);
    engine.restorePreviousRound();
    expect(engine.getState()).toEqual(second);
  });
});

describe('bordões do Mickey', () => {
  it('põe uma frase antes e outra depois do número', () => {
    const phrase = mickeyPhrase(44, 'Número 44.');
    expect(phrase).toMatch(/^.+[!?] Número 44\. .+[!?]$/);
    expect(mickeyPhrase(44, 'Número 44.')).toBe(phrase);
  });
});

describe('texto enviado às vozes de personagem', () => {
  it('não leva ponto, para a voz não falar "ponto"', () => {
    expect(speakableText('Número 34. três, quatro.')).toBe('Número 34; três, quatro!');
    expect(speakableText('Número 7. Que saco!')).toBe('Número 7; Que saco!');
  });
});

describe('velocidade por voz', () => {
  it('cada voz lembra a velocidade que o operador deixou', () => {
    const base = { ...DEFAULT_SPEECH_SETTINGS, voiceSource: 'character' as const };
    const dercy = setVoiceRate({ ...base, characterVoiceId: 'dercy' }, 1.2);
    const mickey = applyVoiceRate(dercy, { ...dercy, characterVoiceId: 'mickey' });
    expect(mickey.rate).toBe(1);
    const back = applyVoiceRate(setVoiceRate(mickey, 0.9), { ...mickey, characterVoiceId: 'dercy' });
    expect(back.rate).toBe(1.2);
    expect(back.rateByVoice?.['character:mickey']).toBe(0.9);
  });
});

describe('bordão de cada número', () => {
  it('existe de 0 a 100, sem a palavra vetada', () => {
    for (let n = 0; n <= 100; n++) expect(BINGO_NICKNAMES_PT_BR[n]).toBeTruthy();
    expect(Object.values(BINGO_NICKNAMES_PT_BR).join(' ')).not.toMatch(/desgra/i);
  });
});

describe('chamada aleatória do teste de voz', () => {
  it('fica sempre dentro da faixa da cartela', () => {
    const config = { ...DEFAULT_BINGO_CONFIG, minNumber: 1, maxNumber: 75 };
    expect(randomTestBall(config, () => 0).number).toBe(1);
    expect(randomTestBall(config, () => 0.9999).number).toBe(75);
  });
});

describe('vozes aleatórias', () => {
  it('não repete o personagem seguido e repete o número com a mesma voz', () => {
    const voices = new RandomVoices(() => 0);
    const on = { ...DEFAULT_SPEECH_SETTINGS, randomVoices: true };
    const ball = (number: number) => ({ ...randomTestBall(DEFAULT_BINGO_CONFIG, () => 0), number });
    const first = voices.forDraw(ball(10), on);
    const second = voices.forDraw(ball(11), on);
    expect(first.voiceSource).toBe('character');
    expect(second.characterVoiceId).not.toBe(first.characterVoiceId);
    expect(voices.forRepeat(ball(10), on).characterVoiceId).toBe(first.characterVoiceId);
    expect(voices.forDraw(ball(12), DEFAULT_SPEECH_SETTINGS)).toBe(DEFAULT_SPEECH_SETTINGS);
  });
});

describe('preparar o áudio antes do sorteio', () => {
  it('mostra as próximas bolas sem sortear e usa nelas a voz já decidida', () => {
    const engine = new BingoEngine();
    const next = engine.peekNext(3);
    expect(engine.getDrawnCount()).toBe(0);
    const voices = new RandomVoices(() => 0.5);
    const on = { ...DEFAULT_SPEECH_SETTINGS, randomVoices: true };
    const planned = voices.preview(next, on);
    for (let i = 0; i < next.length; i++) {
      const ball = engine.drawNext()!;
      expect(ball.number).toBe(next[i].number);
      expect(voices.forDraw(ball, on).characterVoiceId).toBe(planned[i].characterVoiceId);
    }
  });
});

describe('emoção enviada à voz', () => {
  it('vai entre colchetes antes da frase, em todo personagem', () => {
    for (const model of CHARACTER_VOICE_MODELS) {
      expect(model.style).toBeTruthy();
      expect(voiceText('Número 7.', model.id)).toBe(`[${model.style}] Número 7!`);
    }
  });
});

describe('escolher quem entra no modo aleatório', () => {
  it('só usa os marcados, mesmo com um só', () => {
    const voices = new RandomVoices(() => 0.9);
    const ball = (number: number) => ({ ...randomTestBall(DEFAULT_BINGO_CONFIG, () => 0), number });
    const two = { ...DEFAULT_SPEECH_SETTINGS, randomVoices: true, randomPool: ['mickey' as const, 'cid' as const] };
    const used = [1, 2, 3, 4].map((n) => voices.forDraw(ball(n), two).characterVoiceId);
    expect(new Set(used)).toEqual(new Set(['mickey', 'cid']));
    const one = { ...two, randomPool: ['dercy' as const] };
    expect(voices.forDraw(ball(5), one).characterVoiceId).toBe('dercy');
    expect(voices.forDraw(ball(6), one).characterVoiceId).toBe('dercy');
  });
});

describe('versões das vozes', () => {
  it('cada personagem tem versões sem repetir, com a padrão em primeiro', () => {
    for (const model of CHARACTER_VOICE_MODELS) {
      const options = FISH_VOICE_OPTIONS[model.id];
      expect(options[0]).toBe(model.defaultReferenceId);
      expect(new Set(options).size).toBe(options.length);
    }
  });
});
