import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, X, Trophy } from 'lucide-react';
import type { BingoConfig, CardCheckResult } from '../engine/types';

interface CardCheckerModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: BingoConfig;
  onCheckCard: (numbers: number[]) => CardCheckResult;
  onBingoConfirmed: () => void;
}

export const CardCheckerModal: React.FC<CardCheckerModalProps> = ({
  isOpen,
  onClose,
  config,
  onCheckCard,
  onBingoConfirmed,
}) => {
  const [inputText, setInputText] = useState('');
  const [result, setResult] = useState<CardCheckResult | null>(null);

  const parsedNumbers = useMemo(() => {
    const matches = inputText.match(/\d+/g);
    if (!matches) return [];
    return Array.from(new Set(matches.map((token) => Number(token))));
  }, [inputText]);

  if (!isOpen) return null;

  const handleVerify = () => {
    const res = onCheckCard(parsedNumbers);
    setResult(res);
    if (res.isComplete) {
      onBingoConfirmed();
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Conferir cartela de bingo">
      <div className="modal-card">
        <div className="modal-header">
          <div className="modal-title-group">
            <Trophy size={22} />
            <h2>Conferir Cartela (Alguém bateu Bingo?)</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar conferência">
            <X size={22} />
          </button>
        </div>

        <div className="modal-body">
          <p className="config-help">
            Digite os números da cartela separados por espaço ou vírgula (faixa atual:{' '}
            <strong>
              {config.minNumber} a {config.maxNumber}
            </strong>
            , cartela de <strong>{config.cardNumbersCount} números</strong>).
          </p>

          <textarea
            className="checker-textarea"
            rows={4}
            placeholder="Exemplo: 4 12 19 25 33 41 58 67 74..."
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              setResult(null);
            }}
          />

          <div className="checker-meta">
            <span>
              Números digitados: <strong>{parsedNumbers.length}</strong> / {config.cardNumbersCount}
            </span>
            <button
              type="button"
              className="btn btn-primary"
              disabled={parsedNumbers.length === 0}
              onClick={handleVerify}
            >
              Conferir Agora
            </button>
          </div>

          {result && (
            <div className={`checker-result ${result.isComplete ? 'is-bingo' : ''}`}>
              {result.isComplete ? (
                <div className="checker-banner-win">
                  <Trophy size={28} />
                  <div>
                    <strong>BINGO CONFIRMADO!</strong>
                    <p>Todos os {result.matchedNumbers.length} números conferidos já saíram no globo!</p>
                  </div>
                </div>
              ) : (
                <div className="checker-banner-pending">
                  <AlertCircle size={24} />
                  <div>
                    <strong>Ainda falta marcar ({result.progressPercent}% conferido)</strong>
                    <p>
                      {result.matchedNumbers.length} já saíram · {result.missingNumbers.length} ainda não saíram.
                    </p>
                  </div>
                </div>
              )}

              {result.matchedNumbers.length > 0 && (
                <div className="checker-list">
                  <span className="checker-list-title is-ok">
                    <CheckCircle2 size={16} /> Já saíram ({result.matchedNumbers.length}):
                  </span>
                  <div className="checker-chips">
                    {result.matchedNumbers.map((n) => (
                      <span key={n} className="chip chip-ok">
                        {n}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {result.missingNumbers.length > 0 && (
                <div className="checker-list">
                  <span className="checker-list-title is-miss">
                    <AlertCircle size={16} /> Ainda NÃO saíram ({result.missingNumbers.length}):
                  </span>
                  <div className="checker-chips">
                    {result.missingNumbers.map((n) => (
                      <span key={n} className="chip chip-miss">
                        {n}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {result.outOfRangeNumbers.length > 0 && (
                <div className="checker-list">
                  <span className="checker-list-title is-warn">
                    Fora da faixa ({config.minNumber}–{config.maxNumber}):{' '}
                    {result.outOfRangeNumbers.join(', ')}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={() => { setInputText(''); setResult(null); }}>
            Limpar
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
