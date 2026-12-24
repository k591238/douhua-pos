import type { Shift } from '../types'
import { bowls } from './orders'

export interface HourBucket {
  hour: number
  qty: number
}

const HOUR = 3_600_000

const hourStart = (ts: number) => new Date(ts).setMinutes(0, 0, 0)

/**
 * 各整點賣出碗數（不含作廢），中間沒賣的補 0。
 * 依實際時間先後排列，跨午夜的場次會是 22、23、0；超過一天沒結束的場次則依鐘點合併
 */
export function hourlySales(shift: Pick<Shift, 'orders'>): HourBucket[] {
  const valid = shift.orders.filter((o) => o.voidedAt === null)
  if (valid.length === 0) return []
  const starts = valid.map((o) => hourStart(o.createdAt))
  const first = Math.min(...starts)
  const span = Math.round((Math.max(...starts) - first) / HOUR) + 1
  const sameDay = span <= 24
  const hours = sameDay ? starts.map((t) => Math.round((t - first) / HOUR)) : starts.map((t) => new Date(t).getHours())
  const from = sameDay ? 0 : Math.min(...hours)
  const count = sameDay ? span : Math.max(...hours) - from + 1
  const buckets = Array.from({ length: count }, (_, i) => ({
    hour: sameDay ? new Date(first + i * HOUR).getHours() : from + i,
    qty: 0,
  }))
  valid.forEach((o, i) => {
    buckets[hours[i] - from].qty += bowls(o.items)
  })
  return buckets
}
