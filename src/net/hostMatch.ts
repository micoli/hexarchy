import { CAMP_COLORS } from '../content/campColors'
import { CELESTIAL_BODIES, DEFAULT_BODY_ID } from '../content/celestialBodies'
import { DEFAULT_FACTION_ID, FACTIONS, isFactionId } from '../content/factions'
import { DEFAULT_DURATION, isMatchDuration, MAX_CAMPS, MIN_CAMPS } from '../content/matchPresets'
import {
  AWAY_TO_BOT_MS,
  BOT_DIFFICULTIES,
  CHAT_HISTORY,
  CHAT_MAX_LENGTH,
  DEFAULT_BOT_DIFFICULTY,
  MAX_PINGS,
  NAME_MAX_LENGTH,
  PING_LIFETIME_MS,
  RECENT_EVENT_TICKS,
} from '../content/netRules'
import type { HexMap } from '../shared/hexMap'
import type {
  ChatMessage,
  Controller,
  LobbySettings,
  MatchSave,
  NetSnapshot,
  Phase,
  PingMarker,
  PlayerView,
  Presence,
  Role,
  RoomAction,
  RoomState,
} from '../shared/lobby'
import type { Order, SimEvent, TimedOrder } from '../shared/orders'
import type { ReplayRecord } from '../shared/replay'
import type { SimDriver, SimDriverFactory, SimFrame } from '../shared/simDriver'
import type { Snapshot } from '../shared/snapshot'
import { generateMatchWorld } from '../sim/matchWorld'
import type { CampSetup } from '../sim/setup'
import { snapshotFor, type Viewer } from './visibility'

export const HOST_ID = 'host'

interface Member {
  id: string
  name: string
  isBot: boolean
  isHost: boolean
  role: Role
  factionId: string
  colorIndex: number
  ready: boolean
  presence: Presence
  awaySince: number | null
  controller: Controller
  camp: number | null
  eliminated: boolean
}

interface StoredPing {
  marker: PingMarker
  expiresAt: number
}

export interface HostMatchDeps {
  createDriver: SimDriverFactory
  now: () => number
  randomSeed: () => number
  // Called once with the Replay of every finished game.
  onReplay?: (record: ReplayRecord) => void
}

const NO_COLOR = -1

const sanitizeName = (name: string) => name.trim().replace(/\s+/g, ' ').slice(0, NAME_MAX_LENGTH)

const isInteger = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value)

export class HostMatch {
  private members: Member[] = []
  private settings: LobbySettings
  private phase: Phase = 'lobby'
  private campCount = 0
  private chat: ChatMessage[] = []
  private pings: StoredPing[] = []
  private nextChatId = 0
  private nextPingId = 0
  private nextBotNumber = 0
  private driver: SimDriver | null = null
  private map: HexMap | null = null
  private frame: SimFrame | null = null
  private log: TimedOrder[] = []
  private recentEvents: SimEvent[] = []
  private changes = 0
  private replayRecorded = false
  private finishedReplay: ReplayRecord | null = null
  private readonly frameListeners = new Set<() => void>()

  private constructor(private readonly deps: HostMatchDeps) {
    this.settings = {
      bodyId: DEFAULT_BODY_ID,
      seed: deps.randomSeed() >>> 0,
      duration: DEFAULT_DURATION,
      maxCamps: MAX_CAMPS,
      botDifficulty: DEFAULT_BOT_DIFFICULTY,
      botsOnly: false,
    }
  }

  static create(deps: HostMatchDeps, hostName: string): HostMatch {
    const match = new HostMatch(deps)
    match.addMember(HOST_ID, hostName, { isHost: true })
    return match
  }

  static restore(deps: HostMatchDeps, save: MatchSave): HostMatch {
    const match = new HostMatch(deps)
    match.settings = { ...save.settings, botsOnly: save.settings.botsOnly ?? false }
    match.phase = save.phase
    match.campCount = save.campCount
    match.log = [...save.orders]
    const now = deps.now()
    match.members = save.players.map((player) => ({
      ...player,
      presence: player.isBot || player.isHost ? 'connected' : 'away',
      awaySince: player.isBot || player.isHost ? null : now,
      controller: 'human',
      eliminated: false,
    }))
    match.nextBotNumber = save.players.filter((player) => player.isBot).length
    if (save.phase === 'playing') match.startDriver(save.tick)
    return match
  }

  get revision() {
    return this.changes
  }

  get currentPhase() {
    return this.phase
  }

  get currentSettings(): Readonly<LobbySettings> {
    return this.settings
  }

  get currentCampCount() {
    return this.campCount
  }

  has(id: string) {
    return this.members.some((member) => member.id === id)
  }

  nameOf(id: string) {
    return this.find(id)?.name
  }

  // Admits a human: a Camp slot in the Lobby while there is room, Spectateur otherwise or once the game runs.
  join(id: string, name: string) {
    const role: Role = this.phase === 'lobby' && this.playerCount() < this.settings.maxCamps ? 'player' : 'spectator'
    this.addMember(id, sanitizeName(name) || id, { role })
  }

  connect(id: string) {
    const member = this.find(id)
    if (!member) return
    member.presence = 'connected'
    member.awaySince = null
    if (member.controller === 'bot' && !member.isBot) this.handControl(member, null)
    member.controller = 'human'
    this.touch()
  }

  disconnect(id: string) {
    const member = this.find(id)
    if (!member || member.isHost) return
    if (this.phase === 'lobby' || member.role === 'spectator') return this.remove(member)
    member.presence = 'away'
    member.awaySince = this.deps.now()
    this.touch()
  }

  update() {
    const now = this.deps.now()
    for (const member of this.members) {
      if (member.presence !== 'away' || member.awaySince === null || member.controller === 'bot') continue
      if (this.phase !== 'playing' || now - member.awaySince < AWAY_TO_BOT_MS) continue
      member.controller = 'bot'
      this.handControl(member, this.settings.botDifficulty)
      this.touch()
    }
    const alive = this.pings.filter((ping) => ping.expiresAt > now)
    if (alive.length === this.pings.length) return
    this.pings = alive
  }

  onFrame(listener: () => void) {
    this.frameListeners.add(listener)
    return () => void this.frameListeners.delete(listener)
  }

  receiveFrame(frame: SimFrame) {
    this.frame = frame
    this.log.push(...frame.applied)
    this.recentEvents = [...this.recentEvents, ...frame.events].filter((event) => event.tick > frame.snapshot.tick - RECENT_EVENT_TICKS)
    this.markEliminations(frame.snapshot)
    this.recordReplay(frame)
    for (const listener of this.frameListeners) listener()
  }

  submitOrder(id: string, order: Order) {
    const member = this.find(id)
    if (this.phase !== 'playing' || !member || member.camp === null) return
    if (member.role !== 'player' || member.controller !== 'human' || member.eliminated) return
    if (order.kind === 'control') return
    this.driver?.enqueue(order, member.camp)
    this.touch()
  }

  act(id: string, action: RoomAction) {
    const member = this.find(id)
    if (!member) return
    if (action.kind === 'rename') return this.rename(member, action.name)
    if (action.kind === 'setFaction') return this.setFaction(member, action.factionId)
    if (action.kind === 'setColor') return this.setColor(member, action.colorIndex)
    if (action.kind === 'setReady') return this.setReady(member, action.ready)
    if (action.kind === 'chat') return this.say(member, action.text)
    if (action.kind === 'ping') return this.ping(member, action.tile)
    if (!member.isHost) return
    if (action.kind === 'configure') return this.configure(action.changes)
    if (action.kind === 'addBot') return this.addBot()
    if (action.kind === 'removeBot') return this.removeBot(action.playerId)
    if (action.kind === 'setBot') return this.setBot(action)
    if (action.kind === 'start') return this.start()
    this.backToLobby()
  }

  snapshotFor(id: string): NetSnapshot {
    const member = this.find(id)
    const spectating = !member || member.role === 'spectator' || member.eliminated
    const viewer: Viewer = member?.camp != null && !spectating ? { kind: 'camp', camp: member.camp } : { kind: 'full' }
    const camp = viewer.kind === 'camp' ? viewer.camp : null
    return {
      selfId: id,
      room: this.room(spectating),
      game: this.frame && this.map && this.phase === 'playing' ? snapshotFor(this.frame.snapshot, viewer, this.map) : null,
      events: this.recentEvents.filter((event) => event.camp === camp),
    }
  }

  save(): MatchSave {
    return {
      settings: { ...this.settings },
      phase: this.phase,
      campCount: this.campCount,
      tick: this.frame?.snapshot.tick ?? 0,
      orders: [...this.log],
      players: this.members.map(({ id, name, isBot, isHost, role, factionId, colorIndex, ready, camp }) => ({
        id,
        name,
        isBot,
        isHost,
        role,
        factionId,
        colorIndex,
        ready,
        camp,
      })),
    }
  }

  dispose() {
    this.driver?.dispose()
    this.driver = null
  }

  private find(id: string) {
    return this.members.find((member) => member.id === id)
  }

  private touch() {
    this.changes += 1
  }

  private playerCount() {
    return this.members.filter((member) => member.role === 'player').length
  }

  // Humans do not take a Camp slot when only Bots play.
  private seatedCount() {
    if (!this.settings.botsOnly) return this.playerCount()
    return this.members.filter((member) => member.isBot).length
  }

  private freeColor() {
    const used = new Set(this.members.filter((member) => member.role === 'player').map((member) => member.colorIndex))
    return CAMP_COLORS.findIndex((_, index) => !used.has(index))
  }

  private addMember(id: string, name: string, options: { isHost?: boolean; isBot?: boolean; role?: Role; factionId?: string } = {}) {
    const role = options.role ?? 'player'
    this.members.push({
      id,
      name,
      isBot: options.isBot ?? false,
      isHost: options.isHost ?? false,
      role,
      factionId: options.factionId ?? DEFAULT_FACTION_ID,
      colorIndex: role === 'player' ? this.freeColor() : NO_COLOR,
      ready: options.isBot ?? false,
      presence: 'connected',
      awaySince: null,
      controller: options.isBot ? 'bot' : 'human',
      camp: null,
      eliminated: false,
    })
    this.touch()
  }

  private remove(member: Member) {
    this.members = this.members.filter((candidate) => candidate !== member)
    this.touch()
  }

  private rename(member: Member, name: string) {
    const clean = sanitizeName(name)
    if (!clean) return
    member.name = clean
    this.touch()
  }

  private setFaction(member: Member, factionId: string) {
    if (this.phase !== 'lobby' || member.role !== 'player' || !isFactionId(factionId)) return
    member.factionId = factionId
    this.touch()
  }

  private setColor(member: Member, colorIndex: number) {
    if (this.phase !== 'lobby' || member.role !== 'player') return
    if (!isInteger(colorIndex) || colorIndex < 0 || colorIndex >= CAMP_COLORS.length) return
    const taken = this.members.some((other) => other !== member && other.role === 'player' && other.colorIndex === colorIndex)
    if (taken) return
    member.colorIndex = colorIndex
    this.touch()
  }

  private setReady(member: Member, ready: boolean) {
    if (this.phase !== 'lobby' || member.role !== 'player' || member.isBot) return
    member.ready = ready
    this.touch()
  }

  private configure(changes: Partial<LobbySettings>) {
    if (this.phase !== 'lobby') return
    const next = { ...this.settings }
    if (changes.bodyId !== undefined && CELESTIAL_BODIES.some((body) => body.id === changes.bodyId)) next.bodyId = changes.bodyId
    if (isInteger(changes.seed)) next.seed = changes.seed >>> 0
    if (changes.duration !== undefined && isMatchDuration(changes.duration)) next.duration = changes.duration
    if (isInteger(changes.maxCamps)) {
      next.maxCamps = Math.min(MAX_CAMPS, Math.max(MIN_CAMPS, this.playerCount(), changes.maxCamps))
    }
    if (changes.botDifficulty !== undefined && BOT_DIFFICULTIES.includes(changes.botDifficulty)) next.botDifficulty = changes.botDifficulty
    if (typeof changes.botsOnly === 'boolean') next.botsOnly = changes.botsOnly
    if (JSON.stringify(next) === JSON.stringify(this.settings)) return
    this.settings = next
    for (const member of this.members) if (!member.isBot && !member.isHost) member.ready = false
    this.touch()
  }

  private addBot() {
    if (this.phase !== 'lobby' || this.seatedCount() >= this.settings.maxCamps) return
    const number = ++this.nextBotNumber
    this.addMember(`bot-${number}`, `Bot ${number}`, { isBot: true, factionId: FACTIONS[number % FACTIONS.length]!.id })
  }

  private removeBot(playerId: string) {
    const bot = this.find(playerId)
    if (this.phase !== 'lobby' || !bot?.isBot) return
    this.remove(bot)
  }

  private setBot({ playerId, factionId, colorIndex }: Extract<RoomAction, { kind: 'setBot' }>) {
    const bot = this.find(playerId)
    if (!bot?.isBot) return
    if (factionId !== undefined) this.setFaction(bot, factionId)
    if (colorIndex !== undefined) this.setColor(bot, colorIndex)
  }

  private say(member: Member, rawText: string) {
    const text = rawText.trim().slice(0, CHAT_MAX_LENGTH)
    if (!text) return
    const spectating = this.phase === 'playing' && (member.role === 'spectator' || member.eliminated)
    this.chat.push({ id: this.nextChatId++, from: member.id, name: member.name, text, channel: spectating ? 'spectators' : 'all' })
    this.chat = this.chat.slice(-CHAT_HISTORY)
    this.touch()
  }

  private ping(member: Member, tile: { q: number; r: number }) {
    if (this.phase !== 'playing' || member.role !== 'player' || member.eliminated) return
    if (!isInteger(tile?.q) || !isInteger(tile?.r)) return
    const marker: PingMarker = { id: this.nextPingId++, from: member.id, tile: { q: tile.q, r: tile.r } }
    this.pings = [...this.pings, { marker, expiresAt: this.deps.now() + PING_LIFETIME_MS }].slice(-MAX_PINGS)
    this.touch()
  }

  private everyoneReady() {
    return this.members.every(
      (member) => member.role !== 'player' || member.isHost || member.isBot || (member.ready && member.presence === 'connected'),
    )
  }

  private start() {
    if (this.phase !== 'lobby') return
    const botsOnly = this.settings.botsOnly
    const players = botsOnly ? this.members.filter((member) => member.isBot) : this.members.filter((member) => member.role === 'player')
    if (players.length < MIN_CAMPS || (!botsOnly && !this.everyoneReady())) return
    if (botsOnly) this.seatBotsOnly()
    players.forEach((player, camp) => {
      player.camp = camp
      player.eliminated = false
    })
    this.campCount = players.length
    this.replayRecorded = false
    this.phase = 'playing'
    this.log = []
    this.frame = null
    this.recentEvents = []
    this.startDriver(0)
    this.touch()
  }

  private seatBotsOnly() {
    for (const member of this.members) {
      if (member.isBot) continue
      member.role = 'spectator'
      member.colorIndex = NO_COLOR
    }
    for (const bot of this.members.filter((member) => member.isBot)) {
      bot.role = 'player'
      if (bot.colorIndex === NO_COLOR) bot.colorIndex = this.freeColor()
    }
  }

  private handControl(member: Member, bot: LobbySettings['botDifficulty'] | null) {
    if (this.phase !== 'playing' || member.camp === null) return
    this.driver?.enqueue({ kind: 'control', bot }, member.camp)
  }

  private campSetups(): CampSetup[] {
    const setups: CampSetup[] = Array.from({ length: this.campCount }, () => ({ factionId: DEFAULT_FACTION_ID, bot: null }))
    for (const member of this.members) {
      if (member.camp === null || member.role !== 'player') continue
      setups[member.camp] = { factionId: member.factionId, bot: member.isBot ? this.settings.botDifficulty : null }
    }
    return setups
  }

  private recordReplay({ snapshot, hash }: SimFrame) {
    const { outcome } = snapshot
    if (!outcome || this.replayRecorded) return
    this.replayRecorded = true
    const { seed, bodyId, duration } = this.settings
    const setups = this.campSetups()
    const players = this.members.filter((member) => member.camp !== null)
    const record: ReplayRecord = {
      version: 1,
      id: `${seed}-${bodyId}-${duration}-${snapshot.tick}-${hash}`,
      savedAt: this.deps.now(),
      seed,
      bodyId,
      duration,
      camps: setups.map((setup, camp) => {
        const member = players.find((candidate) => candidate.camp === camp)
        return { ...setup, name: member?.name ?? `Camp ${camp + 1}`, colorIndex: member?.colorIndex ?? camp }
      }),
      orders: [...this.log],
      endTick: snapshot.tick,
      finalHash: hash,
      winner: outcome.winner,
      reason: outcome.reason,
    }
    this.finishedReplay = record
    this.deps.onReplay?.(record)
  }

  get replay() {
    return this.finishedReplay
  }

  private startDriver(untilTick: number) {
    const { seed, bodyId, duration } = this.settings
    const world = generateMatchWorld({ seed, bodyId, duration }, this.campCount)
    this.map = world.map
    this.driver = this.deps.createDriver((frame) => this.receiveFrame(frame))
    this.driver.start({
      world,
      camps: this.campSetups(),
      duration,
      replay: { orders: this.log, untilTick },
    })
  }

  private backToLobby() {
    if (this.phase !== 'playing') return
    this.dispose()
    this.replayRecorded = false
    this.finishedReplay = null
    this.phase = 'lobby'
    this.frame = null
    this.log = []
    this.recentEvents = []
    this.pings = []
    this.campCount = 0
    this.members = this.members.filter((member) => member.isBot || member.isHost || member.presence === 'connected')
    for (const member of this.members) {
      member.camp = null
      member.eliminated = false
      member.controller = member.isBot ? 'bot' : 'human'
      member.ready = member.isBot
      member.role = 'player'
      member.colorIndex = NO_COLOR
    }
    this.reassignSeats()
    this.touch()
  }

  // Spectateurs and Camps from the previous game compete for the slots again, in roster order.
  private reassignSeats() {
    this.members.forEach((member, index) => {
      if (index >= this.settings.maxCamps) member.role = 'spectator'
    })
    for (const member of this.members) {
      if (member.role === 'player') member.colorIndex = this.freeColor()
    }
  }

  private markEliminations(snapshot: Snapshot) {
    for (const member of this.members) {
      if (member.camp === null || member.eliminated) continue
      if (!snapshot.camps[member.camp]?.eliminated) continue
      member.eliminated = true
      this.touch()
    }
  }

  private room(spectating: boolean): RoomState {
    return {
      phase: this.phase,
      settings: this.settings,
      campCount: this.campCount,
      players: this.members.map(
        (member): PlayerView => ({
          id: member.id,
          name: member.name,
          isBot: member.isBot,
          isHost: member.isHost,
          role: member.role,
          factionId: member.factionId,
          colorIndex: member.colorIndex,
          ready: member.ready,
          presence: member.presence,
          controller: member.controller,
          camp: member.camp,
          eliminated: member.eliminated,
        }),
      ),
      chat: spectating ? this.chat : this.chat.filter((message) => message.channel === 'all'),
      pings: this.pings.map((ping) => ping.marker),
    }
  }
}
