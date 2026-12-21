import { CELESTIAL_BODIES } from '../content/celestialBodies'
import { MAX_CAMPS, MIN_CAMPS } from '../content/matchPresets'
import { BOT_DIFFICULTIES } from '../content/netRules'
import { useI18n } from '../i18n/language'
import type { LobbySettings } from '../shared/lobby'
import { ChoiceGroup } from './ChoiceGroup'

interface LobbyGameTabProps {
  settings: LobbySettings
  editable: boolean
  onConfigure(changes: Partial<LobbySettings>): void
}

const DURATIONS = [5, 10, 20, 40] as const
const CAMP_OPTIONS = Array.from({ length: MAX_CAMPS - MIN_CAMPS + 1 }, (_, index) => MIN_CAMPS + index)
const MAX_SEED = 2 ** 32

export const LobbyGameTab = ({ settings, editable, onConfigure }: LobbyGameTabProps) => {
  const { t } = useI18n()
  return (
    <div className="settings">
      <ChoiceGroup
        label={t.lobby.game.body}
        value={settings.bodyId}
        disabled={!editable}
        options={CELESTIAL_BODIES.map(({ id }) => ({ value: id as string, label: t.bodies[id] }))}
        onPick={(bodyId) => onConfigure({ bodyId })}
      />
      <label className="stat">
        <span className="label">{t.lobby.game.seed}</span>
        <div className="row">
          <input
            className="field mono"
            type="number"
            min={0}
            max={MAX_SEED - 1}
            value={settings.seed}
            disabled={!editable}
            onChange={(event) => onConfigure({ seed: Number(event.target.value) })}
          />
          <button className="chip" disabled={!editable} onClick={() => onConfigure({ seed: Math.floor(Math.random() * MAX_SEED) })}>
            {t.lobby.game.newSeed}
          </button>
        </div>
      </label>
      <ChoiceGroup
        label={t.lobby.game.duration}
        value={settings.duration}
        disabled={!editable}
        options={DURATIONS.map((value) => ({ value, label: `${value} ${t.lobby.game.minutes}` }))}
        onPick={(duration) => onConfigure({ duration })}
      />
      <ChoiceGroup
        label={t.lobby.game.maxCamps}
        value={settings.maxCamps}
        disabled={!editable}
        options={CAMP_OPTIONS.map((value) => ({ value, label: String(value) }))}
        onPick={(maxCamps) => onConfigure({ maxCamps })}
      />
      <ChoiceGroup
        label={t.lobby.game.botDifficulty}
        value={settings.botDifficulty}
        disabled={!editable}
        options={BOT_DIFFICULTIES.map((value) => ({ value, label: t.lobby.difficulty[value] }))}
        onPick={(botDifficulty) => onConfigure({ botDifficulty })}
      />
      <ChoiceGroup
        label={t.lobby.game.botsOnly}
        value={settings.botsOnly ? 'bots' : 'all'}
        disabled={!editable}
        options={[
          { value: 'all', label: t.lobby.game.humansAndBots },
          { value: 'bots', label: t.lobby.game.onlyBots },
        ]}
        onPick={(who) => onConfigure({ botsOnly: who === 'bots' })}
      />
      {!editable && <p className="hint">{t.lobby.game.hostOnly}</p>}
    </div>
  )
}
