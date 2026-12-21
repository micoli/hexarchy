import { useEffect, useRef, useState } from 'react'
import { CAMP_COLORS } from '../content/campColors'
import { DEFAULT_BOT_DIFFICULTY } from '../content/netRules'
import { type GameSession, startGameSession } from '../game/gameSession'
import { useHudStore } from '../game/hudStore'
import { type ReplayPlayer, type ReplayStatus, startReplayPlayer } from '../game/replayPlayer'
import { closeReplay } from '../game/replayStore'
import type { ReplayRecord } from '../shared/replay'
import { generateMatchWorld } from '../sim/matchWorld'
import { InspectPanel } from './InspectPanel'
import { Minimap } from './Minimap'
import { ReplayBar } from './ReplayBar'
import { SelectionBox } from './SelectionBox'

const noop = () => {}

export const ReplayScreen = ({ record }: { record: ReplayRecord }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const playerRef = useRef<ReplayPlayer | null>(null)
  const sessionRef = useRef<GameSession | null>(null)
  const [status, setStatus] = useState<ReplayStatus>({
    tick: 0,
    endTick: record.endTick,
    speed: 1,
    paused: false,
    finished: false,
    integrity: 'pending',
  })
  const { map, minimap, campColors, selectedUnits, selectedBuilding, selectionRect } = useHudStore()

  useEffect(() => {
    const world = generateMatchWorld({ seed: record.seed, bodyId: record.bodyId, duration: record.duration }, record.camps.length)
    const player = startReplayPlayer(record, setStatus)
    const session = startGameSession(canvasRef.current!, {
      world,
      settings: {
        seed: record.seed,
        bodyId: record.bodyId,
        duration: record.duration,
        maxCamps: record.camps.length,
        botDifficulty: DEFAULT_BOT_DIFFICULTY,
        botsOnly: false,
      },
      preview: player.preview,
      getCamp: () => null,
      isWatching: () => true,
      inspect: true,
      sendOrder: noop,
      sendPing: noop,
    })
    session.applyRoom({
      phase: 'playing',
      settings: {
        seed: record.seed,
        bodyId: record.bodyId,
        duration: record.duration,
        maxCamps: record.camps.length,
        botDifficulty: DEFAULT_BOT_DIFFICULTY,
        botsOnly: false,
      },
      campCount: record.camps.length,
      chat: [],
      pings: [],
      players: record.camps.map((camp, index) => ({
        id: `camp-${index}`,
        name: camp.name,
        isBot: camp.bot !== null,
        isHost: false,
        role: 'player',
        factionId: camp.factionId,
        colorIndex: camp.colorIndex % CAMP_COLORS.length,
        ready: true,
        presence: 'connected',
        controller: camp.bot ? 'bot' : 'human',
        camp: index,
        eliminated: false,
      })),
    })
    playerRef.current = player
    sessionRef.current = session
    return () => {
      player.dispose()
      session.dispose()
    }
  }, [record])

  return (
    <main className="game">
      <canvas ref={canvasRef} />
      <SelectionBox rect={selectionRect} />
      <div className="hud">
        <div className="top-row">
          <ReplayBar
            status={status}
            onSpeed={(speed) => playerRef.current?.setSpeed(speed)}
            onTogglePause={() => playerRef.current?.togglePause()}
            onExit={closeReplay}
          />
        </div>
        <div className="bottom-row">
          {selectedUnits.length > 0 || selectedBuilding ? (
            <InspectPanel
              units={selectedUnits}
              building={selectedBuilding}
              campNames={record.camps.map((camp) => camp.name)}
              campColors={campColors}
            />
          ) : (
            <span />
          )}
          <div className="side-column">
            <Minimap map={map} data={minimap} campColors={campColors} onFocus={(tile) => sessionRef.current?.focus(tile)} />
          </div>
        </div>
      </div>
    </main>
  )
}
