import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Play,
  Trash2,
  X,
  CheckCircle2,
  Zap,
  Grid3X3,
  Volume2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Upload,
} from 'lucide-react';
import {
  QUICK_VOICE_PROMPTS,
  ballClipKey,
  buildRecordedSequence,
  calculateRecordedCoverage,
  numberPieceKey,
  type BingoConfig,
  type CustomVoiceEngine,
  type SpeechStyle,
} from '../engine';

interface VoiceRecorderModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: BingoConfig;
  speechStyle: SpeechStyle;
  speechRate: number;
  speechVolume: number;
  customVoice: CustomVoiceEngine;
  recordedKeys: string[];
  onActivateMyVoice: () => void;
}

type RecorderTab = 'quick' | 'individual';

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

export const VoiceRecorderModal: React.FC<VoiceRecorderModalProps> = ({
  isOpen,
  onClose,
  config,
  speechStyle,
  speechRate,
  speechVolume,
  customVoice,
  recordedKeys,
  onActivateMyVoice,
}) => {
  const [tab, setTab] = useState<RecorderTab>('quick');
  const [quickIndex, setQuickIndex] = useState(0);
  const [selectedBall, setSelectedBall] = useState<number>(config.minNumber);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [testSampleNum, setTestSampleNum] = useState<number>(
    config.maxNumber >= 44 ? 44 : config.maxNumber
  );

  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const meterCtxRef = useRef<AudioContext | null>(null);
  const meterRafRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const recordedSet = useMemo(() => new Set(recordedKeys), [recordedKeys]);

  // Filtra prompts úteis para a faixa atual (mantendo opção de gravar tudo até 100)
  const quickPrompts = useMemo(() => {
    return QUICK_VOICE_PROMPTS.filter((p) => {
      if (p.key === 'num_0') return config.minNumber === 0;
      if (p.key === 'num_80') return config.maxNumber >= 80;
      if (p.key === 'num_90') return config.maxNumber >= 90;
      if (p.key === 'num_100') return config.maxNumber >= 100;
      return true;
    });
  }, [config.minNumber, config.maxNumber]);

  const coverage = useMemo(
    () => calculateRecordedCoverage(recordedSet, config.minNumber, config.maxNumber),
    [recordedSet, config.minNumber, config.maxNumber]
  );

  const allBallsInRange = useMemo(() => {
    const arr: number[] = [];
    for (let n = config.minNumber; n <= config.maxNumber; n++) {
      arr.push(n);
    }
    return arr;
  }, [config.minNumber, config.maxNumber]);

  // Posiciona automaticamente na primeira palavra ainda não gravada ao abrir
  useEffect(() => {
    if (!isOpen) return;
    setSelectedBall((prev) =>
      prev < config.minNumber || prev > config.maxNumber ? config.minNumber : prev
    );
    const firstMissing = quickPrompts.findIndex((p) => !recordedSet.has(p.key));
    if (firstMissing >= 0) {
      setQuickIndex(firstMissing);
    }
    setMicError(null);
    setConfirmClearAll(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, config.minNumber, config.maxNumber]);

  const releaseMicrophone = useCallback(() => {
    if (meterRafRef.current) {
      cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = 0;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignora
      }
    }
    mediaRecorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (meterCtxRef.current) {
      void meterCtxRef.current.close().catch(() => {});
      meterCtxRef.current = null;
    }
    setIsRecording(false);
    setMicLevel(0);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      releaseMicrophone();
    }
    return () => {
      releaseMicrophone();
    };
  }, [isOpen, releaseMicrophone]);

  const ensureMicStream = useCallback(async (): Promise<MediaStream | null> => {
    if (streamRef.current && streamRef.current.active) {
      return streamRef.current;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicError('Este navegador não suporta gravação de microfone.');
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;
      setMicError(null);

      // Medidor visual do microfone em tempo real
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        meterCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteTimeDomainData(data);
          let sumSq = 0;
          for (let i = 0; i < data.length; i++) {
            const norm = (data[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / data.length);
          setMicLevel(Math.min(100, Math.round(rms * 340)));
          meterRafRef.current = requestAnimationFrame(tick);
        };
        meterRafRef.current = requestAnimationFrame(tick);
      }

      return stream;
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setMicError(
          'Permissão do microfone negada. Clique no ícone ao lado do endereço do site no navegador e permita o uso do microfone.'
        );
      } else if (name === 'NotFoundError') {
        setMicError('Nenhum microfone foi encontrado neste computador.');
      } else {
        setMicError('Não foi possível acessar o microfone. Verifique se ele está conectado.');
      }
      return null;
    }
  }, []);

  const currentPrompt = quickPrompts[Math.min(quickIndex, Math.max(0, quickPrompts.length - 1))];
  const activeClipKey =
    tab === 'quick' ? currentPrompt?.key ?? 'num_1' : ballClipKey(selectedBall);

  const startRecording = useCallback(async () => {
    if (isRecording) return;
    customVoice.cancel();
    const stream = await ensureMicStream();
    if (!stream) return;

    const mimeType = pickSupportedMimeType();
    const targetKey = activeClipKey;
    chunksRef.current = [];

    try {
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || mimeType || 'audio/webm',
        });
        chunksRef.current = [];
        setIsRecording(false);

        if (blob.size > 200) {
          void customVoice.saveClip(targetKey, blob).then(() => {
            if (tab === 'quick' && autoAdvance) {
              setQuickIndex((idx) => (idx < quickPrompts.length - 1 ? idx + 1 : idx));
            } else if (tab === 'individual' && autoAdvance) {
              setSelectedBall((n) => (n < config.maxNumber ? n + 1 : n));
            }
          });
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setMicError('Erro ao iniciar gravação de áudio neste navegador.');
      setIsRecording(false);
    }
  }, [
    isRecording,
    customVoice,
    ensureMicStream,
    activeClipKey,
    tab,
    autoAdvance,
    quickPrompts.length,
    config.maxNumber,
  ]);

  const stopRecording = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state === 'recording') {
      rec.stop();
    }
  }, []);

  const handleToggleRecord = () => {
    if (isRecording) {
      stopRecording();
    } else {
      void startRecording();
    }
  };

  const handlePlayCurrent = () => {
    if (!recordedSet.has(activeClipKey)) return;
    void customVoice.playClip(activeClipKey, {
      rate: speechRate,
      volume: speechVolume,
    });
  };

  const handleImportAudioFile = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    const targetKey = activeClipKey;
    void customVoice.saveClip(targetKey, file).then(() => {
      if (tab === 'quick' && autoAdvance) {
        setQuickIndex((idx) => (idx < quickPrompts.length - 1 ? idx + 1 : idx));
      } else if (tab === 'individual' && autoAdvance) {
        setSelectedBall((n) => (n < config.maxNumber ? n + 1 : n));
      }
    });
  };

  const handleDeleteCurrent = () => {
    if (!recordedSet.has(activeClipKey)) return;
    void customVoice.deleteClip(activeClipKey);
  };

  const handleTestComposed = (sampleNumber: number) => {
    void customVoice.speakNumber(sampleNumber, speechStyle, {
      rate: speechRate,
      volume: speechVolume,
    });
  };

  const handleClearAll = () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    void customVoice.clearAll();
    setConfirmClearAll(false);
    setQuickIndex(0);
  };

  if (!isOpen) return null;

  const currentRecorded = recordedSet.has(activeClipKey);
  const canTestSample = buildRecordedSequence(testSampleNum, recordedSet, speechStyle) !== null;
  const quickRecordedCount = quickPrompts.filter((p) => recordedSet.has(p.key)).length;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Gravar minha voz para cantar as bolas"
    >
      <div className="modal-card modal-card-wide">
        <div className="modal-header">
          <div className="modal-title-group">
            <Mic size={22} />
            <h2>Gravar Minha Voz no Bingold</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Fechar gravador de voz"
          >
            <X size={22} />
          </button>
        </div>

        <div className="modal-body recorder-body">
          {/* Progresso geral da cobertura das bolinhas */}
          <div className="recorder-coverage-card">
            <div className="recorder-coverage-top">
              <div>
                <strong>
                  Sua voz já canta {coverage.coveredCount} de {coverage.totalInRange} bolinhas (
                  {coverage.percent}%)
                </strong>
                <p className="recorder-coverage-sub">
                  Faixa atual ({config.minNumber} a {config.maxNumber}). Bolinhas ainda não gravadas
                  usam a voz padrão automaticamente como reserva.
                </p>
              </div>
              {coverage.percent === 100 && (
                <span className="coverage-complete-badge">
                  <CheckCircle2 size={16} /> 100% pronta!
                </span>
              )}
            </div>
            <div className="repeat-progress-track">
              <div
                className="repeat-progress-fill is-speaking"
                style={{ width: `${coverage.percent}%` }}
              />
            </div>
          </div>

          {micError && (
            <div className="warning-banner recorder-error">
              <AlertCircle size={18} />
              <span>{micError}</span>
            </div>
          )}

          {/* Abas: Gravação Rápida (recomendada) vs Bolas Individuais */}
          <div className="recorder-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'quick'}
              className={`recorder-tab ${tab === 'quick' ? 'is-active' : ''}`}
              onClick={() => {
                if (isRecording) stopRecording();
                setTab('quick');
              }}
            >
              <Zap size={16} />
              <span>
                Gravação Rápida ({quickRecordedCount}/{quickPrompts.length} palavras → canta tudo!)
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'individual'}
              className={`recorder-tab ${tab === 'individual' ? 'is-active' : ''}`}
              onClick={() => {
                if (isRecording) stopRecording();
                setTab('individual');
              }}
            >
              <Grid3X3 size={16} />
              <span>Gravar Bolas Individuais ({config.minNumber} a {config.maxNumber})</span>
            </button>
          </div>

          {/* Palco de Gravação */}
          <div className="recorder-stage">
            <div className="recorder-prompt-header">
              <button
                type="button"
                className="btn-mini"
                disabled={
                  isRecording ||
                  (tab === 'quick' ? quickIndex <= 0 : selectedBall <= config.minNumber)
                }
                onClick={() => {
                  if (tab === 'quick') setQuickIndex((i) => Math.max(0, i - 1));
                  else setSelectedBall((n) => Math.max(config.minNumber, n - 1));
                }}
              >
                <ChevronLeft size={16} /> Anterior
              </button>

              <span className="recorder-step-counter">
                {tab === 'quick'
                  ? `Palavra ${quickIndex + 1} de ${quickPrompts.length}`
                  : `Bola ${selectedBall} (gravação direta)`}
              </span>

              <button
                type="button"
                className="btn-mini"
                disabled={
                  isRecording ||
                  (tab === 'quick'
                    ? quickIndex >= quickPrompts.length - 1
                    : selectedBall >= config.maxNumber)
                }
                onClick={() => {
                  if (tab === 'quick')
                    setQuickIndex((i) => Math.min(quickPrompts.length - 1, i + 1));
                  else setSelectedBall((n) => Math.min(config.maxNumber, n + 1));
                }}
              >
                Próximo <ChevronRight size={16} />
              </button>
            </div>

            <div className="recorder-say-box">
              <span className="recorder-say-eyebrow">
                {isRecording ? '🔴 GRAVANDO — FALE AGORA:' : 'APERTE GRAVAR E FALE:'}
              </span>
              <div className="recorder-say-word">
                {tab === 'quick'
                  ? `"${currentPrompt?.speakPrompt ?? ''}"`
                  : `"Número ${selectedBall}"`}
              </div>
              {currentRecorded && !isRecording && (
                <span className="recorded-status-chip">
                  <CheckCircle2 size={14} /> Já gravado
                </span>
              )}
            </div>

            {/* Medidor de microfone */}
            <div className="mic-meter-wrap" aria-label="Nível do microfone">
              <span className="mic-meter-label">Microfone:</span>
              <div className="mic-meter-track">
                <div
                  className={`mic-meter-fill ${isRecording ? 'is-live' : ''}`}
                  style={{ width: `${micLevel}%` }}
                />
              </div>
            </div>

            {/* Botões de gravar, ouvir e apagar */}
            <div className="recorder-controls-row">
              <button
                type="button"
                className={`btn-record-hero ${isRecording ? 'is-recording' : ''}`}
                onClick={handleToggleRecord}
              >
                {isRecording ? (
                  <>
                    <Square size={20} /> Parar e Salvar
                  </>
                ) : (
                  <>
                    <Mic size={20} /> {currentRecorded ? 'Regravar' : 'Gravar Agora'}
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={!currentRecorded || isRecording}
                onClick={handlePlayCurrent}
              >
                <Play size={17} /> Ouvir
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                style={{ display: 'none' }}
                onChange={handleImportAudioFile}
              />
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isRecording}
                onClick={() => fileInputRef.current?.click()}
                title="Importar um arquivo de áudio (.mp3, .wav, .ogg) para este número/palavra"
              >
                <Upload size={17} /> Importar Áudio
              </button>

              <button
                type="button"
                className="btn btn-ghost"
                disabled={!currentRecorded || isRecording}
                onClick={handleDeleteCurrent}
                title="Apagar esta gravação"
              >
                <Trash2 size={17} /> Apagar
              </button>
            </div>

            <label className="checkbox-row recorder-auto-check">
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(e) => setAutoAdvance(e.target.checked)}
              />
              <span>Avançar automaticamente para o próximo após gravar</span>
            </label>
          </div>

          {/* Lista clicável das palavras (Modo Rápido) ou Grade de Bolas (Individual) */}
          {tab === 'quick' ? (
            <div className="recorder-chips-section">
              <div className="recorder-chips-help">
                Clique em qualquer palavra para gravar ou regravar (as marcadas em verde já estão
                salvas):
              </div>
              <div className="quick-prompts-grid">
                {quickPrompts.map((prompt, idx) => {
                  const done = recordedSet.has(prompt.key);
                  const active = idx === quickIndex;
                  return (
                    <button
                      key={prompt.key}
                      type="button"
                      className={`prompt-chip ${done ? 'is-done' : ''} ${active ? 'is-current' : ''}`}
                      onClick={() => {
                        if (isRecording) stopRecording();
                        setQuickIndex(idx);
                      }}
                    >
                      <span>{prompt.label}</span>
                      {done && <CheckCircle2 size={13} />}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="recorder-chips-section">
              <div className="recorder-chips-help">
                <strong>Verde</strong> = gravação própria da bola · <strong>Azul</strong> = já
                cantada pela montagem rápida · <strong>Cinza</strong> = ainda não gravada.
              </div>
              <div className="individual-balls-grid">
                {allBallsInRange.map((num) => {
                  const hasDirect =
                    recordedSet.has(ballClipKey(num)) || recordedSet.has(numberPieceKey(num));
                  const hasComposed =
                    !hasDirect && buildRecordedSequence(num, recordedSet, 'classic') !== null;
                  const active = num === selectedBall;

                  return (
                    <button
                      key={num}
                      type="button"
                      className={`ball-rec-chip ${hasDirect ? 'is-direct' : hasComposed ? 'is-composed' : ''} ${active ? 'is-current' : ''}`}
                      onClick={() => {
                        if (isRecording) stopRecording();
                        setSelectedBall(num);
                      }}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Teste ao vivo de número montado na sua voz */}
          <div className="recorder-test-bar">
            <div className="recorder-test-left">
              <strong>Testar sua voz cantando uma bola:</strong>
              <input
                type="number"
                min={config.minNumber}
                max={config.maxNumber}
                value={testSampleNum}
                onChange={(e) =>
                  setTestSampleNum(
                    Math.max(
                      config.minNumber,
                      Math.min(config.maxNumber, Number(e.target.value) || config.minNumber)
                    )
                  )
                }
              />
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!canTestSample || isRecording}
              onClick={() => handleTestComposed(testSampleNum)}
            >
              <Volume2 size={16} />
              {canTestSample
                ? `Ouvir "${testSampleNum}" na minha voz`
                : `Grave as partes de ${testSampleNum} para testar`}
            </button>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className={`btn btn-ghost ${confirmClearAll ? 'is-danger-btn' : ''}`}
            disabled={recordedKeys.length === 0 || isRecording}
            onClick={handleClearAll}
            onMouseLeave={() => setConfirmClearAll(false)}
          >
            <Trash2 size={16} />
            {confirmClearAll ? 'Confirmar apagar tudo?' : 'Limpar gravações'}
          </button>

          <div className="modal-footer-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Fechar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={coverage.coveredCount === 0 || isRecording}
              onClick={() => {
                onActivateMyVoice();
                onClose();
              }}
            >
              <CheckCircle2 size={18} />
              Usar Minha Voz Agora ({coverage.coveredCount}/{coverage.totalInRange})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
