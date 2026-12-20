import { useEffect, useRef, useState } from 'react'
import { closeReplay, openReplay } from '../game/replayStore'
import { openConnection } from '../game/sessionStore'
import { useI18n } from '../i18n/language'
import { parseJoinInput } from '../net/codes'
import { findResumableGame, hostGame, joinGame, resumeGame } from '../net/connect'
import { replays as replayStore } from '../net/replayStore'
import { loadActiveGame, loadPlayerName, savePlayerName } from '../net/storage'
import type { ReplayRecord } from '../shared/replay'
import { HomeScreen } from './HomeScreen'

const urlJoinTarget = () => parseJoinInput(window.location.href)

export const HomePage = () => {
  const { t } = useI18n()
  const [name, setName] = useState(loadPlayerName)
  const [invalidJoin, setInvalidJoin] = useState(false)
  const [resumable, setResumable] = useState<Awaited<ReturnType<typeof findResumableGame>>>(null)
  const [replays, setReplays] = useState<ReplayRecord[]>([])
  const autoJoined = useRef(false)

  const displayName = () => name.trim() || t.home.namePlaceholder

  const join = (input: string) => {
    const target = parseJoinInput(input)
    setInvalidJoin(target === null)
    if (!target) return
    savePlayerName(name.trim())
    openConnection(joinGame(target.code, displayName(), target.resumeToken))
  }

  useEffect(() => {
    closeReplay()
    void replayStore.list().then(setReplays, () => {})
  }, [])

  useEffect(() => {
    void findResumableGame().then(setResumable)
  }, [])

  useEffect(() => {
    if (autoJoined.current) return
    autoJoined.current = true
    const active = loadActiveGame()
    if (active) return openConnection(joinGame(active.code, active.name, null))
    const target = urlJoinTarget()
    if (target && name.trim()) openConnection(joinGame(target.code, name.trim(), target.resumeToken))
  }, [name])

  return (
    <HomeScreen
      name={name}
      invalidJoin={invalidJoin}
      resumable={resumable ? { code: resumable.code } : null}
      onNameChange={setName}
      onCreate={() => {
        savePlayerName(name.trim())
        openConnection(hostGame(displayName()))
      }}
      onJoin={join}
      replays={replays}
      onPlayReplay={openReplay}
      onDeleteReplay={(id) => void replayStore.remove(id).then(() => setReplays((current) => current.filter((record) => record.id !== id)))}
      onResume={() => resumable && openConnection(resumeGame(resumable.code, resumable.saved))}
    />
  )
}
