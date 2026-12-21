import { useEffect, useRef } from 'react'
import { TERRAINS } from '../content/terrains'
import type { MinimapData } from '../game/hudStore'
import { useI18n } from '../i18n/language'
import type { Axial } from '../shared/hex'
import { type HexMap, tileAt } from '../shared/hexMap'
import { CollapsiblePanel } from './CollapsiblePanel'

interface MinimapProps {
  map: HexMap | null
  data: MinimapData | null
  campColors: number[]
  onFocus(tile: Axial): void
}

const SIZE = 168
const HAZARD_COLORS = { alert: '#ffb347', active: '#ff6a2b' }

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`

// One square cell per Case; odd rows shift by half a cell like the hex layout.
const cellOf = (map: HexMap) => SIZE / (map.width + 0.5)
const positionOf = (map: HexMap, tile: Axial) => {
  const col = tile.q + (tile.r - (tile.r & 1)) / 2
  return { x: (col + ((tile.r & 1) !== 0 ? 0.5 : 0) + 0.5) * cellOf(map), y: (tile.r + 0.5) * (SIZE / map.height) }
}

export const Minimap = ({ map, data, campColors, onFocus }: MinimapProps) => {
  const { t } = useI18n()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context || !map) return
    const cell = cellOf(map)
    const rowHeight = SIZE / map.height
    context.clearRect(0, 0, SIZE, SIZE)
    for (let index = 0; index < map.terrains.length; index++) {
      const tile = tileAt(map, index)
      const { x, y } = positionOf(map, tile)
      const seen = data?.visible ? data.visible[index] === 1 : true
      const known = data?.explored ? data.explored[index] === 1 : true
      context.globalAlpha = seen ? 1 : known ? 0.4 : 0.06
      context.fillStyle = css(TERRAINS[map.terrains[index]!]!.color)
      context.fillRect(x - cell / 2, y - rowHeight / 2, cell + 0.6, rowHeight + 0.6)
    }
    context.globalAlpha = 1
    for (const hazard of data?.hazards ?? []) {
      const { x, y } = positionOf(map, hazard.tile)
      context.strokeStyle = HAZARD_COLORS[hazard.phase]
      context.lineWidth = 1.5
      context.beginPath()
      context.arc(x, y, (hazard.radius + 0.5) * cell, 0, Math.PI * 2)
      context.stroke()
    }
    context.fillStyle = '#b48cff'
    for (const tile of data?.deposits ?? []) {
      const { x, y } = positionOf(map, tile)
      context.fillRect(x - 1, y - 1, 2, 2)
    }
    for (const dot of data?.dots ?? []) {
      const { x, y } = positionOf(map, dot.tile)
      context.fillStyle = css(campColors[dot.camp] ?? 0xffffff)
      const size = dot.building ? 5 : 3
      context.fillRect(x - size / 2, y - size / 2, size, size)
    }
  }, [map, data, campColors])

  const onClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!map) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * SIZE
    const y = ((event.clientY - rect.top) / rect.height) * SIZE
    let best: Axial | null = null
    let bestDistance = Number.POSITIVE_INFINITY
    for (let index = 0; index < map.terrains.length; index++) {
      const tile = tileAt(map, index)
      const at = positionOf(map, tile)
      const distance = Math.hypot(at.x - x, at.y - y)
      if (distance < bestDistance) {
        bestDistance = distance
        best = tile
      }
    }
    if (best) onFocus(best)
  }

  return (
    <CollapsiblePanel className="minimap" title={t.hud.minimap.title} storageKey="minimap">
      <canvas ref={canvasRef} width={SIZE} height={SIZE} onClick={onClick} />
    </CollapsiblePanel>
  )
}
