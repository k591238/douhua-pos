import { describe, expect, it } from 'vitest'
import type { Order, Shift } from '../types'
import { exportAll, exportRaw, exportSettings, parseBackup } from './backup'
import { parseIntInput } from './format'
import { changeDraftQty, draftTotals } from './orders'
import { DEFAULT_SETTINGS, EMPTY_DRAFT } from './schema'
import { defaultShiftName, isStaleShift, mergeShifts } from './shift'
import { hourlySales } from './stats'
import { storageUsage } from './storage'
import { createTapGuard } from './tap'

const menu = [
  { id: 'a', name: '花生', price: 150, cost: 40, active: true },
  { id: 'b', name: '紅豆', price: 120, cost: 30, active: true },
]
const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m).getTime()
const order = (createdAt: number, patch: Partial<Order> = {}): Order => ({
  id: String(createdAt), seq: 1, createdAt, tag: '', items: [{ itemId: 'a', name: '花生', price: 150, cost: 40, qty: 1 }],
  discount: 0, note: '', payment: 'cash', paidAt: 1, cashReceived: null, servedAt: 1, voidedAt: null, ...patch,
})
const shift = (id: string, openedAt: number, patch: Partial<Shift> = {}): Shift => ({
  id, name: id, openedAt, closedAt: null, orders: [order(openedAt)], openingCash: { 100: 5 }, closingCash: {},
  expenses: [{ id: 'e', category: '攤位費', amount: 500, note: '' }], feeRates: null, ...patch,
})
const settings = { ...DEFAULT_SETTINGS, menu }

describe('購物車增減', () => {
  const comp = { ...EMPTY_DRAFT, lines: [{ itemId: 'a', qty: 1 }], discount: { kind: 'comp' as const }, note: '熟客', tag: '12' }
  it('按 − 清空後，上一位客人的招待與備註不會留給下一位', () => {
    const empty = changeDraftQty(comp, menu, 'a', -1)
    expect(empty).toEqual(EMPTY_DRAFT)
    expect(draftTotals(changeDraftQty(empty, menu, 'b', 1), menu).total).toBe(120)
  })
  it('購物車只剩已下架品項時也視為清空', () => {
    const off = menu.map((m) => (m.id === 'a' ? { ...m, active: false } : m))
    expect(changeDraftQty(comp, off, 'b', 1)).toEqual({ ...EMPTY_DRAFT, lines: [{ itemId: 'b', qty: 1 }] })
  })
  it('還有品項時保留折讓與標記，並清掉收現金額', () => {
    const next = changeDraftQty({ ...comp, received: 500 }, menu, 'b', 1)
    expect(next).toMatchObject({ discount: { kind: 'comp' }, tag: '12', received: null })
    expect(next.lines).toHaveLength(2)
  })
})

it('防連點：短時間內的第二下無效', () => {
  let t = 0
  const can = createTapGuard(600, () => t)
  expect(can()).toBe(true)
  t = 300
  expect(can()).toBe(false)
  t = 700
  expect(can()).toBe(true)
})

it('整數輸入：小數捨去，不會變成十倍', () => {
  expect(parseIntInput('25.5')).toBe(25)
  expect(parseIntInput('１５０')).toBe(150)
  expect(parseIntInput('.')).toBeNull()
})

describe('忘記結束的場次', () => {
  it('隔天提醒；當天與跨午夜夜市不提醒', () => {
    const opened = { openedAt: at(24, 17) }
    expect(isStaleShift(opened, at(24, 23))).toBe(false)
    expect(isStaleShift(opened, at(25, 1))).toBe(false)
    expect(isStaleShift(opened, at(25, 10))).toBe(true)
    expect(isStaleShift({ openedAt: at(24, 6) }, at(24, 22))).toBe(false)
  })
  it('預設名稱使用當天日期', () => expect(defaultShiftName(at(26, 9))).toBe('12/26 '))
})

describe('每小時銷量', () => {
  it('跨午夜依時間先後排列', () => {
    const orders = [order(at(24, 22, 10)), order(at(24, 23, 50)), order(at(25, 0, 5))]
    expect(hourlySales({ orders }).map((b) => [b.hour, b.qty])).toEqual([[22, 1], [23, 1], [0, 1]])
  })
  it('超過一天沒結束時依鐘點合併', () => {
    const orders = [order(at(24, 14)), order(at(26, 14)), order(at(26, 16))]
    expect(hourlySales({ orders }).map((b) => [b.hour, b.qty])).toEqual([[14, 2], [15, 0], [16, 1]])
  })
})

describe('完整備份', () => {
  const data = { settings, shift: shift('now', at(26, 12)), history: [shift('old', at(20, 12), { closedAt: 1, feeRates: { linepay: 3, easywallet: 2 } })] }
  it('匯出後匯入，菜單與帳目完全相同', () => {
    expect(parseBackup(exportAll(data, 99))).toEqual({ ok: true, full: true, exportedAt: 99, ...data })
  })
  it('相容只有菜單的舊備份', () => {
    expect(parseBackup(exportSettings(settings))).toMatchObject({ ok: true, full: false, settings, shift: null, history: [] })
  })
  it('任何場次不完整就整份拒絕', () => {
    const bad = { ...data, history: [{ ...data.history[0], orders: [{ createdAt: 1 }] }] } as never
    expect(parseBackup(exportAll(bad, 1)).ok).toBe(false)
  })
  it('救援匯出可以再匯入，內容毀損時也不會出錯', () => {
    const map = new Map([['douhua:v1:settings', JSON.stringify(settings)], ['douhua:v1:shift', JSON.stringify(data.shift)], ['douhua:v1:history', '{壞掉']])
    const store = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) }
    expect(parseBackup(exportRaw(store))).toMatchObject({ ok: true, shift: data.shift, history: [] })
  })
  it('品項編號重複時重新編號', () => {
    const r = parseBackup(exportSettings({ ...settings, menu: [menu[0], menu[0]] }))
    expect(r.ok && new Set(r.settings.menu.map((m) => m.id)).size).toBe(2)
  })
})

describe('備份併入現有場次', () => {
  const [a, b, c] = [shift('a', 1), shift('b', 2), shift('c', 3)]
  it('換新手機：全部帶入，進行中的場次可以接續', () => {
    expect(mergeShifts({ shift: null, history: [] }, { shift: c, history: [a, b] }, 9)).toEqual({ shift: c, history: [a, b], added: 3 })
  })
  it('已有的場次保留現況，不重複、不覆蓋', () => {
    const edited = { ...b, name: '改過' }
    expect(mergeShifts({ shift: null, history: [edited] }, { shift: b, history: [b, a] }, 9)).toEqual({ shift: null, history: [a, edited], added: 1 })
  })
  it('兩邊都有進行中的場次時，備份的收進歷史', () => {
    const r = mergeShifts({ shift: c, history: [] }, { shift: b, history: [] }, 9)
    expect(r.shift).toBe(c)
    expect(r.history).toEqual([{ ...b, closedAt: 9 }])
  })
})

it('儲存空間估算：中文以 2 位元組計', () => {
  const make = (value: string) => ({ length: 1, key: () => 'k', getItem: () => value }) as unknown as Storage
  expect(storageUsage(make('a'.repeat(1024 * 1024)))).toBe(21)
  expect(storageUsage(make('豆'.repeat(1024 * 1024)))).toBe(41)
  expect(storageUsage(make('豆'.repeat(9_000_000)))).toBe(100)
})
