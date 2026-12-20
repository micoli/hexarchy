import { useI18n } from '../i18n/language'
import { Dialog } from './Dialog'
import { ShareLink } from './ShareLink'

interface ResumeLinkDialogProps {
  link: string
  onClose(): void
}

export const ResumeLinkDialog = ({ link, onClose }: ResumeLinkDialogProps) => {
  const { t } = useI18n()
  return (
    <Dialog title={t.net.resume.title} closeLabel={t.net.invite.close} onClose={onClose}>
      <p className="hint">{t.net.resume.hint}</p>
      <ShareLink label={t.net.resume.title} value={link} qrLabel={t.net.resume.qr} />
      <p className="hint">{t.net.resume.warning}</p>
    </Dialog>
  )
}
