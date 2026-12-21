import { type FormEvent, useState } from 'react'
import { CHAT_MAX_LENGTH } from '../content/netRules'
import { useI18n } from '../i18n/language'
import type { ChatMessage } from '../shared/lobby'
import { CollapsiblePanel } from './CollapsiblePanel'

interface ChatPanelProps {
  messages: ChatMessage[]
  onSend(text: string): void
}

const VISIBLE_MESSAGES = 8

export const ChatPanel = ({ messages, onSend }: ChatPanelProps) => {
  const { t } = useI18n()
  const [text, setText] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim()) return
    onSend(text)
    setText('')
  }
  return (
    <CollapsiblePanel className="chat" title={t.net.chat.title} storageKey="chat">
      <ul className="chat-lines">
        {messages.length === 0 && <li className="hint">{t.net.chat.empty}</li>}
        {messages.slice(-VISIBLE_MESSAGES).map((message) => (
          <li key={message.id}>
            <span className="tag">{message.name}</span> {message.text}
            {message.channel === 'spectators' && <span className="tag"> ({t.net.chat.spectators})</span>}
          </li>
        ))}
      </ul>
      <form className="row" onSubmit={submit}>
        <input
          className="field"
          value={text}
          maxLength={CHAT_MAX_LENGTH}
          placeholder={t.net.chat.placeholder}
          onChange={(event) => setText(event.target.value)}
        />
        <button className="chip" type="submit" disabled={!text.trim()}>
          {t.net.chat.send}
        </button>
      </form>
    </CollapsiblePanel>
  )
}
