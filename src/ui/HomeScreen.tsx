import { fill } from '../i18n/format'
import { useI18n } from '../i18n/language'
import type { ReplayRecord } from '../shared/replay'
import { AudioControls } from './AudioControls'
import { JoinForm } from './JoinForm'
import { LanguageSwitcher } from './LanguageSwitcher'
import { NameField } from './NameField'
import { ReplayList } from './ReplayList'

interface HomeScreenProps {
  name: string
  invalidJoin: boolean
  resumable: { code: string } | null
  onNameChange(name: string): void
  onCreate(): void
  onJoin(input: string): void
  onResume(): void
  replays?: ReplayRecord[]
  onPlayReplay?(record: ReplayRecord): void
  onDeleteReplay?(id: string): void
}

export const HomeScreen = ({
  name,
  invalidJoin,
  resumable,
  onNameChange,
  onCreate,
  onJoin,
  onResume,
  replays = [],
  onPlayReplay,
  onDeleteReplay,
}: HomeScreenProps) => {
  const { t } = useI18n()
  return (
    <main className="home">
      <section className="panel home-card">
        <div className="home-head">
          <h1>{t.title}</h1>
          <LanguageSwitcher />
        </div>
        <p className="hint">{t.home.tagline}</p>
        <NameField value={name} onChange={onNameChange} />
        <button className="action primary" onClick={onCreate}>
          {t.home.create}
        </button>
        {resumable && (
          <div className="stat">
            <button className="action" onClick={onResume}>
              {t.home.resume}
            </button>
            <span className="hint">{fill(t.home.resumeHint, { code: resumable.code })}</span>
          </div>
        )}
        <JoinForm invalid={invalidJoin} onJoin={onJoin} />
        <p className="hint">{t.home.qrHint}</p>
        <ReplayList replays={replays} onPlay={(record) => onPlayReplay?.(record)} onDelete={(id) => onDeleteReplay?.(id)} />
        <AudioControls />
      </section>
    </main>
  )
}
