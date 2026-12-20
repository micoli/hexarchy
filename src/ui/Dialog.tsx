import type { ReactNode } from 'react'

interface DialogProps {
  title: string
  children: ReactNode
  closeLabel: string
  onClose(): void
}

export const Dialog = ({ title, children, closeLabel, onClose }: DialogProps) => (
  <div className="dialog-backdrop">
    <section className="panel dialog" role="dialog" aria-label={title}>
      <h2>{title}</h2>
      {children}
      <div className="actions">
        <button className="chip" onClick={onClose}>
          {closeLabel}
        </button>
      </div>
    </section>
  </div>
)
