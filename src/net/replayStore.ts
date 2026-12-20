import type { ReplayRecord } from '../shared/replay'

export const REPLAY_KEEP = 20

export interface ReplayStore {
  save(record: ReplayRecord): Promise<void>
  list(): Promise<ReplayRecord[]>
  remove(id: string): Promise<void>
}

const DB_NAME = 'hexarchy-replays'
const STORE = 'replays'

const wrap = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

const open = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => void request.result.createObjectStore(STORE, { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

const newestFirst = (a: ReplayRecord, b: ReplayRecord) => b.savedAt - a.savedAt

export const indexedDbReplays = (): ReplayStore => {
  const all = async () => {
    const db = await open()
    return (await wrap(db.transaction(STORE).objectStore(STORE).getAll() as IDBRequest<ReplayRecord[]>)).sort(newestFirst)
  }
  const remove = async (id: string) => {
    const db = await open()
    await wrap(db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id))
  }
  return {
    save: async (record) => {
      const db = await open()
      await wrap(db.transaction(STORE, 'readwrite').objectStore(STORE).put(record))
      for (const old of (await all()).slice(REPLAY_KEEP)) await remove(old.id)
    },
    list: all,
    remove,
  }
}

export const replays = indexedDbReplays()
