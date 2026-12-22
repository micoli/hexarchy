import { useState } from 'react'
import type { ChatMessage } from '../shared/lobby'

export const useUnreadMessages = (messages: ChatMessage[]) => {
  const [seenId, setSeenId] = useState<ChatMessage['id'] | null>(null)
  const unread = messages.length - 1 - messages.findIndex((message) => message.id === seenId)
  const markRead = () => setSeenId(messages.at(-1)?.id ?? null)
  return [unread, markRead] as const
}
