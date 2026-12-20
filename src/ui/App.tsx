import { useReplayStore } from '../game/replayStore'
import { useSessionStore } from '../game/sessionStore'
import { HomePage } from './HomePage'
import { MatchScreen } from './MatchScreen'
import { ReplayScreen } from './ReplayScreen'

export const App = () => {
  const connection = useSessionStore((state) => state.connection)
  const replay = useReplayStore((state) => state.record)
  if (replay) return <ReplayScreen record={replay} />
  return connection ? <MatchScreen connection={connection} /> : <HomePage />
}
