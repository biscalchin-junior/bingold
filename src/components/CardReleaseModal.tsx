import React, { useEffect, useState } from 'react';
import { Copy, Smartphone, X } from 'lucide-react';
import qrcode from 'qrcode-generator';
import { cardLink, createRelease, MAX_CARDS_PER_RELEASE, type DigitalCard } from '../engine/Cards';
import type { BingoConfig } from '../engine/types';

interface CardReleaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: BingoConfig;
  round: number;
  cards: DigitalCard[];
  onAddCards: (cards: DigitalCard[]) => void;
}

interface Network {
  url: string | null;
  error: string | null;
}

/** Agrupa as cartelas pelo QR em que foram liberadas. */
const releases = (cards: DigitalCard[]) =>
  Array.from(new Set(cards.map((c) => c.releaseId))).map((id) => cards.filter((c) => c.releaseId === id));

/** Imagem do QR code, gerada no próprio computador. */
const qrImage = (text: string) => {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr.createDataURL(6, 24);
};

export const CardReleaseModal: React.FC<CardReleaseModalProps> = ({
  isOpen,
  onClose,
  config,
  round,
  cards,
  onAddCards,
}) => {
  const [network, setNetwork] = useState<Network | null>(null);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [shownId, setShownId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setShownId(null);
    setNetwork(null);
    fetch('/api/cartelas-rede')
      .then((res) => res.json() as Promise<Network>)
      .then(setNetwork)
      .catch(() => setNetwork({ url: null, error: 'O servidor do bingo não respondeu. Feche e ligue o bingo de novo.' }));
  }, [isOpen]);

  if (!isOpen) return null;

  const current = releases(cards.filter((c) => c.round === round));
  const previous = releases(cards.filter((c) => c.round === round - 1));
  const shown = current.find((group) => group[0].releaseId === shownId) ?? null;
  const link = shown && network?.url ? cardLink(network.url, shown) : null;

  const release = (owner: string, count: number, existing: DigitalCard[]) =>
    createRelease({
      quantity: count,
      size: config.cardNumbersCount,
      min: config.minNumber,
      max: config.maxNumber,
      round,
      name: owner,
      existing,
    });

  const handleCreate = () => {
    const created = release(name, quantity, cards);
    onAddCards(created);
    setShownId(created[0].releaseId);
    setCopied(false);
    setName('');
  };

  const handleRepeatPrevious = () => {
    const created: DigitalCard[] = [];
    for (const group of previous) {
      created.push(...release(group[0].name, group.length, [...cards, ...created]));
    }
    onAddCards(created);
  };

  const handleCopy = (text: string) => {
    void navigator.clipboard?.writeText(text).then(() => setCopied(true));
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Cartelas no celular">
      <div className="modal-card">
        <div className="modal-header">
          <div className="modal-title-group">
            <Smartphone size={22} />
            <h2>Cartelas no celular · Rodada {round}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar cartelas">
            <X size={22} />
          </button>
        </div>

        <div className="modal-body">
          {network?.error && <div className="neural-error-note">{network.error}</div>}
          <p className="config-help">
            O celular precisa estar no <strong>mesmo Wi-Fi</strong> do computador. Cartela de{' '}
            <strong>{config.cardNumbersCount} números</strong> ({config.minNumber} a {config.maxNumber}).
          </p>

          <details className="config-help">
            <summary>O celular não abriu? Como resolver</summary>
            <ol>
              <li>Celular no mesmo Wi-Fi do computador (não o de visitantes).</li>
              <li>
                No Windows: Configurações → Rede e Internet → Wi-Fi → propriedades da rede → <strong>Rede privada</strong>.
              </li>
              <li>Deixe o bingo ligado durante o jogo.</li>
            </ol>
          </details>

          <label className="form-field">
            <span>Nome (opcional)</span>
            <input type="text" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />
          </label>

          <span className="field-label">Quantas cartelas neste link</span>
          <div className="pause-pills">
            {Array.from({ length: MAX_CARDS_PER_RELEASE }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                className={`pause-pill ${quantity === n ? 'is-active' : ''}`}
                aria-pressed={quantity === n}
                onClick={() => setQuantity(n)}
              >
                {n}
              </button>
            ))}
          </div>

          <button type="button" className="btn btn-primary" disabled={!network?.url} onClick={handleCreate}>
            Liberar cartelas
          </button>

          {shown && link && (
            <div className="card-release-box">
              <strong>
                {shown[0].name || 'Sem nome'} · {shown.map((c) => c.code).join(', ')}
              </strong>
              <img className="card-qr" src={qrImage(link)} alt="QR code da cartela" />
              <input
                type="text"
                readOnly
                value={link}
                aria-label="Link da cartela"
                onFocus={(e) => e.target.select()}
              />
              <button type="button" className="btn btn-secondary" onClick={() => handleCopy(link)}>
                <Copy size={16} /> {copied ? 'Link copiado!' : 'Copiar link'}
              </button>
            </div>
          )}

          {current.length === 0 && previous.length > 0 && (
            <button type="button" className="btn btn-secondary" disabled={!network?.url} onClick={handleRepeatPrevious}>
              Liberar de novo para os mesmos da rodada anterior ({previous.length})
            </button>
          )}

          {current.length > 0 && (
            <ul className="card-release-list">
              {current.map((group) => (
                <li key={group[0].releaseId}>
                  <span>
                    <strong>{group[0].name || 'Sem nome'}</strong> · {group.map((c) => c.code).join(', ')}
                  </span>
                  <button
                    type="button"
                    className="btn-mini"
                    onClick={() => {
                      setShownId(group[0].releaseId);
                      setCopied(false);
                    }}
                  >
                    Mostrar QR
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
