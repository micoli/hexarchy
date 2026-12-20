import { describe, expect, it } from 'vitest'
import { SEND_RATES_HZ, SendRate } from './sendRate'

const clockedRate = () => {
  const clock = { now: 0 }
  return { clock, rate: new SendRate(() => clock.now) }
}

describe('SendRate', () => {
  it('starts at the Tick rate', () => {
    expect(clockedRate().rate.hz).toBe(SEND_RATES_HZ[0])
  })

  it('slows down at once on a slow link, then recovers slowly', () => {
    const { clock, rate } = clockedRate()
    clock.now = 2000
    rate.roundTrip(400)
    expect(rate.hz).toBe(SEND_RATES_HZ[1])
    clock.now = 3000
    rate.roundTrip(30)
    expect(rate.hz).toBe(SEND_RATES_HZ[1])
    clock.now = 8000
    rate.roundTrip(30)
    expect(rate.hz).toBe(SEND_RATES_HZ[0])
  })

  it('slows down when updates stay undelivered', () => {
    const { clock, rate } = clockedRate()
    clock.now = 2000
    rate.held()
    rate.held()
    rate.held()
    expect(rate.hz).toBe(SEND_RATES_HZ[1])
  })

  it('spaces updates by its interval', () => {
    const { rate } = clockedRate()
    expect(rate.isDue(0)).toBe(true)
    rate.markSent(0)
    expect(rate.isDue(50)).toBe(false)
    expect(rate.isDue(100)).toBe(true)
  })
})
