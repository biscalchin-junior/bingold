import React from 'react';
import { Mic, Volume2, Sparkles, Radio, KeyRound } from 'lucide-react';
import {
  CHARACTER_VOICE_MODELS,
  NEURAL_VOICES,
  VOICE_PROFILES,
  applyVoiceProfile,
  type CharacterPlaybackStatus,
  type CharacterVoiceId,
  type NeuralDownloadProgress,
  type NeuralVoiceId,
  type RecordedCoverage,
  type SpeechSettings,
  type VoiceProfileId,
} from '../engine';

interface VoicePickerStripProps {
  speechSettings: SpeechSettings;
  systemVoices: SpeechSynthesisVoice[];
  storedNeuralVoices: NeuralVoiceId[];
  neuralProgress: NeuralDownloadProgress | null;
  recordedCoverage: RecordedCoverage;
  hasFishApiKey: boolean;
  characterStatus: CharacterPlaybackStatus | null;
  onChangeSpeechSettings: (next: SpeechSettings) => void;
  onPreviewSettings: (next: SpeechSettings) => void;
  onOpenRecorder: () => void;
  onOpenCharacterModal: (characterId?: CharacterVoiceId) => void;
}

/**
 * Seletor rápido de voz direto na tela principal do operador (somente vozes brasileiras pt-BR):
 * - Personagens Reais (Mickey, Pateta e Pato Donald via Fish Audio)
 * - Minha Voz Gravada
 * - Vozes Neurais IA Brasileiras (Faber e Edresson)
 * - 6 Perfis de Locutor + vozes brasileiras do computador
 */
export const VoicePickerStrip: React.FC<VoicePickerStripProps> = ({
  speechSettings,
  systemVoices,
  storedNeuralVoices,
  neuralProgress,
  recordedCoverage,
  hasFishApiKey,
  characterStatus,
  onChangeSpeechSettings,
  onPreviewSettings,
  onOpenRecorder,
  onOpenCharacterModal,
}) => {
  const storedSet = new Set(storedNeuralVoices);

  const currentValue =
    speechSettings.voiceSource === 'character'
      ? `character::${speechSettings.characterVoiceId}`
      : speechSettings.voiceSource === 'recorded'
        ? 'recorded::mine'
        : speechSettings.voiceSource === 'neural'
          ? `neural::${speechSettings.neuralVoiceId}`
          : speechSettings.voiceSource === 'system' && speechSettings.voiceURI
            ? `system::${speechSettings.voiceURI}`
            : `profile::${speechSettings.profileId}`;

  const handleSelectChange = (encoded: string) => {
    const [kind, ...rest] = encoded.split('::');
    const id = rest.join('::');

    if (kind === 'character') {
      const charId = id as CharacterVoiceId;
      if (!hasFishApiKey) {
        onOpenCharacterModal(charId);
        return;
      }
      const next: SpeechSettings = {
        ...speechSettings,
        enabled: true,
        voiceSource: 'character',
        characterVoiceId: charId,
      };
      onChangeSpeechSettings(next);
      return;
    }

    if (kind === 'recorded') {
      const next: SpeechSettings = {
        ...speechSettings,
        enabled: true,
        voiceSource: 'recorded',
      };
      onChangeSpeechSettings(next);
      if (recordedCoverage.coveredCount === 0) {
        onOpenRecorder();
      }
      return;
    }

    if (kind === 'neural') {
      const next: SpeechSettings = {
        ...speechSettings,
        enabled: true,
        voiceSource: 'neural',
        neuralVoiceId: id as NeuralVoiceId,
      };
      onChangeSpeechSettings(next);
      return;
    }

    if (kind === 'profile') {
      const next = applyVoiceProfile(
        { ...speechSettings, enabled: true },
        id as VoiceProfileId
      );
      onChangeSpeechSettings(next);
      return;
    }

    if (kind === 'system') {
      const next: SpeechSettings = {
        ...speechSettings,
        enabled: true,
        voiceSource: 'system',
        voiceURI: id,
      };
      onChangeSpeechSettings(next);
    }
  };

  const handleCharacterButton = (charId: CharacterVoiceId) => {
    if (!hasFishApiKey) {
      onOpenCharacterModal(charId);
      return;
    }
    const next: SpeechSettings = {
      ...speechSettings,
      enabled: true,
      voiceSource: 'character',
      characterVoiceId: charId,
    };
    onChangeSpeechSettings(next);
  };

  const isBusyNeural =
    speechSettings.voiceSource === 'neural' &&
    neuralProgress &&
    neuralProgress.voiceId === speechSettings.neuralVoiceId &&
    (neuralProgress.status === 'downloading' || neuralProgress.status === 'synthesizing');

  return (
    <div className="voice-quick-strip">
      <div className="voice-quick-header">
        <span className="pause-strip-title">
          <Mic size={15} /> Voz do locutor (PT-BR):
        </span>
        {speechSettings.voiceSource === 'character' && (
          <span className="character-pill-tag">
            <Sparkles size={12} /> Voz Real Personagem
          </span>
        )}
        {speechSettings.voiceSource === 'recorded' && (
          <span className="recorded-pill-tag">
            <Radio size={12} /> Minha Voz ({recordedCoverage.percent}%)
          </span>
        )}
        {speechSettings.voiceSource === 'neural' && (
          <span className="neural-pill-tag">
            <Sparkles size={12} /> Voz IA
          </span>
        )}
      </div>

      <div className="voice-quick-row voice-quick-row-3">
        <select
          className="voice-quick-select"
          aria-label="Escolher voz do locutor"
          value={currentValue}
          onChange={(e) => handleSelectChange(e.target.value)}
        >
          <optgroup label="🎬 Personagens Reais (Dublagem BR — Fish Audio)">
            {CHARACTER_VOICE_MODELS.map((c) => (
              <option key={c.id} value={`character::${c.id}`}>
                {c.emoji} {c.name} {hasFishApiKey ? '✓ Pronta' : '(configurar chave grátis)'}
              </option>
            ))}
          </optgroup>

          <optgroup label="🎤 Minha Voz Gravada">
            <option value="recorded::mine">
              {recordedCoverage.coveredCount > 0
                ? `Minha Voz Gravada (${recordedCoverage.coveredCount}/${recordedCoverage.totalInRange} bolinhas)`
                : 'Minha Voz Gravada (clique em Gravar Voz)'}
            </option>
          </optgroup>

          <optgroup label="✨ Vozes Neurais IA Brasileiras (Offline após 1ª vez)">
            {NEURAL_VOICES.map((v) => (
              <option key={v.id} value={`neural::${v.id}`}>
                {v.name} {storedSet.has(v.id) ? '✓ Offline' : `(~${v.approxSizeMb} MB 1ª vez)`}
              </option>
            ))}
          </optgroup>

          <optgroup label="🎭 Perfis de Locutor Brasileiros (Instantâneos)">
            {VOICE_PROFILES.map((p) => (
              <option key={p.id} value={`profile::${p.id}`}>
                {p.name}
              </option>
            ))}
          </optgroup>

          {systemVoices.length > 0 && (
            <optgroup label="🇧🇷 Vozes Brasileiras no Computador">
              {systemVoices.map((v) => (
                <option key={v.voiceURI} value={`system::${v.voiceURI}`}>
                  {v.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>

        <button
          type="button"
          className="btn-voice-record"
          onClick={onOpenRecorder}
          title="Gravar sua própria voz pelo microfone para cantar as bolinhas"
        >
          <Mic size={16} />
          <span>Gravar Voz</span>
        </button>

        <button
          type="button"
          className="btn-voice-test"
          onClick={() => onPreviewSettings({ ...speechSettings, enabled: true })}
          title="Ouvir uma amostra com a voz selecionada"
        >
          <Volume2 size={16} />
          <span>Ouvir</span>
        </button>
      </div>

      {/* Atalho direto para vozes reais de Mickey, Pateta e Pato Donald */}
      <div className="character-effects-box">
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={speechSettings.silvioBordoes}
            onChange={(e) =>
              onChangeSpeechSettings({ ...speechSettings, silvioBordoes: e.target.checked })
            }
          />
          <span>🎤 Bordões do Silvio Santos no sorteio</span>
        </label>

        <div className="character-effects-header">
          <span className="character-effects-label">
            Vozes reais de personagens (Dublagem BR):
          </span>
          <button
            type="button"
            className="link-refresh-btn"
            onClick={() => onOpenCharacterModal(speechSettings.characterVoiceId)}
            title="Ouvir amostras reais e configurar chave gratuita da Fish Audio"
          >
            <KeyRound size={12} /> {hasFishApiKey ? 'Configurar / Trocar' : 'Ouvir amostras e ativar'}
          </button>
        </div>

        <div className="character-pills-grid" role="group" aria-label="Personagens em Português do Brasil">
          {CHARACTER_VOICE_MODELS.map((char) => {
            const active =
              speechSettings.voiceSource === 'character' &&
              speechSettings.characterVoiceId === char.id;
            return (
              <button
                key={char.id}
                type="button"
                className={`character-pill ${active ? 'is-active' : ''}`}
                onClick={() => handleCharacterButton(char.id)}
                title={char.description}
              >
                <span aria-hidden="true">{char.emoji}</span>
                <span>{char.shortName}</span>
              </button>
            );
          })}
          <button
            type="button"
            className={`character-pill ${speechSettings.voiceSource !== 'character' ? 'is-active' : ''}`}
            onClick={() =>
              onChangeSpeechSettings({
                ...speechSettings,
                voiceSource: 'profile',
              })
            }
            title="Voltar para voz normal de locutor"
          >
            <span aria-hidden="true">🎙️</span>
            <span>Normal</span>
          </button>
        </div>

        {speechSettings.voiceSource === 'character' &&
          characterStatus?.state === 'generating' && (
            <div className="neural-progress-box">
              <div className="neural-progress-text">{characterStatus.message}</div>
            </div>
          )}

        {speechSettings.voiceSource === 'character' &&
          characterStatus?.state === 'error' &&
          characterStatus.message && (
            <div className="neural-error-note">{characterStatus.message}</div>
          )}
      </div>

      {isBusyNeural && neuralProgress && (
        <div className="neural-progress-box" role="status" aria-live="polite">
          <div className="neural-progress-text">
            {neuralProgress.message ?? 'Carregando voz neural...'}
          </div>
          <div className="repeat-progress-track">
            <div
              className="repeat-progress-fill is-speaking"
              style={{ width: `${Math.max(8, neuralProgress.percent)}%` }}
            />
          </div>
        </div>
      )}

      {speechSettings.voiceSource === 'neural' &&
        neuralProgress?.status === 'error' &&
        neuralProgress.voiceId === speechSettings.neuralVoiceId && (
          <div className="neural-error-note">{neuralProgress.message}</div>
        )}
    </div>
  );
};
