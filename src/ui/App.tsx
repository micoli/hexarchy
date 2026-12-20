import { useSessionStore } from '../game/sessionStore'
import { HomePage } from './HomePage'
import { MatchScreen } from './MatchScreen'

export const App = () => {
  const connection = useSessionStore((state) => state.connection)
  return connection ? <MatchScreen connection={connection} /> : <HomePage />
}
