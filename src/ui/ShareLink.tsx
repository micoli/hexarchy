import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { useI18n } from '../i18n/language'

interface ShareLinkProps {
  label: string
  value: string
  qrLabel: string
}

export const ShareLink = ({ label, value, qrLabel }: ShareLinkProps) => {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="share">
      <div className="share-text">
        <span className="label">{label}</span>
        <input className="field mono" readOnly value={value} onFocus={(event) => event.target.select()} />
        <button className="chip" onClick={copy}>
          {copied ? t.net.invite.copied : t.net.invite.copy}
        </button>
      </div>
      <div className="qr" role="img" aria-label={qrLabel}>
        <QRCodeSVG value={value} size={132} bgColor="#05080d" fgColor="#7df9ff" marginSize={2} />
      </div>
    </div>
  )
}
