import React, { useState } from 'react';
import {
  Volume2,
  ExternalLink,
  Search,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  CHARACTER_VOICE_MODELS,
  searchFishModelsPtBr,
  type CharacterPlaybackStatus,
  type CharacterVoiceId,
  type FishAudioConfig,
  type FishAudioEngine,
  type FishSearchModelResult,
} from '../engine';

interface FishAudioSettingsProps {
  selectedCharacterId: CharacterVoiceId;
  fishConfig: FishAudioConfig;
  fishAudio: FishAudioEngine;
  playbackStatus: CharacterPlaybackStatus | null;
  speechVolume: number;
  onSaveFishConfig: (next: FishAudioConfig) => void;
  onTestRealCharacter: (characterId: CharacterVoiceId, configOverride: FishAudioConfig) => void;
}

/** Chave da Fish Audio e troca de versão das vozes dos personagens. */
export const FishAudioSettings: React.FC<FishAudioSettingsProps> = ({
  selectedCharacterId,
  fishConfig,
  fishAudio,
  playbackStatus,
  speechVolume,
  onSaveFishConfig,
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
    setActiveChar(selectedCharacterId);
  }, [selectedCharacterId]);

  React.useEffect(() => {
    setApiKeyInput(fishConfig.apiKey);
    setModelTier(fishConfig.model);
    setOverrides({ ...fishConfig.referenceOverrides });
  }, [fishConfig]);

  const buildDraftConfig = (): FishAudioConfig => ({
    ...fishConfig,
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
    <>
      <label className="form-field">
        <span>Personagem que vai ser testado ou trocado</span>
        <select value={activeChar} onChange={(e) => setActiveChar(e.target.value as CharacterVoiceId)}>
          {CHARACTER_VOICE_MODELS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.emoji} {c.name}
            </option>
          ))}
        </select>
      </label>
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
                Dica: use o plano <strong>s2.1-pro-free</strong> (grátis) e cada número já cantado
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
                  <option value="s2.1-pro-free">s2.1-pro-free (Grátis, rápido)</option>
                  <option value="s3-pro-free">s3-pro-free (Grátis, muito lento)</option>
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
                className="btn btn-primary"
                disabled={!hasApiKey}
                onClick={() => handleSave()}
              >
                <CheckCircle2 size={18} /> Salvar chave
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!hasApiKey || playbackStatus?.state === 'generating'}
                onClick={() => onTestRealCharacter(activeChar, handleSave())}
              >
                <Volume2 size={18} />
                Salvar e testar uma chamada com {activeModelObj.emoji}{' '}
                {activeModelObj.shortName}
              </button>
            </div>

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
                            ...fishConfig,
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
    </>
  );
};
