import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/language'
import { BuildMenu } from './BuildMenu'
import type { HudProps } from './Hud'
import { SelectionContent } from './SelectionContent'
import { usePersistentFlag } from './usePersistentFlag'

type Tab = 'selection' | 'build'

export const BottomSheet = (props: HudProps) => {
  const { camp, selectedUnits, selectedBuilding, placing } = props
  const { t } = useI18n()
  const [collapsed, toggle] = usePersistentFlag('collapsed.sheet')
  const [chosen, setChosen] = useState<Tab>('build')
  const selectionKey = selectedBuilding ? `building-${selectedBuilding.id}` : selectedUnits.length > 0 ? 'units' : ''
  useEffect(() => setChosen(selectionKey ? 'selection' : 'build'), [selectionKey])

  const tab = camp ? chosen : 'selection'
  // Placing a building needs the map, so the sheet folds out of the way.
  const open = !collapsed && !placing
  const select = (next: Tab) => {
    if (next === tab || collapsed) toggle()
    setChosen(next)
  }
  const tabs: { id: Tab; label: string }[] = [
    { id: 'selection', label: t.hud.selection.title },
    ...(camp ? [{ id: 'build' as const, label: t.hud.build.title }] : []),
  ]
  return (
    <div className="panel bottom-sheet">
      <div className="tabs" role="tablist">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-expanded={tab === id && open}
            className={tab === id ? 'tab active' : 'tab'}
            onClick={() => select(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="sheet-body" hidden={!open}>
        {tab === 'build' && camp ? (
          <BuildMenu
            ore={camp.ore}
            crystal={camp.crystal}
            factionId={camp.factionId}
            tier={camp.tier}
            placing={placing}
            onBuild={props.onBuild}
            onCancel={props.onCancelPlacement}
          />
        ) : (
          <SelectionContent {...props} />
        )}
      </div>
    </div>
  )
}
