// Updates per second a Joueur can be sent, from the Tick rate down to one update every 400 ms.
export const SEND_RATES_HZ = [10, 5, 2.5] as const

const SLOW_RTT_MS = 250
const FAST_RTT_MS = 120
const BLOCKED_TICKS = 3
const DEGRADE_COOLDOWN_MS = 1000
const IMPROVE_COOLDOWN_MS = 5000
const DUE_TOLERANCE_MS = 5

// How often the Hôte updates one connection: down at once when it struggles, up slowly when it is healthy.
export class SendRate {
  private level = 0
  private changedAt: number
  private blocked = 0
  private nextDue = Number.NEGATIVE_INFINITY

  constructor(private readonly now: () => number = () => performance.now()) {
    this.changedAt = now()
  }

  get hz() {
    return SEND_RATES_HZ[this.level]!
  }

  get intervalMs() {
    return 1000 / this.hz
  }

  isDue(now: number) {
    return now >= this.nextDue - DUE_TOLERANCE_MS
  }

  markSent(now: number) {
    const base = Number.isFinite(this.nextDue) ? this.nextDue : now
    const next = base + this.intervalMs
    this.nextDue = next < now - this.intervalMs ? now : next
  }

  held() {
    this.blocked += 1
    if (this.blocked >= BLOCKED_TICKS) this.degrade()
  }

  delivered() {
    this.blocked = 0
  }

  roundTrip(ms: number) {
    if (ms > SLOW_RTT_MS) return this.degrade()
    if (ms < FAST_RTT_MS) this.improve()
  }

  private degrade() {
    const now = this.now()
    if (this.level === SEND_RATES_HZ.length - 1 || now - this.changedAt < DEGRADE_COOLDOWN_MS) return
    this.level += 1
    this.changedAt = now
  }

  private improve() {
    const now = this.now()
    if (this.level === 0 || this.blocked > 0 || now - this.changedAt < IMPROVE_COOLDOWN_MS) return
    this.level -= 1
    this.changedAt = now
  }
}
