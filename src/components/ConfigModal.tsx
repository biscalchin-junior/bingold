import React, { useEffect, useState } from 'react';
import {
  Volume2,
  X,
  Sliders,
  Mic,
  Clock,
  Check,
  Sparkles,
  RefreshCw,
  Download,
} from 'lucide-react';
import {
  BINGO_PRESETS,
  CARD_SIZE_QUICK_OPTIONS,
  CHARACTER_VOICE_MODELS,
  NEURAL_VOICES,
  VOICE_PROFILES,
  applyVoiceProfile,
  type CharacterVoiceId,
  type RecordedCoverage,
} from '../engine';
import type {
  BingoConfig,
  NeuralDownloadProgress,
  NeuralVoiceId,
  RepeatAllOrder,
  SpeechSettings,
  SpeechStyle,
} from '../engine/types';

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: BingoConfig;
  hasDrawnBalls: boolean;
  onApplyConfig: (nextConfig: BingoConfig, requiresReset: boolean) => void;
  speechSettings: SpeechSettings;
  onUpdateSpeechSettings: (next: SpeechSettings) => void;
  voices: SpeechSynthesisVoice[];
  storedNeuralVoices: NeuralVoiceId[];
  neuralProgress: NeuralDownloadProgress | null;
  recordedCoverage: RecordedCoverage;
  hasFishApiKey: boolean;
  onOpenRecorder: () => void;
  onOpenCharacterModal: (characterId?: CharacterVoiceId) => void;
  onRefreshVoices: () => void;
  onPreloadNeuralVoice: (voiceId: NeuralVoiceId) => void;
  onTestVoice: (override?: SpeechSettings) => void;
  repeatPauseSeconds: number;
  repeatOrder: RepeatAllOrder;
  onChangeRepeatPause: (seconds: number) => void;
  onChangeRepeatOrder: (order: RepeatAllOrder) => void;
  fastSpin: boolean;
  onChangeFastSpin: (fast: boolean) => void;
}

export const ConfigModal: React.FC<ConfigModalProps> = ({
  isOpen,
  onClose,
  config,
  hasDrawnBalls,
  onApplyConfig,
  speechSettings,
  onUpdateSpeechSettings,
  voices,
  storedNeuralVoices,
  neuralProgress,
  recordedCoverage,
  hasFishApiKey,
  onOpenRecorder,
  onOpenCharacterModal,
  onRefreshVoices,
  onPreloadNeuralVoice,
  onTestVoice,
  repeatPauseSeconds,
  repeatOrder,
  onChangeRepeatPause,
  onChangeRepeatOrder,
  fastSpin,
  onChangeFastSpin,
}) => {
  const [draft, setDraft] = useState<BingoConfig>(config);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDraft(config);
      setConfirmReset(false);
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const storedSet = new Set(storedNeuralVoices);
  const rangeChanged =
    draft.minNumber !== config.minNumber || draft.maxNumber !== config.maxNumber;
  const totalBalls = Math.max(2, draft.maxNumber - draft.minNumber + 1);

  const handleSelectPreset = (presetId: BingoConfig['presetId']) => {
    const preset = BINGO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setDraft({ ...preset.config });
    setConfirmReset(false);
  };

  const handleSelectCardSize = (
    count: number,
    suggestedRange: '0-75' | '1-75' | '1-90' | '0-100' | '1-100'
  ) => {
    const preset = BINGO_PRESETS.find((p) => p.id === suggestedRange);
    setDraft((prev) => ({
      ...(preset ? preset.config : prev),
      cardNumbersCount: count,
    }));
    setConfirmReset(false);
  };

  const handleToggleZero = (includeZero: boolean) => {
    const nextMin = includeZero ? 0 : 1;
    let nextPreset: BingoConfig['presetId'] = 'custom';
    if (nextMin === 0 && draft.maxNumber === 75) nextPreset = '0-75';
    else if (nextMin === 1 && draft.maxNumber === 75) nextPreset = '1-75';
    else if (nextMin === 0 && draft.maxNumber === 100) nextPreset = '0-100';
    else if (nextMin === 1 && draft.maxNumber === 100) nextPreset = '1-100';
    else if (nextMin === 1 && draft.maxNumber === 90) nextPreset = '1-90';

    setDraft((prev) => ({
      ...prev,
      presetId: nextPreset,
      minNumber: nextMin,
    }));
    setConfirmReset(false);
  };

  const handleSaveBoardConfig = () => {
    if (rangeChanged && hasDrawnBalls && !confirmReset) {
      setConfirmReset(true);
      return;
    }
    onApplyConfig(draft, rangeChanged);
    onClose();
  };

  const pitchLabel =
    speechSettings.pitch < 0.85
      ? 'Grave'
      : speechSettings.pitch > 1.15
        ? 'Agudo'
        : 'Normal';

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Configurações do Bingold">
      <div className="modal-card modal-card-wide">
        <div className="modal-header">
          <div className="modal-title-group">
            <Sliders size={22} />
            <h2>Configuração do Operador</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar configurações">
            <X size={22} />
          </button>
        </div>

        <div className="modal-body config-sections">
          {/* SEÇÃO 1: Cartela comprada e faixa das bolinhas */}
          <section className="config-section">
            <h3 className="config-section-title">1. Cartela Comprada e Faixa das Bolinhas</h3>
            <p className="config-help">
              Escolha o tipo de cartela que os participantes compraram ou informe a faixa exata de números (1 a 75, 0 a 75, 0 a 100 ou personalizado).
            </p>

            <div className="preset-grid">
              {BINGO_PRESETS.map((preset) => {
                const isSelected =
                  draft.minNumber === preset.config.minNumber &&
                  draft.maxNumber === preset.config.maxNumber;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`preset-card ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => handleSelectPreset(preset.id)}
                  >
                    <div className="preset-card-top">
                      <strong>{preset.name}</strong>
                      {isSelected && <Check size={16} />}
                    </div>
                    <span>{preset.description}</span>
                  </button>
                );
              })}
            </div>

            <div className="sub-panel">
              <label className="field-label">
                Quantos números tem a cartela comprada?
              </label>
              <div className="card-size-pills">
                {CARD_SIZE_QUICK_OPTIONS.map((opt) => (
                  <button
                    key={opt.count}
                    type="button"
                    className={`pill-btn ${draft.cardNumbersCount === opt.count ? 'is-active' : ''}`}
                    onClick={() => handleSelectCardSize(opt.count, opt.suggestedRange)}
                    title={opt.hint}
                  >
                    {opt.label}
                  </button>
                ))}
                <label className="inline-number-field">
                  <span>Outro:</span>
                  <input
                    type="number"
                    min={1}
                    max={totalBalls}
                    value={draft.cardNumbersCount}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        cardNumbersCount: Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                      }))
                    }
                  />
                </label>
              </div>
            </div>

            <div className="custom-range-grid">
              <label className="form-field">
                <span>Número inicial (mín.)</span>
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={draft.minNumber}
                  onChange={(e) => {
                    const val = Math.max(0, Math.min(99, Number(e.target.value) || 0));
                    setDraft((prev) => ({
                      ...prev,
                      presetId: 'custom',
                      minNumber: val,
                      maxNumber: Math.max(val + 1, prev.maxNumber),
                    }));
                    setConfirmReset(false);
                  }}
                />
              </label>

              <label className="form-field">
                <span>Número final (máx.)</span>
                <input
                  type="number"
                  min={draft.minNumber + 1}
                  max={100}
                  value={draft.maxNumber}
                  onChange={(e) => {
                    const val = Math.max(draft.minNumber + 1, Math.min(100, Number(e.target.value) || 75));
                    setDraft((prev) => ({
                      ...prev,
                      presetId: 'custom',
                      maxNumber: val,
                      useBingoLetters: false,
                    }));
                    setConfirmReset(false);
                  }}
                />
              </label>

              <div className="toggle-column">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={draft.minNumber === 0}
                    onChange={(e) => handleToggleZero(e.target.checked)}
                  />
                  <span>Incluir bolinha 0 (zero)</span>
                </label>

                <p className="config-note-inline">
                  A cartela do sorteador exibe apenas linhas e números e a voz canta somente os números (sem letras).
                </p>
              </div>
            </div>

            {confirmReset && (
              <div className="warning-banner">
                <strong>Atenção:</strong> mudar a faixa de bolinhas de{' '}
                {config.minNumber}–{config.maxNumber} para {draft.minNumber}–{draft.maxNumber} vai
                iniciar uma nova rodada limpa. Clique novamente em{' '}
                <strong>Confirmar e Aplicar Cartela</strong> para continuar.
              </div>
            )}
          </section>

          {/* SEÇÃO 2: Voz e Locução */}
          <section className="config-section">
            <h3 className="config-section-title">
              <Mic size={18} /> 2. Escolher Voz do Locutor e Efeitos Sonoros
            </h3>

            <div className="voice-controls-grid">
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={speechSettings.enabled}
                  onChange={(e) =>
                    onUpdateSpeechSettings({ ...speechSettings, enabled: e.target.checked })
                  }
                />
                <span>Ativar voz falando os números</span>
              </label>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={speechSettings.soundEffectsEnabled}
                  onChange={(e) =>
                    onUpdateSpeechSettings({
                      ...speechSettings,
                      soundEffectsEnabled: e.target.checked,
                    })
                  }
                />
                <span>Sons do globo girando e sino</span>
              </label>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={speechSettings.silvioBordoes}
                  onChange={(e) =>
                    onUpdateSpeechSettings({
                      ...speechSettings,
                      silvioBordoes: e.target.checked,
                    })
                  }
                />
                <span>Bordões do Silvio Santos no sorteio</span>
              </label>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={speechSettings.useNicknames}
                  onChange={(e) =>
                    onUpdateSpeechSettings({
                      ...speechSettings,
                      useNicknames: e.target.checked,
                    })
                  }
                />
                <span>Falar apelidos tradicionais (ex.: 22 dois patinhos)</span>
              </label>
            </div>

            {/* 2.0. Minha Voz Gravada */}
            <div className="voice-group-block">
              <div className="voice-group-title">
                <Mic size={15} />
                <strong>Minha Voz Gravada (Microfone)</strong>
                <span className="voice-group-badge">
                  {recordedCoverage.coveredCount}/{recordedCoverage.totalInRange} bolinhas ({recordedCoverage.percent}%)
                </span>
              </div>

              <div
                className={`voice-choice-card my-voice-highlight-card ${speechSettings.voiceSource === 'recorded' ? 'is-selected' : ''}`}
              >
                <div className="voice-choice-main">
                  <strong>Cantar o bingo com a sua própria voz</strong>
                  <span>
                    Grave 27 palavras rápidas (1 minuto) ou qualquer bolinha individual — salvo permanentemente no navegador.
                  </span>
                </div>
                <div className="voice-choice-actions">
                  {recordedCoverage.coveredCount > 0 && (
                    <button
                      type="button"
                      className="btn-mini"
                      onClick={() => {
                        const next: SpeechSettings = {
                          ...speechSettings,
                          enabled: true,
                          voiceSource: 'recorded',
                        };
                        onUpdateSpeechSettings(next);
                        onTestVoice(next);
                      }}
                    >
                      <Volume2 size={14} /> Usar e Ouvir
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-mini btn-mini-accent"
                    onClick={() => {
                      onClose();
                      onOpenRecorder();
                    }}
                  >
                    <Mic size={14} /> Abrir Gravador
                  </button>
                </div>
              </div>
            </div>

            {/* 2.0b. Vozes Reais de Personagens (Mickey, Pateta e Pato Donald em PT-BR) */}
            <div className="voice-group-block">
              <div className="voice-group-title">
                <Sparkles size={15} />
                <strong>Personagens Reais em PT-BR (Mickey, Pateta, Donald, Silvio e Dercy)</strong>
                <span className="voice-group-badge">
                  {hasFishApiKey ? '✓ Fish Audio conectada' : 'Ouvir amostras e conectar chave grátis'}
                </span>
              </div>
              <div className="voice-cards-grid">
                {CHARACTER_VOICE_MODELS.map((char) => {
                  const selected =
                    speechSettings.voiceSource === 'character' &&
                    speechSettings.characterVoiceId === char.id;
                  const nextForChar: SpeechSettings = {
                    ...speechSettings,
                    enabled: true,
                    voiceSource: 'character',
                    characterVoiceId: char.id,
                  };
                  return (
                    <div
                      key={char.id}
                      className={`voice-choice-card ${selected ? 'is-selected' : ''}`}
                    >
                      <button
                        type="button"
                        className="voice-choice-main"
                        onClick={() => {
                          if (!hasFishApiKey) {
                            onClose();
                            onOpenCharacterModal(char.id);
                          } else {
                            onUpdateSpeechSettings(nextForChar);
                          }
                        }}
                      >
                        <div className="preset-card-top">
                          <strong>
                            {char.emoji} {char.name}
                          </strong>
                          {selected && <Check size={16} />}
                        </div>
                        <span>{char.description}</span>
                      </button>
                      <div className="voice-choice-actions">
                        <button
                          type="button"
                          className="btn-mini btn-mini-accent"
                          onClick={() => {
                            if (!hasFishApiKey) {
                              onClose();
                              onOpenCharacterModal(char.id);
                            } else {
                              onUpdateSpeechSettings(nextForChar);
                              onTestVoice(nextForChar);
                            }
                          }}
                        >
                          <Volume2 size={14} /> {hasFishApiKey ? 'Ouvir' : 'Amostra / Ativar'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2A. Vozes Neurais IA (Piper WebAssembly) */}
            <div className="voice-group-block">
              <div className="voice-group-title">
                <Sparkles size={15} />
                <strong>Vozes Neurais IA Brasileiras (pt-BR)</strong>
                <span className="voice-group-badge">Baixa 1 vez e funciona offline</span>
              </div>

              <div className="voice-cards-grid">
                {NEURAL_VOICES.map((nv) => {
                  const selected =
                    speechSettings.voiceSource === 'neural' &&
                    speechSettings.neuralVoiceId === nv.id;
                  const isStored = storedSet.has(nv.id);
                  const isDownloadingThis =
                    neuralProgress?.voiceId === nv.id &&
                    (neuralProgress.status === 'downloading' ||
                      neuralProgress.status === 'synthesizing');

                  const nextForThis: SpeechSettings = {
                    ...speechSettings,
                    enabled: true,
                    voiceSource: 'neural',
                    neuralVoiceId: nv.id,
                  };

                  return (
                    <div
                      key={nv.id}
                      className={`voice-choice-card ${selected ? 'is-selected' : ''}`}
                    >
                      <button
                        type="button"
                        className="voice-choice-main"
                        onClick={() => onUpdateSpeechSettings(nextForThis)}
                      >
                        <div className="preset-card-top">
                          <strong>{nv.name}</strong>
                          {selected && <Check size={16} />}
                        </div>
                        <span>{nv.description}</span>
                        <span className="voice-meta-tag">
                          {isStored ? '✓ Salva offline' : `Download único ~${nv.approxSizeMb} MB`}
                        </span>
                      </button>

                      <div className="voice-choice-actions">
                        {!isStored && (
                          <button
                            type="button"
                            className="btn-mini"
                            disabled={Boolean(isDownloadingThis)}
                            onClick={() => onPreloadNeuralVoice(nv.id)}
                          >
                            <Download size={14} />
                            {isDownloadingThis
                              ? `${neuralProgress?.percent ?? 0}%`
                              : 'Baixar'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-mini btn-mini-accent"
                          onClick={() => {
                            onUpdateSpeechSettings(nextForThis);
                            onTestVoice(nextForThis);
                          }}
                        >
                          <Volume2 size={14} />
                          Ouvir
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {neuralProgress &&
                (neuralProgress.status === 'downloading' ||
                  neuralProgress.status === 'synthesizing' ||
                  neuralProgress.status === 'error') && (
                  <div className="neural-progress-box">
                    <div className="neural-progress-text">{neuralProgress.message}</div>
                    {neuralProgress.status !== 'error' && (
                      <div className="repeat-progress-track">
                        <div
                          className="repeat-progress-fill is-speaking"
                          style={{ width: `${Math.max(8, neuralProgress.percent)}%` }}
                        />
                      </div>
                    )}
                  </div>
                )}
            </div>

            {/* 2B. Perfis de Locutor Instantâneos */}
            <div className="voice-group-block">
              <div className="voice-group-title">
                <strong>Perfis de Locutor Instantâneos (sem download)</strong>
              </div>
              <div className="voice-cards-grid">
                {VOICE_PROFILES.map((profile) => {
                  const selected =
                    speechSettings.voiceSource === 'profile' &&
                    speechSettings.profileId === profile.id;
                  const nextForProfile = applyVoiceProfile(
                    { ...speechSettings, enabled: true },
                    profile.id
                  );

                  return (
                    <div
                      key={profile.id}
                      className={`voice-choice-card ${selected ? 'is-selected' : ''}`}
                    >
                      <button
                        type="button"
                        className="voice-choice-main"
                        onClick={() => onUpdateSpeechSettings(nextForProfile)}
                      >
                        <div className="preset-card-top">
                          <strong>{profile.name}</strong>
                          {selected && <Check size={16} />}
                        </div>
                        <span>{profile.description}</span>
                      </button>

                      <div className="voice-choice-actions">
                        <button
                          type="button"
                          className="btn-mini btn-mini-accent"
                          onClick={() => {
                            onUpdateSpeechSettings(nextForProfile);
                            onTestVoice(nextForProfile);
                          }}
                        >
                          <Volume2 size={14} />
                          Ouvir
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2C. Voz brasileira específica instalada no Windows / Navegador */}
            <div className="form-row-two">
              <div className="form-field">
                <div className="field-header-inline">
                  <span>Voz brasileira do computador ({voices.length} encontradas)</span>
                  <button
                    type="button"
                    className="link-refresh-btn"
                    onClick={onRefreshVoices}
                    title="Recarregar lista de vozes brasileiras do navegador"
                  >
                    <RefreshCw size={13} /> Atualizar
                  </button>
                </div>
                <select
                  value={speechSettings.voiceSource === 'system' ? speechSettings.voiceURI ?? '' : ''}
                  onChange={(e) => {
                    const uri = e.target.value;
                    if (!uri) {
                      onUpdateSpeechSettings({
                        ...speechSettings,
                        voiceSource: 'profile',
                        voiceURI: null,
                      });
                    } else {
                      onUpdateSpeechSettings({
                        ...speechSettings,
                        enabled: true,
                        voiceSource: 'system',
                        voiceURI: uri,
                      });
                    }
                  }}
                >
                  <option value="">Usar voz selecionada acima (Minha Voz, IA ou Perfil)</option>
                  {voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>

              <label className="form-field">
                <span>Estilo da fala (sempre sem letras)</span>
                <select
                  value={speechSettings.style}
                  onChange={(e) =>
                    onUpdateSpeechSettings({
                      ...speechSettings,
                      style: e.target.value as SpeechStyle,
                    })
                  }
                >
                  <option value="clear-digits">
                    Com algarismos — ex.: &quot;Número 44. Quatro, quatro.&quot; (Ótimo para idosos)
                  </option>
                  <option value="classic">Clássica — ex.: &quot;Número 44.&quot;</option>
                  <option value="number-only">Curta — apenas o número (&quot;44&quot;)</option>
                </select>
              </label>
            </div>

            {/* Sliders: Velocidade, Tom (Grave <-> Agudo) e Volume */}
            <div className="form-row-three">
              <label className="form-field">
                <span>Velocidade: {speechSettings.rate.toFixed(2)}×</span>
                <input
                  type="range"
                  min={0.6}
                  max={1.35}
                  step={0.05}
                  value={speechSettings.rate}
                  onChange={(e) =>
                    onUpdateSpeechSettings({
                      ...speechSettings,
                      rate: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label className="form-field">
                <span>
                  Tom ({pitchLabel}): {speechSettings.pitch.toFixed(2)}
                </span>
                <input
                  type="range"
                  min={0.55}
                  max={1.5}
                  step={0.05}
                  value={speechSettings.pitch}
                  disabled={speechSettings.voiceSource === 'neural'}
                  onChange={(e) =>
                    onUpdateSpeechSettings({
                      ...speechSettings,
                      pitch: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label className="form-field">
                <span>Volume: {Math.round(speechSettings.volume * 100)}%</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={speechSettings.volume}
                  onChange={(e) =>
                    onUpdateSpeechSettings({
                      ...speechSettings,
                      volume: Number(e.target.value),
                    })
                  }
                />
              </label>
            </div>

            <div className="voice-test-row">
              <button type="button" className="btn btn-secondary" onClick={() => onTestVoice()}>
                <Volume2 size={18} />
                Testar Voz Selecionada Agora
              </button>
              <span className="voice-tip-note">
                Dica: no Microsoft Edge, também aparecem vozes extras gratuitas da Microsoft (Francisca, Antônio e Thalita).
              </span>
            </div>
          </section>

          {/* SEÇÃO 3: Repetir Todos com Pausa e Animação */}
          <section className="config-section">
            <h3 className="config-section-title">
              <Clock size={18} /> 3. Pausa do &quot;Repetir Todos&quot; e Globo
            </h3>

            <div className="form-row-two">
              <label className="form-field">
                <span>Pausa entre números ao repetir todos: {repeatPauseSeconds} segundos</span>
                <input
                  type="range"
                  min={1}
                  max={12}
                  step={1}
                  value={repeatPauseSeconds}
                  onChange={(e) => onChangeRepeatPause(Number(e.target.value))}
                />
              </label>

              <label className="form-field">
                <span>Ordem ao repetir todos</span>
                <select
                  value={repeatOrder}
                  onChange={(e) => onChangeRepeatOrder(e.target.value as RepeatAllOrder)}
                >
                  <option value="ascending">Ordem crescente (1, 2, 3... — melhor para conferir)</option>
                  <option value="draw-order">Ordem em que as bolinhas saíram</option>
                </select>
              </label>
            </div>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={fastSpin}
                onChange={(e) => onChangeFastSpin(e.target.checked)}
              />
              <span>Giro rápido do globo (0,5s em vez de 1,3s)</span>
            </label>
          </section>
        </div>

        <div className="modal-footer">
          <div className="modal-footer-summary">
            Resumo: <strong>{totalBalls} bolinhas</strong> ({draft.minNumber} a {draft.maxNumber}) · Cartela de{' '}
            <strong>{draft.cardNumbersCount} números</strong>
          </div>
          <div className="modal-footer-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Fechar
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSaveBoardConfig}>
              {confirmReset ? 'Confirmar e Aplicar Cartela' : 'Aplicar Configuração'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
