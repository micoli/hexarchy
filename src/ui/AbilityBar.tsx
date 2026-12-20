import { ABILITIES, type AbilityId } from '../content/abilities'
import { activeAbilitiesOf } from '../content/factions'
import { fill } from '../i18n/format'
import { useI18n } from '../i18n/language'
import { TICK_RATE_HZ } from '../shared/constants'
import { SegmentBar } from './SegmentBar'

interface AbilityBarProps {
  factionId: string
  crystal: number
  tier: number
  // Ticks left before each active Capacité is ready again, by slot.
  cooldowns: number[]
  armed: AbilityId | null
  onArm(slot: number): void
}

export const AbilityBar = ({ factionId, crystal, tier, cooldowns, armed, onArm }: AbilityBarProps) => {
  const { t } = useI18n()
  return (
    <div className="ability-bar">
      <span className="label">{t.hud.abilities.title}</span>
      <div className="actions">
        {activeAbilitiesOf(factionId).map((id, slot) => {
          const def = ABILITIES[id]
          const locked = tier < def.tier
          const cooldown = cooldowns[slot] ?? 0
          const state = locked
            ? fill(t.hud.abilities.locked, { tier: def.tier })
            : cooldown > 0
              ? fill(t.hud.abilities.cooldown, { seconds: Math.ceil(cooldown / TICK_RATE_HZ) })
              : t.hud.abilities.ready
          const usable = !locked && cooldown === 0 && crystal >= def.crystal
          return (
            <button
              key={id}
              className={armed === id ? 'ability active' : 'ability'}
              disabled={!usable && armed !== id}
              title={t.abilities[id].description}
              onClick={() => onArm(slot)}
            >
              <span className="ability-key">{slot + 1}</span>
              <span>{t.abilities[id].name}</span>
              <span className="cost">{fill(t.hud.abilities.cost, { crystal: def.crystal })}</span>
              <span className="hint">{state}</span>
              {cooldown > 0 && <SegmentBar value={def.cooldownTicks - cooldown} total={def.cooldownTicks} segments={10} />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
