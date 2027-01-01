import React from 'react';
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  Minus,
  Plus,
} from 'lucide-react';
import { BINGO_NICKNAMES_PT_BR } from '../engine/SpeechService';
import type { BingoBall, RepeatAllSnapshot } from '../engine/types';

interface BallSpotlightProps {
  ball: BingoBall | null;
  isSpinning: boolean;
  pulseKey: number;
  showNickname: boolean;
  repeatSnapshot: RepeatAllSnapshot;
  onRepeatPauseToggle: () => void;
  onRepeatStop: () => void;
  onRepeatPrev: () => void;
  onRepeatNext: () => void;
  onAdjustPauseSeconds: (delta: number) => void;
  onClickBall?: () => void;
}

/**
 * Destaque gigante da bolinha sorteada (ou sendo repetida) para fácil leitura de longe,
 * mais a barra de acompanhamento da repetição pausada para idosos.
 */
export const BallSpotlight: React.FC<BallSpotlightProps> = ({
  ball,
  isSpinning,
  pulseKey,
  showNickname,
  repeatSnapshot,
  onRepeatPauseToggle,
  onRepeatStop,
  onRepeatPrev,
  onRepeatNext,
  onAdjustPauseSeconds,
  onClickBall,
}) => {
  const isRepeating = repeatSnapshot.status !== 'idle';
  const displayedBall = isRepeating && repeatSnapshot.currentBall ? repeatSnapshot.currentBall : ball;
  const nickname =
    displayedBall && showNickname ? BINGO_NICKNAMES_PT_BR[displayedBall.number] : undefined;

  const pauseProgress =
    repeatSnapshot.pauseTotalMs > 0
      ? Math.max(
          0,
          Math.min(100, (repeatSnapshot.pauseRemainingMs / repeatSnapshot.pauseTotalMs) * 100)
        )
      : 0;

  const pauseSecondsLeft = Math.ceil(repeatSnapshot.pauseRemainingMs / 1000);

  return (
    <div className={`spotlight-card ${isRepeating ? 'is-repeating' : ''}`}>
      {isRepeating ? (
        <div className="repeat-banner" role="status" aria-live="polite">
          <div className="repeat-banner-top">
            <span className="repeat-badge">
              REPETINDO TODOS · {repeatSnapshot.currentIndex + 1} de {repeatSnapshot.queue.length}
            </span>
            <span className="repeat-order-tag">
              {repeatSnapshot.order === 'ascending' ? 'Ordem crescente' : 'Ordem do sorteio'}
            </span>
          </div>

          <div className="repeat-status-line">
            {repeatSnapshot.status === 'speaking' && (
              <span>🔊 Falando o número agora...</span>
            )}
            {repeatSnapshot.status === 'pausing' && (
              <span>
                ⏳ Pausa para anotar: <strong>{pauseSecondsLeft}s</strong>
              </span>
            )}
            {repeatSnapshot.status === 'paused' && (
              <span>⏸ Repetição pausada — aperte Continuar quando todos anotarem</span>
            )}
          </div>

          <div className="repeat-progress-track" aria-hidden="true">
            <div
              className={`repeat-progress-fill ${repeatSnapshot.status === 'speaking' ? 'is-speaking' : ''}`}
              style={{
                width:
                  repeatSnapshot.status === 'pausing'
                    ? `${pauseProgress}%`
                    : repeatSnapshot.status === 'speaking'
                      ? '100%'
                      : '0%',
              }}
            />
          </div>

          <div className="repeat-transport">
            <button
              type="button"
              className="btn-mini"
              onClick={onRepeatPrev}
              disabled={repeatSnapshot.currentIndex <= 0}
              title="Voltar para o número anterior"
            >
              <SkipBack size={16} />
              Anterior
            </button>

            <button
              type="button"
              className="btn-mini btn-mini-accent"
              onClick={onRepeatPauseToggle}
            >
              {repeatSnapshot.status === 'paused' ? (
                <>
                  <Play size={16} /> Continuar
                </>
              ) : (
                <>
                  <Pause size={16} /> Pausar
                </>
              )}
            </button>

            <button
              type="button"
              className="btn-mini"
              onClick={onRepeatNext}
              disabled={repeatSnapshot.currentIndex >= repeatSnapshot.queue.length - 1}
              title="Pular para o próximo número"
            >
              Próximo
              <SkipForward size={16} />
            </button>

            <button
              type="button"
              className="btn-mini btn-mini-danger"
              onClick={onRepeatStop}
              title="Parar repetição"
            >
              <Square size={15} />
              Parar
            </button>
          </div>

          <div className="repeat-pause-adjust">
            <span>Tempo de pausa:</span>
            <button
              type="button"
              className="step-btn"
              onClick={() => onAdjustPauseSeconds(-1)}
              disabled={repeatSnapshot.pauseSeconds <= 1}
              aria-label="Diminuir pausa em 1 segundo"
            >
              <Minus size={14} />
            </button>
            <strong>{repeatSnapshot.pauseSeconds}s</strong>
            <button
              type="button"
              className="step-btn"
              onClick={() => onAdjustPauseSeconds(1)}
              disabled={repeatSnapshot.pauseSeconds >= 15}
              aria-label="Aumentar pausa em 1 segundo"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
      ) : (
        <div className="spotlight-caption">
          {isSpinning
            ? 'Girando o globo...'
            : displayedBall
              ? `Última bola sorteada · #${displayedBall.order}`
              : 'Pronto para iniciar a rodada'}
        </div>
      )}

      <div className="spotlight-stage">
        {displayedBall ? (
          <button
            key={`${displayedBall.number}-${pulseKey}`}
            type="button"
            className={`hero-ball ${isSpinning ? 'is-dimmed' : 'is-pop'}`}
            style={
              {
                '--ball-main': displayedBall.color.main,
                '--ball-light': displayedBall.color.light,
                '--ball-dark': displayedBall.color.dark,
                '--ball-ring': displayedBall.color.ring,
              } as React.CSSProperties
            }
            onClick={onClickBall}
            title="Clique na bola para ouvir o número novamente"
            aria-label={`Bola ${displayedBall.number}. Clique para repetir a voz.`}
          >
            <div className="hero-ball-gloss" />
            <div className="hero-ball-medallion">
              <span className="hero-ball-number">{displayedBall.number}</span>
            </div>
            <span className="hero-ball-hint">
              <Volume2 size={14} /> Ouvir
            </span>
          </button>
        ) : (
          <div className="hero-ball-empty">
            <span>?</span>
            <small>Aperte Sortear</small>
          </div>
        )}
      </div>

      {nickname && !isSpinning && (
        <div className="spotlight-nickname">&ldquo;{nickname}&rdquo;</div>
      )}
    </div>
  );
};
