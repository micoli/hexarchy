import { type ReactNode, useEffect, useMemo, useRef } from 'react'
import { MATCH_PRESETS } from '../content/matchPresets'
import { type GameSession, startGameSession } from '../game/gameSession'
import { useHudStore } from '../game/hudStore'
import { selfPlayerOf, useSessionStore } from '../game/sessionStore'
import type { Connection } from '../net/connect'
import type { RoomState } from '../shared/lobby'
import { generateMatchWorld } from '../sim/matchWorld'
import { createSimulation } from '../sim/simulation'
import { Hud } from './Hud'
import { SelectionBox } from './SelectionBox'

interface GameScreenProps {
  connection: Connection
  room: RoomState
  menu?: ReactNode
  social?: ReactNode
}

// The map depends on the settings and on how many Camps start, so it changes when the Lobby does.
const previewCamps = (room: RoomState) =>
  room.phase === 'playing' ? room.campCount : Math.max(2, room.players.filter((player) => player.role === 'player').length)

export const GameScreen = ({ connection, room, menu, social }: GameScreenProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sessionRef = useRef<GameSession | null>(null)
  const { selectionRect, ...hud } = useHudStore()
  const { seed, bodyId, duration } = room.settings
  const camps = previewCamps(room)
  const mapKey = `${seed}:${bodyId}:${duration}:${camps}`

  const match = useMemo(() => {
    const world = generateMatchWorld({ seed, bodyId, duration }, camps)
    const preview = createSimulation({ world, preset: MATCH_PRESETS[duration] }).snapshot()
    return { world, preview }
  }, [seed, bodyId, duration, camps])

  useEffect(() => {
    const { session } = connection
    const getCamp = () => {
      const { room: current, selfId } = useSessionStore.getState()
      return selfPlayerOf(current, selfId)?.camp ?? null
    }
    const game = startGameSession(canvasRef.current!, {
      world: match.world,
      settings: { ...room.settings },
      preview: match.preview,
      getCamp,
      isWatching: () => {
        const { room: current, selfId } = useSessionStore.getState()
        const self = selfPlayerOf(current, selfId)
        return self?.role === 'spectator' || self?.eliminated === true
      },
      sendOrder: (order) => session.sendOrder(order),
      sendPing: (tile) => session.act({ kind: 'ping', tile }),
    })
    sessionRef.current = game
    game.applyRoom(useSessionStore.getState().room ?? room)
    return () => game.dispose()
    // The session restarts with the map only; the room itself is pushed below.
  }, [mapKey])

  useEffect(() => sessionRef.current?.applyRoom(room), [room])

  return (
    <>
      <canvas key={mapKey} ref={canvasRef} />
      <SelectionBox rect={selectionRect} />
      {room.phase === 'playing' && (
        <Hud
          {...hud}
          menu={menu}
          social={social}
          onRotate={(direction) => sessionRef.current?.rotate(direction)}
          onBuild={(building) => sessionRef.current?.startPlacement(building)}
          onCancelPlacement={() => sessionRef.current?.cancelPlacement()}
          onProduce={(unit) => sessionRef.current?.produce(unit)}
          onResearch={() => sessionRef.current?.research()}
          onStop={() => sessionRef.current?.stop()}
          onStance={(stance) => sessionRef.current?.setStance(stance)}
          onAttackMove={() => sessionRef.current?.armAttackMove()}
          onAbility={(slot) => sessionRef.current?.armAbility(slot)}
          onBurrow={(burrowed) => sessionRef.current?.burrow(burrowed)}
          onFocus={(tile) => sessionRef.current?.focus(tile)}
          onLasso={() => sessionRef.current?.armLasso()}
          onSelectArmy={() => sessionRef.current?.selectArmy()}
          onPing={() => sessionRef.current?.armPing()}
          onCancel={() => sessionRef.current?.cancelModes()}
        />
      )}
    </>
  )
}
