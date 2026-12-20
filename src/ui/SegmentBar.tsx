interface SegmentBarProps {
  value: number
  total: number
  segments?: number
}

export const SegmentBar = ({ value, total, segments = 10 }: SegmentBarProps) => {
  const filled = total <= 0 ? 0 : Math.min(segments, Math.round((value / total) * segments))
  return (
    <div className="segments" aria-hidden="true">
      {Array.from({ length: segments }, (_, i) => (
        <span key={i} className={i < filled ? 'segment on' : 'segment'} />
      ))}
    </div>
  )
}
