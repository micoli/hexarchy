import { SegmentBar } from './SegmentBar'

interface StatGaugeProps {
  label: string
  value: number
  total: number
  tone?: 'hull' | 'shield'
}

export const StatGauge = ({ label, value, total, tone = 'hull' }: StatGaugeProps) => (
  <div className={`gauge ${tone}`}>
    <span className="label">{label}</span>
    <span className="value">
      {Math.max(0, Math.ceil(value))}/{total}
    </span>
    <SegmentBar value={value} total={total} segments={14} />
  </div>
)
