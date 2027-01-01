import React from 'react';

const MIN = 0.7;
const MAX = 1.35;
const STEP = 0.05;

interface SpeedControlProps {
  rate: number;
  onChange: (rate: number) => void;
}

/** Velocidade da voz escolhida; salva sozinha. */
export const SpeedControl: React.FC<SpeedControlProps> = ({ rate, onChange }) => {
  const set = (value: number) =>
    onChange(Math.round(Math.max(MIN, Math.min(MAX, value)) * 100) / 100);

  return (
    <div className="speed-control">
      <span>Velocidade: {rate.toFixed(2)}×</span>
      <div className="speed-control-row">
        <button type="button" className="btn-mini" onClick={() => set(rate - STEP)} aria-label="Falar mais devagar">
          −
        </button>
        <input
          type="range"
          aria-label="Velocidade da voz"
          min={MIN}
          max={MAX}
          step={STEP}
          value={rate}
          onChange={(e) => set(Number(e.target.value))}
        />
        <button type="button" className="btn-mini" onClick={() => set(rate + STEP)} aria-label="Falar mais rápido">
          +
        </button>
      </div>
    </div>
  );
};
