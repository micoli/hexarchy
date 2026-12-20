import { useEffect, useRef } from 'react'
import { type GameSession, startGameSession } from '../game/gameSession'
import { useHudStore } from '../game/hudStore'
import { resolveWorldConfig } from '../game/sessionConfig'
import { Hud } from './Hud'
import { SelectionBox } from './SelectionBox'

export const GameScreen = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sessionRef = useRef<GameSession | null>(null)
  const { selectionRect, ...hud } = useHudStore()

  useEffect(() => {
    const session = startGameSession(canvasRef.current!, resolveWorldConfig())
    sessionRef.current = session
    return () => session.dispose()
  }, [])

  return (
    <main className="game">
      <canvas ref={canvasRef} />
      <SelectionBox rect={selectionRect} />
      <Hud
        {...hud}
        onRotate={(direction) => sessionRef.current?.rotate(direction)}
        onBuild={(building) => sessionRef.current?.startPlacement(building)}
        onCancelPlacement={() => sessionRef.current?.cancelPlacement()}
        onProduce={(unit) => sessionRef.current?.produce(unit)}
      />
    </main>
  )
}
