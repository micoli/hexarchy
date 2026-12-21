import type { ReactNode } from 'react'
import { useI18n } from '../i18n/language'
import { AudioControls } from './AudioControls'
import { LanguageSwitcher } from './LanguageSwitcher'
import { usePersistentFlag } from './usePersistentFlag'

interface TitleCardProps {
  menu?: ReactNode
  bodyName: string
  seed: number
  onRotate(direction: 1 | -1): void
}

export const TitleCard = ({ menu, bodyName, seed, onRotate }: TitleCardProps) => {
  const { t } = useI18n()
  const [collapsed, toggle] = usePersistentFlag('collapsed.title')
  return (
    <header className="panel meta">
      <div className="meta-head">
        {menu}
        <h1>{t.title}</h1>
        <button
          type="button"
          className="chip collapse-toggle"
          aria-expanded={!collapsed}
          aria-label={`${collapsed ? t.hud.expand : t.hud.collapse} : ${t.title}`}
          onClick={toggle}
        >
          {collapsed ? '▸' : '▾'}
        </button>
      </div>
      {!collapsed && (
        <>
          <span className="label">{t.hud.body}</span>
          <span className="value">{bodyName}</span>
          <span className="label">{t.hud.seed}</span>
          <span className="value">{seed}</span>
          <div className="actions">
            <button type="button" className="chip" aria-label={t.hud.rotateLeft} onClick={() => onRotate(-1)}>
              ⟲
            </button>
            <button type="button" className="chip" aria-label={t.hud.rotateRight} onClick={() => onRotate(1)}>
              ⟳
            </button>
            <LanguageSwitcher />
            <AudioControls />
          </div>
        </>
      )}
    </header>
  )
}
