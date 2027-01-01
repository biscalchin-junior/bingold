import React from 'react';
import { getBallColor } from '../engine/presets';
import type { BingoBall, BingoConfig } from '../engine/types';

interface BingoBoardProps {
  config: BingoConfig;
  drawnBalls: BingoBall[];
  highlightedNumber: number | null;
  onSelectDrawnBall: (ball: BingoBall) => void;
}

/**
 * Cartela do sorteador exibindo apenas as linhas e os números (sem letras B-I-N-G-O):
 * - Faixa 1–75 (cartela 5×5 de 24 números): 5 linhas de 15 números (1–15, 16–30, 31–45, 46–60, 61–75)
 * - Faixa 0–75: linha inicial com o 0 seguida das 5 linhas de 15 números
 * - Faixas até 100 (0–100, 1–100, 1–90, personalizado): linhas de 10 números
 * Clicar em qualquer número sorteado repete a voz daquele número na hora.
 */
export const BingoBoard: React.FC<BingoBoardProps> = ({
  config,
  drawnBalls,
  highlightedNumber,
  onSelectDrawnBall,
}) => {
  const drawnMap = React.useMemo(() => {
    const map = new Map<number, BingoBall>();
    for (const ball of drawnBalls) {
      map.set(ball.number, ball);
    }
    return map;
  }, [drawnBalls]);

  const totalBalls = config.maxNumber - config.minNumber + 1;
  const recentBalls = React.useMemo(() => [...drawnBalls].reverse().slice(0, 8), [drawnBalls]);

  const { columnsPerRow, rows } = React.useMemo(() => {
    const { minNumber, maxNumber } = config;
    const isRange75 = maxNumber === 75 && (minNumber === 0 || minNumber === 1);

    if (isRange75) {
      const builtRows: number[][] = [];
      if (minNumber === 0) {
        builtRows.push([0]);
      }
      for (let start = 1; start <= 75; start += 15) {
        const row: number[] = [];
        for (let n = start; n < start + 15; n++) {
          row.push(n);
        }
        builtRows.push(row);
      }
      return { columnsPerRow: 15, rows: builtRows };
    }

    const builtRows: number[][] = [];
    const all: number[] = [];
    for (let n = minNumber; n <= maxNumber; n++) {
      all.push(n);
    }

    const perRow = 10;
    for (let i = 0; i < all.length; i += perRow) {
      builtRows.push(all.slice(i, i + perRow));
    }

    return { columnsPerRow: perRow, rows: builtRows };
  }, [config]);

  const renderCell = (num: number) => {
    const drawnBall = drawnMap.get(num);
    const isDrawn = Boolean(drawnBall);
    const isHighlighted = highlightedNumber === num;
    const color = drawnBall?.color ?? getBallColor(num, config);

    return (
      <button
        key={num}
        type="button"
        className={`board-cell ${isDrawn ? 'is-drawn' : 'is-pending'} ${isHighlighted ? 'is-highlighted' : ''}`}
        style={
          isDrawn
            ? ({
                '--cell-main': color.main,
                '--cell-dark': color.dark,
                '--cell-ring': color.ring,
              } as React.CSSProperties)
            : undefined
        }
        disabled={!isDrawn}
        onClick={() => {
          if (drawnBall) onSelectDrawnBall(drawnBall);
        }}
        title={
          drawnBall
            ? `Número ${drawnBall.number} (${drawnBall.order}º sorteado) — Clique para ouvir novamente`
            : `Número ${num} ainda no globo`
        }
        aria-label={
          drawnBall
            ? `Número ${num} sorteado. Clique para repetir a voz.`
            : `Número ${num} ainda não sorteado`
        }
      >
        <span className="board-cell-num">{num}</span>
        {isDrawn && <span className="board-cell-order">#{drawnBall!.order}</span>}
      </button>
    );
  };

  return (
    <section className="bingo-card-panel" aria-label="Cartela de números sorteados">
      <header className="bingo-card-header">
        <div>
          <div className="bingo-card-eyebrow">
            CARTELA DO SORTEIO · SOMENTE NÚMEROS · CLIQUE EM UM SORTEADO PARA OUVIR
          </div>
          <h2 className="bingo-card-title">
            Números de {config.minNumber} a {config.maxNumber}
            <span className="bingo-card-subtitle">
              · Cartela de {config.cardNumbersCount} números
            </span>
          </h2>
        </div>

        <div className="bingo-card-stats">
          <div className="stat-pill stat-pill-drawn">
            <span className="stat-value">{drawnBalls.length}</span>
            <span className="stat-label">Sorteados</span>
          </div>
          <div className="stat-pill stat-pill-left">
            <span className="stat-value">{totalBalls - drawnBalls.length}</span>
            <span className="stat-label">Restantes</span>
          </div>
        </div>
      </header>

      {/* Faixa de histórico das últimas bolinhas que saíram */}
      <div className="recent-strip" aria-label="Últimas bolas sorteadas">
        <span className="recent-label">Últimas:</span>
        {recentBalls.length === 0 ? (
          <span className="recent-empty">Nenhuma bolinha sorteada ainda — aperte Sortear!</span>
        ) : (
          <div className="recent-balls-list">
            {recentBalls.map((ball, idx) => (
              <button
                key={ball.number}
                type="button"
                className={`mini-ball ${idx === 0 ? 'is-latest' : ''}`}
                style={
                  {
                    '--ball-main': ball.color.main,
                    '--ball-light': ball.color.light,
                    '--ball-dark': ball.color.dark,
                  } as React.CSSProperties
                }
                onClick={() => onSelectDrawnBall(ball)}
                title={`Repetir voz do número ${ball.number}`}
              >
                <span className="mini-ball-num">{ball.number}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Grade pura: somente linhas e números, sem letras */}
      <div
        className={`numbers-sheet ${columnsPerRow === 15 ? 'cols-15' : 'cols-10'}`}
        role="grid"
        aria-label={`Grade de números de ${config.minNumber} a ${config.maxNumber}`}
      >
        {rows.map((rowNumbers, rowIndex) => (
          <div key={rowIndex} className="numbers-sheet-row" role="row">
            {rowNumbers.map((num) => renderCell(num))}
          </div>
        ))}
      </div>
    </section>
  );
};
