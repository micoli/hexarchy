import { useI18n } from '../i18n/language'
import { LOBBY_TABS, type LobbyTab } from './lobbyTabs'

interface LobbyTabBarProps {
  active: LobbyTab
  onSelect(tab: LobbyTab): void
}

export const LobbyTabBar = ({ active, onSelect }: LobbyTabBarProps) => {
  const { t } = useI18n()
  return (
    <div className="tabs" role="tablist">
      {LOBBY_TABS.map((tab) => (
        <button
          key={tab}
          role="tab"
          aria-selected={tab === active}
          className={tab === active ? 'tab active' : 'tab'}
          onClick={() => onSelect(tab)}
        >
          {t.lobby.tabs[tab]}
        </button>
      ))}
    </div>
  )
}
