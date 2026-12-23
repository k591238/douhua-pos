import type { Shift } from '../types'
import { bowls } from './orders'

export interface HourBucket {
  hour: number
  qty: number
}

/** 各整點賣出碗數（不含作廢）。從最早到最晚的整點連續列出，中間沒賣的補 0 */
export function hourlySales(shift: Pick<Shift, 'orders'>): HourBucket[] {
  const byHour = new Map<number, number>()
  for (const o of shift.orders) {
    if (o.voidedAt !== null) continue
    const hour = new Date(o.createdAt).getHours()
    byHour.set(hour, (byHour.get(hour) ?? 0) + bowls(o.items))
  }
  if (byHour.size === 0) return []
  const first = Math.min(...byHour.keys())
  const last = Math.max(...byHour.keys())
  return Array.from({ length: last - first + 1 }, (_, i) => ({
    hour: first + i,
    qty: byHour.get(first + i) ?? 0,
  }))
}
