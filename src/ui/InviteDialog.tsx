import { useI18n } from '../i18n/language'
import { Dialog } from './Dialog'
import { ShareLink } from './ShareLink'

interface InviteDialogProps {
  code: string
  link: string
  onClose(): void
}

export const InviteDialog = ({ code, link, onClose }: InviteDialogProps) => {
  const { t } = useI18n()
  return (
    <Dialog title={t.net.invite.title} closeLabel={t.net.invite.close} onClose={onClose}>
      <div className="stat">
        <span className="label">{t.net.invite.code}</span>
        <span className="value big">{code}</span>
      </div>
      <ShareLink label={t.net.invite.link} value={link} qrLabel={t.net.invite.qr} />
    </Dialog>
  )
}
