import { create } from 'zustand'
import type { ReplayRecord } from '../shared/replay'

interface ReplayState {
  record: ReplayRecord | null
}

export const useReplayStore = create<ReplayState>(() => ({ record: null }))

export const openReplay = (record: ReplayRecord) => useReplayStore.setState({ record })
export const closeReplay = () => useReplayStore.setState({ record: null })
