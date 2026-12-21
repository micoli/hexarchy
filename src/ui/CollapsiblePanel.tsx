import type { ReactNode } from 'react'
import { useI18n } from '../i18n/language'
import { usePersistentFlag } from './usePersistentFlag'

interface CollapsiblePanelProps {
  title: string
  storageKey: string
  className?: string
  children: ReactNode
}

export const CollapsiblePanel = ({ title, storageKey, className, children }: CollapsiblePanelProps) => {
  const { t } = useI18n()
  const [collapsed, toggle] = usePersistentFlag(`collapsed.${storageKey}`)
  return (
    <section className={['panel', className, collapsed && 'collapsed'].filter(Boolean).join(' ')}>
      <header className={collapsed ? 'panel-head collapsed' : 'panel-head'}>
        <h2>{title}</h2>
        <button
          type="button"
          className="chip collapse-toggle"
          aria-expanded={!collapsed}
          aria-label={`${collapsed ? t.hud.expand : t.hud.collapse} : ${title}`}
          onClick={toggle}
        >
          {collapsed ? '▸' : '▾'}
        </button>
      </header>
      <div hidden={collapsed}>{children}</div>
    </section>
  )
}
