import { useI18n } from '../i18n/language'

export const SpectatorBanner = ({ eliminated }: { eliminated: boolean }) => {
  const { t } = useI18n()
  return <div className="banner">{eliminated ? t.net.eliminated : t.net.spectating}</div>
}
