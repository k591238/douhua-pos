import type { Shift } from '../types'

const HOUR = 3_600_000

/** 場次預設名稱，例如「12/26 」，後面接著輸入市集名 */
export function defaultShiftName(now: number) {
  const d = new Date(now)
  return `${d.getMonth() + 1}/${d.getDate()} `
}

/** 是否像是前一天忘了結束的場次。跨午夜的夜市不算，因此同時要求超過 12 小時 */
export const isStaleShift = (shift: Pick<Shift, 'openedAt'>, now: number) =>
  now - shift.openedAt >= 12 * HOUR && defaultShiftName(shift.openedAt) !== defaultShiftName(now)

export const sortShifts = (shifts: Shift[]) => [...shifts].sort((a, b) => a.openedAt - b.openedAt)

type Shifts = { shift: Shift | null; history: Shift[] }

/**
 * 把備份的場次併入現有資料：已有的場次一律保留現況，只補上缺少的。
 * 備份中「進行中」的場次，在目前沒有場次時接續使用，否則收進歷史紀錄
 */
export function mergeShifts(current: Shifts, incoming: Shifts, closedAt: number): Shifts & { added: number } {
  const ids = new Set([...current.history, ...(current.shift ? [current.shift] : [])].map((s) => s.id))
  const isNew = (s: Shift) => !ids.has(s.id) && Boolean(ids.add(s.id))
  let { shift } = current
  let added = 0
  const history = [...current.history]
  if (incoming.shift && isNew(incoming.shift)) {
    added++
    if (shift) history.push({ ...incoming.shift, closedAt })
    else shift = incoming.shift
  }
  for (const s of incoming.history.filter(isNew)) {
    added++
    history.push(s)
  }
  return { shift, history: sortShifts(history), added }
}
