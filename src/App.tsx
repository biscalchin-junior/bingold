import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dices,
  Volume2,
  VolumeX,
  Repeat,
  RotateCcw,
  Shuffle,
  Undo2,
  Sliders,
  Eye,
  EyeOff,
  Trophy,
  Smartphone,
  Maximize2,
  Minimize2,
  Palette,
  Play,
  Pause,
} from 'lucide-react';
import {
  BingoEngine,
  BINGO_PRESETS,
  RepeatAllController,
  SoundEffectsService,
  SpeechService,
  calculateRecordedCoverage,
  loadFishAudioConfig,
  loadSpeechSettings,
  saveFishAudioConfig,
  saveSpeechSettings,
  type BingoBall,
  type BingoConfig,
  type BingoState,
  type CharacterPlaybackStatus,
  type CharacterVoiceId,
  type FishAudioConfig,
  type NeuralDownloadProgress,
  type NeuralVoiceId,
  type RepeatAllOrder,
  type RepeatAllSnapshot,
  type SpeechSettings,
  type ThemeMode,
  applyVoiceRate,
  setRateFor,
  randomTestBall,
  RandomVoices,
  voiceKey,
} from './engine';
import { silvioWinner } from './engine/SilvioBordoes';
import { useFitScreen } from './hooks/useFitScreen';
import { BingoGlobe } from './components/BingoGlobe';
import { BallSpotlight } from './components/BallSpotlight';
import { BingoBoard } from './components/BingoBoard';
import { SettingsPanel, type SettingsSection } from './components/SettingsPanel';
import { CardCheckerModal } from './components/CardCheckerModal';
import { CardReleaseModal } from './components/CardReleaseModal';
import { cardsAfterNewRound, loadCards, saveCards, type DigitalCard } from './engine/Cards';
import { claimCard, loadCardRules, saveCardRules, type CardRules, type ClaimOutcome } from './engine/WinPatterns';
import { useBingoClaims } from './hooks/useBingoClaims';
import { VoiceRecorderModal } from './components/VoiceRecorderModal';

const THEME_STORAGE_KEY = 'bingold_theme_v1';
const UI_PREFS_KEY = 'bingold_ui_prefs_v1';

interface UiPrefs {
  showBoard: boolean;
  repeatPauseSeconds: number;
  repeatOrder: RepeatAllOrder;
  fastSpin: boolean;
  autoIntervalSeconds: number;
}

function loadUiPrefs(): UiPrefs {
  try {
    const raw = window.localStorage.getItem(UI_PREFS_KEY);
    if (!raw) {
      return {
        showBoard: true,
        repeatPauseSeconds: 4,
        repeatOrder: 'ascending',
        fastSpin: false,
        autoIntervalSeconds: 7,
      };
    }
    const parsed = JSON.parse(raw) as Partial<UiPrefs>;
    return {
      showBoard: parsed.showBoard ?? true,
      repeatPauseSeconds: Math.max(1, Math.min(15, Number(parsed.repeatPauseSeconds ?? 4))),
      repeatOrder: parsed.repeatOrder === 'draw-order' ? 'draw-order' : 'ascending',
      fastSpin: Boolean(parsed.fastSpin),
      autoIntervalSeconds: Math.max(3, Math.min(20, Number(parsed.autoIntervalSeconds ?? 7))),
    };
  } catch {
    return {
      showBoard: true,
      repeatPauseSeconds: 4,
      repeatOrder: 'ascending',
      fastSpin: false,
      autoIntervalSeconds: 7,
    };
  }
}

function loadTheme(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'colorful' || stored === 'classic' || stored === 'high-contrast') {
      return stored;
    }
  } catch {
    // Ignora
  }
  return 'colorful';
}

export function App() {
  // Instâncias dos serviços do motor principal
  const engineRef = useRef<BingoEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = BingoEngine.loadFromStorage();
  }
  const speechRef = useRef<SpeechService | null>(null);
  if (!speechRef.current) {
    speechRef.current = new SpeechService();
  }
  const sfxRef = useRef<SoundEffectsService | null>(null);
  if (!sfxRef.current) {
    sfxRef.current = new SoundEffectsService();
  }

  const [bingoState, setBingoState] = useState<BingoState>(() => engineRef.current!.getState());
  const [speechSettings, setSpeechSettings] = useState<SpeechSettings>(() => loadSpeechSettings());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => speechRef.current!.getVoices());
  const [storedNeuralVoices, setStoredNeuralVoices] = useState<NeuralVoiceId[]>([]);
  const [neuralProgress, setNeuralProgress] = useState<NeuralDownloadProgress | null>(null);
  const [recordedVoiceKeys, setRecordedVoiceKeys] = useState<string[]>([]);
  const [fishConfig, setFishConfig] = useState<FishAudioConfig>(() => loadFishAudioConfig());
  const [characterStatus, setCharacterStatus] = useState<CharacterPlaybackStatus | null>(null);
  const [uiPrefs, setUiPrefs] = useState<UiPrefs>(() => loadUiPrefs());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());

  const [isSpinning, setIsSpinning] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const [openSection, setOpenSection] = useState<SettingsSection | null>(null);
  const [fishRequest, setFishRequest] = useState(0);
  const [isCheckerOpen, setIsCheckerOpen] = useState(false);
  const [isRecorderOpen, setIsRecorderOpen] = useState(false);
  const [isCardsOpen, setIsCardsOpen] = useState(false);
  const [digitalCards, setDigitalCards] = useState<DigitalCard[]>(() => loadCards());
  useEffect(() => saveCards(digitalCards), [digitalCards]);
  const cardsRef = useRef(digitalCards);
  cardsRef.current = digitalCards;
  const [cardRules, setCardRules] = useState<CardRules>(() => loadCardRules());
  const cardRulesRef = useRef(cardRules);
  cardRulesRef.current = cardRules;
  useEffect(() => saveCardRules(cardRules), [cardRules]);
  /** Quem avisou bingo pelo celular: enquanto houver alguém, o sorteio fica travado. */
  const [winners, setWinners] = useState<string[]>([]);
  const lockedRef = useRef(false);
  lockedRef.current = winners.length > 0;
  const releaseLock = useCallback(() => {
    lockedRef.current = false;
    setWinners([]);
  }, []);
  /** Depois de começar uma rodada, descarta as cartelas e os prêmios que não valem mais. */
  const pruneCards = useCallback(
    (previousRound: number) => {
      const round = engineRef.current!.getState().roundNumber;
      releaseLock();
      if (round === previousRound) return;
      setDigitalCards((all) => cardsAfterNewRound(all, round));
      setCardRules((rules) => ({
        ...rules,
        prizes: rules.prizes[round - 1] ? { [round - 1]: rules.prizes[round - 1] } : {},
      }));
    },
    [releaseLock]
  );
  /** Confere um código (do celular ou digitado) e registra o prêmio. */
  const claimCode = useCallback((code: string): ClaimOutcome => {
    const state = engineRef.current!.getState();
    const rules = cardRulesRef.current;
    const outcome = claimCard(code, {
      cards: cardsRef.current,
      round: state.roundNumber,
      min: state.config.minNumber,
      max: state.config.maxNumber,
      drawn: state.drawnBalls.map((b) => b.number),
      choices: rules.choices,
      prizes: rules.prizes[state.roundNumber] ?? {},
    });
    if (outcome.kind === 'won') {
      cardRulesRef.current = { ...rules, prizes: { ...rules.prizes, [state.roundNumber]: outcome.prizes } };
      setCardRules(cardRulesRef.current);
    }
    return outcome;
  }, []);
  const [characterModalFocus, setCharacterModalFocus] = useState<CharacterVoiceId>('mickey');
  const [confirmNewRound, setConfirmNewRound] = useState(false);
  const confirmArmedAtRef = useRef(0);
  const [pendingQuickPreset, setPendingQuickPreset] = useState<BingoConfig | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isAutoDraw, setIsAutoDraw] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const randomVoicesRef = useRef(new RandomVoices());

  const speechSettingsRef = useRef(speechSettings);
  speechSettingsRef.current = speechSettings;

  const spinTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Última cartela incompleta que já ouviu a reclamação (não repete a cada clique). */
  const complainedCardRef = useRef('');

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  // Controlador de "Repetir Todos com Pausa"
  const repeatControllerRef = useRef<RepeatAllController | null>(null);
  if (!repeatControllerRef.current) {
    repeatControllerRef.current = new RepeatAllController(
      {
        speakBall: (ball) =>
          speechRef.current!.speakBall(ball, randomVoicesRef.current.forRepeat(ball, speechSettingsRef.current)),
        cancelSpeech: () => speechRef.current!.cancel(),
        onBeforeBall: () => {
          sfxRef.current!.playRepeatCue();
          setPulseKey((k) => k + 1);
        },
        onFinished: () => {
          if (speechSettingsRef.current.enabled) {
            void speechRef.current!.speakText('Fim da repetição de todos os números.', speechSettingsRef.current);
          }
          showToast('Repetição de todos os números concluída!');
        },
      },
      uiPrefs.repeatPauseSeconds,
      uiPrefs.repeatOrder
    );
  }

  const [repeatSnapshot, setRepeatSnapshot] = useState<RepeatAllSnapshot>(() =>
    repeatControllerRef.current!.getSnapshot()
  );

  // Assinaturas dos motores
  useEffect(() => {
    const engine = engineRef.current!;
    const speech = speechRef.current!;
    const repeat = repeatControllerRef.current!;

    const unsubEngine = engine.subscribe(setBingoState);
    const unsubVoices = speech.onVoicesChange(setVoices);
    const unsubRepeat = repeat.subscribe(setRepeatSnapshot);
    const unsubNeural = speech.onNeuralProgress((progress) => {
      setNeuralProgress(progress);
      if (progress.status === 'ready') {
        setStoredNeuralVoices((prev) =>
          prev.includes(progress.voiceId) ? prev : [...prev, progress.voiceId]
        );
      }
    });
    const unsubRecorded = speech.customVoice.subscribe(setRecordedVoiceKeys);
    const unsubCharStatus = speech.fishAudio.onStatus((status) => {
      setCharacterStatus(status);
      if (status.state === 'error' && status.message) {
        showToast(status.message);
      }
    });

    speech.refreshVoices();
    void speech.getStoredNeuralVoices().then(setStoredNeuralVoices);
    void speech.customVoice.loadAll().then(setRecordedVoiceKeys);

    return () => {
      unsubEngine();
      unsubVoices();
      unsubRepeat();
      unsubNeural();
      unsubRecorded();
      unsubCharStatus();
      repeat.stop();
      // Usa cancel() em vez de dispose() para sobreviver com segurança ao StrictMode do React
      speech.cancel();
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, [showToast]);

  // A página "escolher vozes" grava a escolha; a tela do bingo recarrega sozinha
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'bingold_fish_audio_cfg_v1') setFishConfig(loadFishAudioConfig());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    speechRef.current!.setFishConfig(fishConfig);
    saveFishAudioConfig(fishConfig);
  }, [fishConfig]);

  // Sincroniza efeitos sonoros e persistência das preferências
  useEffect(() => {
    sfxRef.current!.setEnabled(speechSettings.soundEffectsEnabled);
    saveSpeechSettings(speechSettings);
  }, [speechSettings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify(uiPrefs));
    } catch {
      // Ignora
    }
  }, [uiPrefs]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignora
    }
  }, [theme]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const lastBall = useMemo<BingoBall | null>(() => {
    const list = bingoState.drawnBalls;
    return list.length > 0 ? list[list.length - 1] : null;
  }, [bingoState.drawnBalls]);

  const isRepeatingAll = repeatSnapshot.status !== 'idle';
  const isFinished = bingoState.remainingPool.length === 0;

  const stopRepeatAll = useCallback(() => {
    repeatControllerRef.current!.stop();
  }, []);

  // AÇÃO PRINCIPAL: SORTEAR BOLINHA
  const handleDrawBall = useCallback(() => {
    const engine = engineRef.current!;
    if (lockedRef.current || isSpinning || engine.isFinished()) return;

    if (repeatControllerRef.current!.getSnapshot().status !== 'idle') {
      stopRepeatAll();
    }
    setConfirmNewRound(false);
    setPendingQuickPreset(null);

    const spinMs = uiPrefs.fastSpin ? 520 : 1280;
    setIsSpinning(true);
    // Desbloqueia Web Audio no gesto do clique para garantir áudio após o giro e após fetch
    speechRef.current!.fishAudio.unlockAudio();
    sfxRef.current!.playGlobeSpin(spinMs);

    spinTimeoutRef.current = setTimeout(() => {
      const drawn = engine.drawNext();
      setIsSpinning(false);
      if (drawn) {
        setPulseKey((k) => k + 1);
        sfxRef.current!.playBallReveal();
        void speechRef.current!.speakDrawnBall(
          drawn,
          randomVoicesRef.current.forDraw(drawn, speechSettingsRef.current)
        );
      }
      if (engine.isFinished()) {
        setIsAutoDraw(false);
        showToast('Todas as bolinhas da rodada já foram sorteadas!');
      }
    }, spinMs);
  }, [isSpinning, stopRepeatAll, uiPrefs.fastSpin, showToast]);

  // AÇÃO: REPETIR ÚLTIMO NÚMERO
  const handleRepeatLast = useCallback(() => {
    if (!lastBall) return;
    if (isRepeatingAll) {
      stopRepeatAll();
    }
    setPulseKey((k) => k + 1);
    sfxRef.current!.playRepeatCue();
    void speechRef.current!.speakBall(lastBall, randomVoicesRef.current.forRepeat(lastBall, speechSettingsRef.current));
  }, [lastBall, isRepeatingAll, stopRepeatAll]);

  // AÇÃO: REPETIR UM NÚMERO ESPECÍFICO CLICADO NA CARTELA
  const handleSpeakSpecificBall = useCallback(
    (ball: BingoBall) => {
      if (isRepeatingAll) {
        stopRepeatAll();
      }
      sfxRef.current!.playRepeatCue();
      void speechRef.current!.speakBall(ball, randomVoicesRef.current.forRepeat(ball, speechSettingsRef.current));
      showToast(`Repetindo número ${ball.number}`);
    },
    [isRepeatingAll, stopRepeatAll, showToast]
  );

  // AÇÃO: REPETIR TODOS COM PAUSA (PARA IDOSOS ANOTAREM)
  const handleToggleRepeatAll = useCallback(() => {
    if (bingoState.drawnBalls.length === 0) return;

    if (isRepeatingAll) {
      stopRepeatAll();
      showToast('Repetição pausada interrompida.');
      return;
    }

    setIsAutoDraw(false);
    repeatControllerRef.current!.setPauseSeconds(uiPrefs.repeatPauseSeconds);
    repeatControllerRef.current!.setOrder(uiPrefs.repeatOrder);
    repeatControllerRef.current!.start(bingoState.drawnBalls, uiPrefs.repeatOrder);
  }, [
    bingoState.drawnBalls,
    isRepeatingAll,
    stopRepeatAll,
    uiPrefs.repeatPauseSeconds,
    uiPrefs.repeatOrder,
    showToast,
  ]);

  const handleRepeatPauseToggle = useCallback(() => {
    const controller = repeatControllerRef.current!;
    const currentStatus = controller.getSnapshot().status;
    if (currentStatus === 'paused') {
      controller.resume();
    } else if (currentStatus === 'speaking' || currentStatus === 'pausing') {
      controller.pause();
    }
  }, []);

  const handleChangeRepeatPause = useCallback((seconds: number) => {
    const clamped = Math.max(1, Math.min(15, seconds));
    setUiPrefs((prev) => ({ ...prev, repeatPauseSeconds: clamped }));
    repeatControllerRef.current!.setPauseSeconds(clamped);
  }, []);

  const handleChangeRepeatOrder = useCallback((order: RepeatAllOrder) => {
    setUiPrefs((prev) => ({ ...prev, repeatOrder: order }));
    repeatControllerRef.current!.setOrder(order);
  }, []);

  // Deixa prontos os áudios das próximas bolas, para a voz sair sem atraso
  useEffect(() => {
    if (!speechSettings.enabled || !fishConfig.apiKey.trim()) return;
    if (!speechSettings.randomVoices && speechSettings.voiceSource !== 'character') return;
    let stale = false;
    const engine = engineRef.current!;
    const speech = speechRef.current!;
    const voices = randomVoicesRef.current;
    const upcoming = engine.peekNext(3);
    const upcomingSettings = voices.preview(upcoming, speechSettings);
    const last = engine.getLastDrawn();

    void (async () => {
      // Espera um instante: arrastar a barra de velocidade não dispara vários pedidos
      await new Promise((resolve) => setTimeout(resolve, 300));
      for (let i = 0; i < upcoming.length && !stale; i++) {
        await speech.prepareBall(upcoming[i], upcomingSettings[i], 'sorteio');
      }
      if (last && !stale) {
        await speech.prepareBall(last, voices.forRepeat(last, speechSettings), 'repetir');
      }
    })();
    return () => {
      stale = true;
    };
  }, [bingoState.drawnBalls, bingoState.roundNumber, speechSettings, fishConfig]);

  useFitScreen(isFullscreen, `${uiPrefs.showBoard}:${bingoState.config.maxNumber - bingoState.config.minNumber}`);

  // "BINGO!" tocado no celular: se os números saíram mesmo, trava o sorteio
  useBingoClaims((code) => {
    const outcome = claimCode(code);
    if (outcome.kind !== 'won') return outcome;
    const owner = outcome.card!.name;
    lockedRef.current = true;
    setIsAutoDraw(false);
    stopRepeatAll();
    setWinners((all) => [...all, `${owner || 'Sem nome'} · ${code} · ${outcome.names.join(' e ')}`]);
    sfxRef.current!.playBingoFanfare();
    if (speechSettings.enabled) {
      const silvio =
        speechSettings.voiceSource === 'character' &&
        speechSettings.characterVoiceId === 'silvio' &&
        speechSettings.silvioBordoes;
      void speechRef.current!.speakText(
        silvio
          ? silvioWinner(owner || 'Meu auditório')
          : `Bingo! ${owner || 'Temos um ganhador'}. Parabéns!`,
        speechSettings
      );
    }
    return outcome;
  });

  // Sorteio automático opcional
  useEffect(() => {
    if (!isAutoDraw || isFinished || isRepeatingAll || isSpinning) return;
    // O intervalo só começa a contar depois que a fala termina, para não cortar a voz.
    const startedAt = Date.now();
    let quietSince = startedAt;
    const timer = setInterval(() => {
      const now = Date.now();
      // Limite de 30s: um áudio travado não pode parar o sorteio.
      if (speechRef.current!.isBusy() && now - startedAt < 30000) {
        quietSince = now;
        return;
      }
      if (now - quietSince >= uiPrefs.autoIntervalSeconds * 1000) {
        quietSince = now;
        handleDrawBall();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [isAutoDraw, isFinished, isRepeatingAll, isSpinning, uiPrefs.autoIntervalSeconds, handleDrawBall]);

  // Atalhos de teclado práticos para o operador
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isCheckerOpen || isRecorderOpen || isCardsOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleDrawBall();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRepeatLast();
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        handleToggleRepeatAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isCheckerOpen,
    isRecorderOpen,
    isCardsOpen,
    handleDrawBall,
    handleRepeatLast,
    handleToggleRepeatAll,
  ]);

  const handleApplyConfig = useCallback(
    (nextConfig: BingoConfig, requiresReset: boolean) => {
      stopRepeatAll();
      setIsAutoDraw(false);
      if (requiresReset) {
        const previousRound = engineRef.current!.getState().roundNumber;
        engineRef.current!.reconfigure(nextConfig);
        pruneCards(previousRound);
        showToast(
          `Cartela alterada para ${nextConfig.minNumber} a ${nextConfig.maxNumber} (${nextConfig.cardNumbersCount} números).`
        );
      } else {
        engineRef.current!.updateMetaConfig({
          cardNumbersCount: nextConfig.cardNumbersCount,
          useBingoLetters: nextConfig.useBingoLetters,
        });
        showToast('Configuração da cartela atualizada!');
      }
    },
    [stopRepeatAll, showToast, pruneCards]
  );

  const handleQuickPresetClick = (presetConfig: BingoConfig) => {
    const cur = bingoState.config;
    if (cur.minNumber === presetConfig.minNumber && cur.maxNumber === presetConfig.maxNumber) {
      return;
    }
    if (bingoState.drawnBalls.length > 0) {
      setPendingQuickPreset(presetConfig);
      return;
    }
    handleApplyConfig(presetConfig, true);
  };

  const handleResetRound = () => {
    if (bingoState.drawnBalls.length === 0) return;
    if (!confirmNewRound) {
      confirmArmedAtRef.current = Date.now();
      setConfirmNewRound(true);
      return;
    }
    // Duplo clique não confirma: o segundo toque precisa ser separado
    if (Date.now() - confirmArmedAtRef.current < 800) return;
    stopRepeatAll();
    setIsAutoDraw(false);
    const previousRound = engineRef.current!.getState().roundNumber;
    engineRef.current!.resetRound();
    pruneCards(previousRound);
    setConfirmNewRound(false);
    showToast('Nova rodada pronta! Globo embaralhado.');
    void speechRef.current!.playMoment('nova-rodada', speechSettingsRef.current);
  };

  const handleRestorePrevious = () => {
    if (isSpinning) return;
    stopRepeatAll();
    setIsAutoDraw(false);
    setConfirmNewRound(false);
    if (engineRef.current!.restorePreviousRound()) {
      releaseLock();
      showToast('Jogo anterior de volta!');
    }
  };

  const handleUndoLast = () => {
    if (isSpinning || bingoState.drawnBalls.length === 0) return;
    stopRepeatAll();
    const removed = engineRef.current!.undoLast();
    if (removed) {
      showToast(`Bola ${removed.number} devolvida ao globo.`);
    }
  };

  const handleCycleTheme = () => {
    setTheme((prev) => {
      if (prev === 'colorful') return 'classic';
      if (prev === 'classic') return 'high-contrast';
      return 'colorful';
    });
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Navegador bloqueou fullscreen
    }
  };

  // Trocar de voz traz de volta a velocidade guardada para ela
  const updateSpeechSettings = useCallback((next: SpeechSettings) => {
    setSpeechSettings((prev) => {
      const applied = applyVoiceRate(prev, next);
      return voiceKey(prev) === voiceKey(applied) ? applied : { ...applied, randomVoices: false };
    });
  }, []);

  const handleTestVoice = useCallback(
    (override?: SpeechSettings) => {
      const effectiveSettings = override
        ? applyVoiceRate(speechSettings, override)
        : { ...speechSettings, enabled: true };
      // Chamada aleatória, igual à do sorteio; não mexe no jogo
      void speechRef.current!.speakDrawnBall(
        randomTestBall(bingoState.config),
        effectiveSettings
      );
    },
    [bingoState.config, speechSettings]
  );

  const handlePreloadNeuralVoice = useCallback(
    (voiceId: NeuralVoiceId) => {
      void speechRef.current!.preloadNeuralVoice(voiceId).then((ok) => {
        if (ok) {
          showToast('Voz neural baixada e salva para uso offline!');
        }
      });
    },
    [showToast]
  );

  const recordedCoverage = useMemo(
    () =>
      calculateRecordedCoverage(
        new Set(recordedVoiceKeys),
        bingoState.config.minNumber,
        bingoState.config.maxNumber
      ),
    [recordedVoiceKeys, bingoState.config.minNumber, bingoState.config.maxNumber]
  );

  const handleActivateMyVoice = useCallback(() => {
    setSpeechSettings((prev) =>
      applyVoiceRate(prev, { ...prev, enabled: true, voiceSource: 'recorded' })
    );
    showToast('Sua voz gravada está ativa para cantar as bolas!');
  }, [showToast]);

  const handleOpenCharacterModal = useCallback(
    (charId?: CharacterVoiceId) => {
      if (charId) setCharacterModalFocus(charId);
      setOpenSection('voz');
      setFishRequest((n) => n + 1);
    },
    []
  );

  const hasFishApiKey = fishConfig.apiKey.trim().length > 0;

  const highlightedNumber = isRepeatingAll
    ? repeatSnapshot.currentBall?.number ?? null
    : lastBall?.number ?? null;

  const themeLabel =
    theme === 'colorful' ? 'Colorido' : theme === 'classic' ? 'Clássico' : 'Alto Contraste';

  return (
    <div className="app-shell">
      {/* Barra Superior do Operador */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-emblem" aria-hidden="true">
            B
          </div>
          <div>
            <h1 className="brand-title">
              Bingold <span className="round-chip">Rodada #{bingoState.roundNumber}</span>
            </h1>
            <p className="brand-tagline">
              Faixa {bingoState.config.minNumber} a {bingoState.config.maxNumber} · Cartela de{' '}
              {bingoState.config.cardNumbersCount} números
            </p>
          </div>
        </div>

        {/* Troca rápida de cartela (0-75 / 1-75 / 0-100 / 1-100) */}
        <div className="quick-range-bar" role="group" aria-label="Faixa rápida de bolinhas">
          {BINGO_PRESETS.slice(0, 4).map((preset) => {
            const active =
              bingoState.config.minNumber === preset.config.minNumber &&
              bingoState.config.maxNumber === preset.config.maxNumber;
            return (
              <button
                key={preset.id}
                type="button"
                className={`quick-range-btn ${active ? 'is-active' : ''}`}
                onClick={() => handleQuickPresetClick(preset.config)}
                title={preset.description}
              >
                {preset.shortLabel}
              </button>
            );
          })}
        </div>

        <nav className="topbar-actions" aria-label="Ferramentas do operador">
          <button
            type="button"
            className="toolbar-btn toolbar-btn-highlight"
            onClick={() => {
              if (openSection) {
                setOpenSection(null);
                return;
              }
              setOpenSection('voz');
              document.getElementById('painel-config')?.scrollIntoView({ behavior: 'smooth' });
            }}
            aria-expanded={openSection !== null}
            title="Configurar faixa da cartela, quantidade de números, voz e pausa"
          >
            <Sliders size={18} />
            <span>Configurar</span>
          </button>

          <button
            type="button"
            className={`toolbar-btn ${uiPrefs.showBoard ? 'is-on' : ''}`}
            onClick={() => setUiPrefs((prev) => ({ ...prev, showBoard: !prev.showBoard }))}
            title="Mostrar ou ocultar a cartelinha de números sorteados na tela"
          >
            {uiPrefs.showBoard ? <Eye size={18} /> : <EyeOff size={18} />}
            <span>{uiPrefs.showBoard ? 'Ocultar Cartela' : 'Mostrar Cartela'}</span>
          </button>

          <button
            type="button"
            className="toolbar-btn"
            onClick={() => setIsCheckerOpen(true)}
            title="Conferir se a cartela de um jogador deu Bingo"
          >
            <Trophy size={18} />
            <span>Conferir</span>
          </button>

          <button
            type="button"
            className="toolbar-btn"
            onClick={() => setIsCardsOpen(true)}
            title="Liberar cartelas para os celulares"
          >
            <Smartphone size={18} />
            <span>Cartelas</span>
          </button>

          <button
            type="button"
            className={`toolbar-btn ${speechSettings.enabled ? 'is-on' : ''}`}
            onClick={() =>
              setSpeechSettings((prev) => ({ ...prev, enabled: !prev.enabled }))
            }
            title={speechSettings.enabled ? 'Desativar voz' : 'Ativar voz'}
          >
            {speechSettings.enabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            <span>{speechSettings.enabled ? 'Voz Ligada' : 'Voz Muda'}</span>
          </button>

          <button
            type="button"
            className="toolbar-btn"
            onClick={handleCycleTheme}
            title="Alternar tema visual (Colorido, Clássico ou Alto Contraste)"
          >
            <Palette size={18} />
            <span>{themeLabel}</span>
          </button>

          <button
            type="button"
            className="toolbar-btn icon-only"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia para TV/Projetor'}
            aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          >
            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>

          {engineRef.current.hasPreviousRound() && (
            <button
              type="button"
              className="toolbar-btn btn-restore-round"
              disabled={isSpinning}
              onClick={handleRestorePrevious}
              title="Voltar ao jogo que foi zerado"
            >
              <Undo2 size={18} />
              <span>Jogo Anterior</span>
            </button>
          )}

          {/* Fica no topo, longe dos botões de sorteio, para não zerar sem querer */}
          <button
            type="button"
            className={`toolbar-btn btn-new-round ${confirmNewRound ? 'is-danger-confirm' : ''}`}
            disabled={bingoState.drawnBalls.length === 0 || isSpinning}
            onClick={handleResetRound}
            onMouseLeave={() => setConfirmNewRound(false)}
          >
            <RotateCcw size={18} />
            <span>{confirmNewRound ? 'Confirmar Zerar?' : 'Nova Rodada'}</span>
          </button>
        </nav>
      </header>

      {/* Confirmação rápida quando troca de 0-75 para 0-100 no meio de uma rodada */}
      {pendingQuickPreset && (
        <div className="inline-confirm-bar" role="alert">
          <span>
            Mudar a cartela para{' '}
            <strong>
              {pendingQuickPreset.minNumber} a {pendingQuickPreset.maxNumber}
            </strong>{' '}
            vai reiniciar a rodada atual ({bingoState.drawnBalls.length} bolas já saíram). Deseja continuar?
          </span>
          <div className="inline-confirm-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                handleApplyConfig(pendingQuickPreset, true);
                setPendingQuickPreset(null);
              }}
            >
              Sim, mudar cartela
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setPendingQuickPreset(null)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Aviso discreto */}
      {toastMessage && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}

      {/* Área Principal: Globo + Controles à Esquerda, Cartelinha à Direita */}
      <main className={`main-layout ${uiPrefs.showBoard ? 'with-board' : 'solo-globe'}`}>
        <section className="caller-column" aria-label="Globo e controles de sorteio">
          {/* Palco: Globo animado + Bola em destaque */}
          <div className="stage-card">
            <BingoGlobe
              remainingPool={bingoState.remainingPool}
              config={bingoState.config}
              isSpinning={isSpinning}
              revealedBall={lastBall}
              theme={theme}
              onSpinClick={handleDrawBall}
              disabled={isSpinning || isFinished}
            />

            <BallSpotlight
              ball={lastBall}
              isSpinning={isSpinning}
              pulseKey={pulseKey}
              showNickname={speechSettings.useNicknames}
              repeatSnapshot={repeatSnapshot}
              onRepeatPauseToggle={handleRepeatPauseToggle}
              onRepeatStop={stopRepeatAll}
              onRepeatPrev={() => repeatControllerRef.current!.stepPrevious()}
              onRepeatNext={() => repeatControllerRef.current!.stepNext()}
              onAdjustPauseSeconds={(delta) =>
                handleChangeRepeatPause(uiPrefs.repeatPauseSeconds + delta)
              }
              onClickBall={handleRepeatLast}
            />
          </div>

          {/* Painel de Botões do Operador */}
          <div className="controls-card">
            {/* BOTÃO HERO: SORTEAR */}
            <button
              type="button"
              className={`btn-hero-draw ${isSpinning ? 'is-busy' : ''}`}
              onClick={handleDrawBall}
              disabled={isSpinning || isFinished}
            >
              <Dices size={28} />
              <span>
                {isFinished
                  ? 'TODAS AS BOLAS SORTEADAS'
                  : isSpinning
                    ? 'GIRANDO O GLOBO...'
                    : 'SORTEAR BOLA'}
              </span>
              {!isFinished && !isSpinning && <kbd className="kbd-hint">Espaço</kbd>}
            </button>

            {/* BOTÕES ESSENCIAIS: REPETIR ÚLTIMO + REPETIR TODOS COM PAUSA */}
            <div className="secondary-actions-grid">
              <button
                type="button"
                className="btn-action btn-repeat-one"
                onClick={handleRepeatLast}
                disabled={!lastBall || isSpinning}
              >
                <Volume2 size={22} />
                <div>
                  <strong>Repetir Último</strong>
                  <small>
                    {lastBall
                      ? `Falar número ${lastBall.number} de novo (R)`
                      : 'Nenhuma bola ainda'}
                  </small>
                </div>
              </button>

              <button
                type="button"
                className={`btn-action btn-repeat-all ${isRepeatingAll ? 'is-active' : ''}`}
                onClick={handleToggleRepeatAll}
                disabled={bingoState.drawnBalls.length === 0 || isSpinning}
              >
                <Repeat size={22} />
                <div>
                  <strong>
                    {isRepeatingAll ? 'Parar Repetição' : 'Repetir Todos'}
                  </strong>
                  <small>
                    {isRepeatingAll
                      ? `Lendo ${repeatSnapshot.currentIndex + 1}/${repeatSnapshot.queue.length}`
                      : `Com pausa de ${uiPrefs.repeatPauseSeconds}s entre eles (T)`}
                  </small>
                </div>
              </button>
            </div>

            {/* Linha de Utilitários: Sorteio Automático, Desfazer e Nova Rodada */}
            <div className="utility-row">
              <button
                type="button"
                className={`btn-util ${isAutoDraw ? 'is-auto-on' : ''}`}
                disabled={isFinished || isRepeatingAll}
                onClick={() => setIsAutoDraw((v) => !v)}
                title="Sortear automaticamente a cada poucos segundos"
              >
                {isAutoDraw ? <Pause size={16} /> : <Play size={16} />}
                <span>
                  {isAutoDraw
                    ? `Pausar Auto (${uiPrefs.autoIntervalSeconds}s)`
                    : 'Auto-sorteio'}
                </span>
              </button>

              <button
                type="button"
                className="btn-util"
                disabled={bingoState.drawnBalls.length === 0 || isSpinning}
                onClick={handleUndoLast}
                title="Devolver a última bolinha sorteada para o globo"
              >
                <Undo2 size={16} />
                <span>Desfazer</span>
              </button>

              <button
                type="button"
                className={`btn-util ${speechSettings.randomVoices ? 'is-auto-on' : ''}`}
                disabled={!hasFishApiKey}
                aria-pressed={speechSettings.randomVoices}
                onClick={() => {
                  showToast(
                    speechSettings.randomVoices
                      ? 'Vozes aleatórias desligadas.'
                      : 'Vozes aleatórias: cada bola com um personagem!'
                  );
                  setSpeechSettings((prev) => ({ ...prev, randomVoices: !prev.randomVoices }));
                }}
                title="Cada bola é cantada por um personagem sorteado"
              >
                <Shuffle size={16} />
                <span>{speechSettings.randomVoices ? 'Aleatórias: Sim' : 'Vozes Aleatórias'}</span>
              </button>
            </div>
          </div>
        </section>

        <div className="side-column">
          {/* Cartelinha Visual de Números Sorteados */}
          {uiPrefs.showBoard && (
            <BingoBoard
              config={bingoState.config}
              drawnBalls={bingoState.drawnBalls}
              highlightedNumber={highlightedNumber}
              onSelectDrawnBall={handleSpeakSpecificBall}
            />
          )}

        <SettingsPanel
          openSection={openSection}
          onOpenSection={setOpenSection}
          fishRequest={fishRequest}
          fishCharacterId={characterModalFocus}
          fishConfig={fishConfig}
          fishAudio={speechRef.current!.fishAudio}
          characterStatus={characterStatus}
          onSaveFishConfig={(cfg) => {
            speechRef.current!.setFishConfig(cfg);
            setFishConfig(cfg);
          }}
          onTestRealCharacter={(charId, cfg) => {
              speechRef.current!.setFishConfig(cfg);
              handleTestVoice({
                ...speechSettings,
                enabled: true,
                voiceSource: 'character',
                characterVoiceId: charId,
              });
            }}
          config={bingoState.config}
          hasDrawnBalls={bingoState.drawnBalls.length > 0}
          onApplyConfig={handleApplyConfig}
          speechSettings={speechSettings}
          onUpdateSpeechSettings={updateSpeechSettings}
            onChangeRate={(voice, rate) => setSpeechSettings((prev) => setRateFor(prev, voice, rate))}
          voices={voices}
          storedNeuralVoices={storedNeuralVoices}
          neuralProgress={neuralProgress}
          recordedCoverage={recordedCoverage}
          hasFishApiKey={hasFishApiKey}
          onOpenRecorder={() => setIsRecorderOpen(true)}
          onOpenCharacterModal={handleOpenCharacterModal}
          onRefreshVoices={() => setVoices(speechRef.current!.refreshVoices())}
          onPreloadNeuralVoice={handlePreloadNeuralVoice}
          onTestVoice={handleTestVoice}
          repeatPauseSeconds={uiPrefs.repeatPauseSeconds}
          repeatOrder={uiPrefs.repeatOrder}
          onChangeRepeatPause={handleChangeRepeatPause}
          onChangeRepeatOrder={handleChangeRepeatOrder}
          fastSpin={uiPrefs.fastSpin}
          onChangeFastSpin={(fast) => setUiPrefs((prev) => ({ ...prev, fastSpin: fast }))}
        />
        </div>
      </main>

      {/* Modais */}
      <VoiceRecorderModal
        isOpen={isRecorderOpen}
        onClose={() => setIsRecorderOpen(false)}
        config={bingoState.config}
        speechStyle={speechSettings.style}
        speechRate={speechSettings.rate}
        speechVolume={speechSettings.volume}
        customVoice={speechRef.current!.customVoice}
        recordedKeys={recordedVoiceKeys}
        onActivateMyVoice={handleActivateMyVoice}
      />

      {winners.length > 0 && (
        <div className="modal-backdrop" role="alertdialog" aria-modal="true" aria-label="Bingo">
          <div className="modal-card winner-card">
            <h2>🏆 BINGO!</h2>
            {winners.map((winner) => (
              <p key={winner}>{winner}</p>
            ))}
            <p className="config-help">O sorteio está travado.</p>
            <button type="button" className="btn btn-primary" onClick={releaseLock}>
              Continuar sorteio
            </button>
          </div>
        </div>
      )}

      <CardReleaseModal
        isOpen={isCardsOpen}
        onClose={() => setIsCardsOpen(false)}
        config={bingoState.config}
        round={bingoState.roundNumber}
        cards={digitalCards}
        onAddCards={(created) => setDigitalCards((all) => [...all, ...created])}
        choices={cardRules.choices}
        onChangeChoices={(choices) => setCardRules((rules) => ({ ...rules, choices }))}
        started={bingoState.drawnBalls.length > 0}
      />

      <CardCheckerModal
        isOpen={isCheckerOpen}
        onClose={() => setIsCheckerOpen(false)}
        config={bingoState.config}
        drawnNumbers={bingoState.drawnBalls.map((b) => b.number)}
        onCheckCode={(code) => {
          const outcome = claimCode(code);
          if (outcome.kind === 'won') {
            sfxRef.current!.playBingoFanfare();
            if (speechSettings.enabled) void speechRef.current!.speakText('Bingo confirmado! Parabéns!', speechSettings);
          } else if (outcome.kind === 'not-yet') {
            const cardKey = `${bingoState.roundNumber}:${code}`;
            if (complainedCardRef.current !== cardKey) {
              complainedCardRef.current = cardKey;
              void speechRef.current!.playMoment('erro', speechSettings);
            }
          }
          return outcome;
        }}
        onCheckCard={(nums) => {
          const result = engineRef.current!.checkCard(nums);
          const cardKey = `${bingoState.roundNumber}:${[...nums].sort((a, b) => a - b).join(',')}`;
          if (!result.isComplete && complainedCardRef.current !== cardKey) {
            complainedCardRef.current = cardKey;
            void speechRef.current!.playMoment('erro', speechSettings);
          }
          return result;
        }}
        onBingoConfirmed={() => {
          sfxRef.current!.playBingoFanfare();
          if (speechSettings.enabled) {
            const speech = speechRef.current!;
            void speech.playMoment('acerto', speechSettings).then((completed) => {
              if (completed) {
                void speech.speakText('Bingo confirmado! Parabéns ao vencedor!', speechSettings);
              }
            });
          }
        }}
      />
    </div>
  );
}

export default App;
