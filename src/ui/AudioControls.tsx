import { setAudioPreferences, useAudioStore } from '../audio/player'
import { useI18n } from '../i18n/language'

export const AudioControls = () => {
  const { t } = useI18n()
  const { volume, muted } = useAudioStore()
  return (
    <div className="audio-controls">
      <button className={muted ? 'chip active' : 'chip'} aria-pressed={muted} onClick={() => setAudioPreferences({ muted: !muted })}>
        {muted ? t.audio.unmute : t.audio.mute}
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(volume * 100)}
        aria-label={t.audio.volume}
        onChange={(event) => setAudioPreferences({ volume: Number(event.target.value) / 100 })}
      />
    </div>
  )
}
