import { type FormEvent, useState } from 'react'
import { useI18n } from '../i18n/language'

interface JoinFormProps {
  invalid: boolean
  onJoin(input: string): void
}

export const JoinForm = ({ invalid, onJoin }: JoinFormProps) => {
  const { t } = useI18n()
  const [input, setInput] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (input.trim()) onJoin(input)
  }
  return (
    <form className="stat" onSubmit={submit}>
      <span className="label">{t.home.joinLabel}</span>
      <div className="row">
        <input
          className="field mono"
          value={input}
          placeholder={t.home.joinPlaceholder}
          aria-invalid={invalid}
          onChange={(event) => setInput(event.target.value)}
        />
        <button className="chip" type="submit" disabled={!input.trim()}>
          {t.home.join}
        </button>
      </div>
      {invalid && <span className="hint warn">{t.home.joinInvalid}</span>}
    </form>
  )
}
