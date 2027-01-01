import React, { useState } from 'react';
import {
  X,
  Volume2,
  KeyRound,
  ExternalLink,
  Check,
  Search,
  Sparkles,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  CHARACTER_VOICE_MODELS,
  getEffectiveReferenceId,
  searchFishModelsPtBr,
  type CharacterPlaybackStatus,
  type CharacterVoiceId,
  type FishAudioConfig,
  type FishAudioEngine,
  type FishSearchModelResult,
} from '../engine';

interface CharacterVoicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCharacterId: CharacterVoiceId;
  fishConfig: FishAudioConfig;
  fishAudio: FishAudioEngine;
  playbackStatus: CharacterPlaybackStatus | null;
  speechVolume: number;
  onSaveFishConfig: (next: FishAudioConfig) => void;
  onActivateCharacter: (characterId: CharacterVoiceId) => void;
  onTestRealCharacter: (characterId: CharacterVoiceId, configOverride: FishAudioConfig) => void;
}

export const CharacterVoicesModal: React.FC<CharacterVoicesModalProps> = ({
  isOpen,
  onClose,
  selectedCharacterId,
  fishConfig,
  fishAudio,
  playbackStatus,
  speechVolume,
  onSaveFishConfig,
  onActivateCharacter,
  onTestRealCharacter,
}) => {
  const [activeChar, setActiveChar] = useState<CharacterVoiceId>(selectedCharacterId);
  const [apiKeyInput, setApiKeyInput] = useState(fishConfig.apiKey);
  const [modelTier, setModelTier] = useState<FishAudioConfig['model']>(fishConfig.model);
  const [overrides, setOverrides] = useState<FishAudioConfig['referenceOverrides']>(
    fishConfig.referenceOverrides
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FishSearchModelResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setActiveChar(selectedCharacterId);
      setApiKeyInput(fishConfig.apiKey);
      setModelTier(fishConfig.model);
      setOverrides({ ...fishConfig.referenceOverrides });
      setSearchError(null);
    }
  }, [isOpen, selectedCharacterId, fishConfig]);

  if (!isOpen) return null;

  const buildDraftConfig = (): FishAudioConfig => ({
    apiKey: apiKeyInput.trim(),
    model: modelTier,
    referenceOverrides: { ...overrides },
  });

  const handleSave = () => {
    const next = buildDraftConfig();
    onSaveFishConfig(next);
    return next;
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setSearchError(null);
    try {
      const results = await searchFishModelsPtBr(searchQuery.trim());
      setSearchResults(results);
      if (results.length === 0) {
        setSearchError('Nenhum modelo brasileiro encontrado para esse termo.');
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Erro ao pesquisar vozes.');
    } finally {
      setIsSearching(false);
    }
  };

  const hasApiKey = apiKeyInput.trim().length > 0;
  const activeModelObj =
    CHARACTER_VOICE_MODELS.find((m) => m.id === activeChar) ?? CHARACTER_VOICE_MODELS[0];

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Vozes reais de personagens em Português do Brasil"
    >
      <div className="modal-card modal-card-wide">
        <div className="modal-header">
          <div className="modal-title-group">
            <Sparkles size={22} />
            <h2>Vozes Reais — Mickey, Pateta, Donald, Silvio e Dercy</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={22} />
          </button>
        </div>

        <div className="modal-body config-sections">
          {/* 1. Escolha do Personagem + Amostra Real Imediata */}
          <section className="config-section">
            <h3 className="config-section-title">
              1. Escolha o personagem e ouça a amostra real em Português do Brasil
            </h3>
            <p className="config-help">
              Estes são modelos neurais reais treinados nas dublagens brasileiras (via Fish Audio) —
              muito mais fiéis que filtros artificiais. Cada bolinha cantada fica salva em cache
              offline no seu computador.
            </p>

            <div className="voice-cards-grid">
              {CHARACTER_VOICE_MODELS.map((char) => {
                const isSelected = activeChar === char.id;
                const currentRef = getEffectiveReferenceId(char.id, buildDraftConfig());
                return (
                  <div
                    key={char.id}
                    className={`voice-choice-card ${isSelected ? 'is-selected' : ''}`}
                  >
                    <button
                      type="button"
                      className="voice-choice-main"
                      onClick={() => setActiveChar(char.id)}
                    >
                      <div className="preset-card-top">
                        <strong>
                          {char.emoji} {char.name}
                        </strong>
                        {isSelected && <Check size={16} />}
                      </div>
                      <span>{char.description}</span>
                      <span className="voice-meta-tag">ID: {currentRef.slice(0, 12)}…</span>
                    </button>

                    <div className="voice-choice-actions">
                      <button
                        type="button"
                        className="btn-mini"
                        onClick={() => void fishAudio.playSampleUrl(char.sampleAudioUrl, speechVolume)}
                        title={char.sampleCaption}
                      >
                        <Volume2 size={14} /> Amostra Real
                      </button>

                      {hasApiKey && (
                        <button
                          type="button"
                          className="btn-mini btn-mini-accent"
                          onClick={() => {
                            const saved = handleSave();
                            setActiveChar(char.id);
                            onTestRealCharacter(char.id, saved);
                          }}
                        >
                          <Volume2 size={14} /> Testar nº 44
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 2. Chave gratuita da Fish Audio */}
          <section className="config-section">
            <h3 className="config-section-title">
              <KeyRound size={18} /> 2. Conectar Chave Gratuita da Fish Audio (30 segundos)
            </h3>
            <p className="config-help">
              Para sintetizar qualquer bolinha ao vivo com a voz real do personagem, crie uma conta
              grátis na Fish Audio, gere uma <strong>API Key</strong> e cole abaixo (ela fica salva
              apenas no seu navegador local):
            </p>

            <div className="fish-key-steps">
              <a
                className="btn btn-secondary btn-sm"
                href="https://fish.audio/app/api-keys"
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink size={15} /> Abrir fish.audio/app/api-keys
              </a>
              <span className="voice-tip-note">
                Dica: use o plano <strong>s3-pro-free</strong> (grátis) e cada número já cantado
                fica salvo no cache do navegador para não gastar créditos ao repetir!
              </span>
            </div>

            <div className="form-row-two">
              <label className="form-field">
                <span>Sua API Key da Fish Audio</span>
                <input
                  type="password"
                  placeholder="Cole sua chave da Fish Audio aqui..."
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                />
              </label>

              <label className="form-field">
                <span>Motor da API</span>
                <select
                  value={modelTier}
                  onChange={(e) => setModelTier(e.target.value as FishAudioConfig['model'])}
                >
                  <option value="s3-pro-free">s3-pro-free (Tier Gratuito)</option>
                  <option value="s2.1-pro-free">s2.1-pro-free (Gratuito Alternativo)</option>
                  <option value="s3-pro">s3-pro (Qualidade Máxima / Créditos)</option>
                  <option value="s2.1-pro">s2.1-pro (Alternativo / Créditos)</option>
                </select>
              </label>
            </div>

            {playbackStatus?.state === 'generating' && (
              <div className="neural-progress-box">
                <div className="neural-progress-text">{playbackStatus.message}</div>
              </div>
            )}

            {playbackStatus?.state === 'success' && playbackStatus.message && (
              <div className="neural-progress-box">
                <div className="neural-progress-text">✅ {playbackStatus.message}</div>
              </div>
            )}

            {playbackStatus?.state === 'error' && playbackStatus.message && (
              <div className="warning-banner recorder-error">
                <AlertCircle size={18} />
                <span>{playbackStatus.message}</span>
              </div>
            )}

            <div className="voice-test-row">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!hasApiKey || playbackStatus?.state === 'generating'}
                onClick={() => {
                  const saved = handleSave();
                  onTestRealCharacter(activeChar, saved);
                }}
              >
                <Volume2 size={18} />
                Salvar e Testar &quot;Número 44&quot; com {activeModelObj.emoji}{' '}
                {activeModelObj.shortName}
              </button>
            </div>
          </section>

          {/* 3. Buscar outras versões ou outros personagens brasileiros no catálogo Fish Audio */}
          <section className="config-section">
            <h3 className="config-section-title">
              <Search size={18} /> 3. Trocar versão ou buscar outro personagem brasileiro (opcional)
            </h3>
            <p className="config-help">
              Quer experimentar outra dublagem do Mickey, Pateta, Pato Donald ou até Chaves / Silvio
              Santos? Busque na biblioteca brasileira da Fish Audio e atribua ao botão{' '}
              <strong>
                {activeModelObj.emoji} {activeModelObj.shortName}
              </strong>
              :
            </p>

            <div className="voice-quick-row">
              <input
                type="text"
                className="voice-quick-select"
                placeholder="Ex.: mickey, pateta, pato donald, chaves, silvio santos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleSearch();
                }}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={isSearching || !searchQuery.trim()}
                onClick={() => void handleSearch()}
              >
                <Search size={15} /> {isSearching ? 'Buscando...' : 'Buscar'}
              </button>
            </div>

            {searchError && <div className="neural-error-note">{searchError}</div>}

            {searchResults.length > 0 && (
              <div className="fish-search-list">
                {searchResults.map((item) => (
                  <div key={item.id} className="fish-search-item">
                    <div>
                      <strong>{item.title}</strong>
                      <small>
                        {item.taskCount.toLocaleString('pt-BR')} usos ·{' '}
                        {item.description.slice(0, 72) || item.id}
                      </small>
                    </div>
                    <div className="voice-choice-actions">
                      {item.sampleAudioUrl && (
                        <button
                          type="button"
                          className="btn-mini"
                          onClick={() =>
                            void fishAudio.playSampleUrl(item.sampleAudioUrl!, speechVolume)
                          }
                        >
                          <Volume2 size={14} /> Amostra
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-mini btn-mini-accent"
                        onClick={() => {
                          const nextOverrides = { ...overrides, [activeChar]: item.id };
                          setOverrides(nextOverrides);
                          onSaveFishConfig({
                            apiKey: apiKeyInput.trim(),
                            model: modelTier,
                            referenceOverrides: nextOverrides,
                          });
                        }}
                      >
                        Usar em {activeModelObj.shortName}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="modal-footer">
          <div className="modal-footer-summary">
            {hasApiKey ? (
              <span className="status-ok-inline">
                <CheckCircle2 size={15} /> Chave Fish Audio configurada localmente
              </span>
            ) : (
              <span>Cole sua chave gratuita acima para cantar com os personagens reais</span>
            )}
          </div>
          <div className="modal-footer-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Fechar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!hasApiKey}
              onClick={() => {
                handleSave();
                onActivateCharacter(activeChar);
                onClose();
              }}
            >
              <CheckCircle2 size={18} />
              Usar {activeModelObj.emoji} {activeModelObj.shortName} Agora
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
