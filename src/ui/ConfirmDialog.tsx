import { createPortal } from 'react-dom'
import { useI18n } from '../i18n/language'

interface ConfirmDialogProps {
  title: string
  message: string
  onConfirm(): void
  onCancel(): void
}

export const ConfirmDialog = ({ title, message, onConfirm, onCancel }: ConfirmDialogProps) => {
  const { t } = useI18n()
  return createPortal(
    <div className="dialog-backdrop">
      <section className="panel dialog" role="alertdialog" aria-label={title}>
        <h2>{title}</h2>
        <p className="hint">{message}</p>
        <div className="actions">
          <button type="button" className="chip" onClick={onCancel}>
            {t.net.confirm.cancel}
          </button>
          <button type="button" className="chip active" onClick={onConfirm}>
            {t.net.confirm.accept}
          </button>
        </div>
      </section>
    </div>,
    document.body,
  )
}
