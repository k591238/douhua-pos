import { describe, expect, it } from 'vitest'
import type { Order, Shift } from '../types'
import { exportSettings, parseSettings } from './backup'
import { dailyReport, exportFilename, ordersCsv, summaryCsv, toCsv } from './report'
import { DEFAULT_SETTINGS, normalizeShift } from './schema'
import { hourlySales } from './stats'

const at = (h: number, m = 0) => new Date(2026, 11, 26, h, m).getTime()
const item = { itemId: 'a', name: '花生', price: 150, cost: 40, qty: 2 }
const order = (patch: Partial<Order>): Order => ({
  id: 'x', seq: 1, createdAt: at(14, 5), tag: '', items: [item], discount: 0, note: '', payment: 'cash',
  paidAt: 1, cashReceived: null, servedAt: 1, voidedAt: null, ...patch,
})
const shift: Shift = {
  id: 's', name: '12/26 華山市集', openedAt: at(12), closedAt: null, feeRates: null,
  openingCash: { 100: 10 }, closingCash: { 1000: 1, 100: 2, 50: 1, 10: 3 },
  expenses: [{ id: 'e', category: '攤位費', amount: 500, note: '含電費' }],
  orders: [
    order({ seq: 1, discount: 20, cashReceived: 500, tag: '=1+1', note: '熟客, "老王"' }),
    order({ seq: 2, payment: 'linepay', createdAt: at(16, 59) }),
    order({ seq: 3, payment: null, servedAt: null }),
    order({ seq: 4, voidedAt: 9 }),
  ],
}
const rates = { linepay: 3, easywallet: 2 }

describe('每小時銷量', () => {
  it('依整點統計、補上空檔、不含作廢', () => {
    expect(hourlySales(shift)).toEqual([{ hour: 14, qty: 4 }, { hour: 15, qty: 0 }, { hour: 16, qty: 2 }])
  })
  it('沒有訂單時為空', () => expect(hourlySales({ orders: [] })).toEqual([]))
})

it('文字日報', () => {
  expect(dailyReport(shift, rates)).toBe(`【豆花日報】2026/12/26（六）
場次：12/26 華山市集

■ 總售出 6 碗
・花生：6 碗

■ 帳面總營收 NT$580
・現金：NT$280
・LINE Pay：NT$300
・悠遊付：NT$0
・未收款 1 筆：NT$300（未計入）

■ 支出 NT$749
・平台手續費：NT$9
・食材成本：NT$240
・雜支：NT$500
　- 攤位費 NT$500（含電費）

■ 預估淨利 -NT$169
■ 現金盤點：完全吻合`)
})

describe('CSV', () => {
  it('開頭有 UTF-8 BOM', () => {
    expect([...new TextEncoder().encode(toCsv([['中文']]))].slice(0, 3)).toEqual([0xef, 0xbb, 0xbf])
    expect(ordersCsv(shift).startsWith('\uFEFF場次,')).toBe(true)
    expect(summaryCsv(shift, rates).startsWith('\uFEFF類別,')).toBe(true)
  })
  it('跳脫逗號與引號，並避免文字被當成公式；負數維持數字', () => {
    expect(toCsv([['a,b', '他說"好"', '=1+1', -169]])).toBe('\uFEFF"a,b","他說""好""",\'=1+1,-169\r\n')
  })
  it('訂單明細：作廢與未收款不計入已收金額', () => {
    const rows = ordersCsv(shift).trim().split('\r\n')
    expect(rows).toHaveLength(5)
    expect(rows[1]).toBe(
      `12/26 華山市集,1,2026/12/26,14:05,'=1+1,花生×2,2,300,20,280,280,現金,500,220,80,"熟客, ""老王""",已出餐`,
    )
    expect(rows[3]).toContain(',300,0,300,0,未收款,')
    expect(rows[3]).toContain('未收款・待取餐')
    expect(rows[4]).toContain(',300,0,300,0,現金,,0,0,,已作廢')
  })
  it('場次總結與未盤點', () => {
    expect(summaryCsv(shift, rates)).toContain('損益,預估淨利,-169')
    expect(summaryCsv({ ...shift, closingCash: {} }, rates)).toContain('現金盤點,盤點差額,未盤點')
  })
  it('檔名不含斜線與空白', () => {
    expect(exportFilename(shift, '訂單明細')).toBe('20261226_12-26-華山市集_訂單明細.csv')
  })
})

describe('設定備份', () => {
  const settings = {
    ...DEFAULT_SETTINGS,
    menu: [{ id: 'a', name: '花生', price: 150, cost: 40, active: false }],
    feeRates: { linepay: 2.75, easywallet: 1 },
  }
  it('匯出後匯入完全相同', () => {
    expect(parseSettings(exportSettings(settings))).toEqual({ ok: true, settings })
    expect(parseSettings('\uFEFF' + exportSettings(settings) + '\n').ok).toBe(true)
  })
  it('拒絕不完整、不相關或較新版本的內容', () => {
    expect(parseSettings(exportSettings(settings).slice(0, -5)).ok).toBe(false)
    for (const text of ['', '{}', '[]', 'null', '{"app":"other","settings":{"menu":[]}}'])
      expect(parseSettings(text).ok).toBe(false)
    const newer = JSON.stringify({ ...JSON.parse(exportSettings(settings)), schemaVersion: 99 })
    expect(parseSettings(newer)).toMatchObject({ ok: false, error: expect.stringContaining('較新') })
  })
  it('拒絕錯誤的價格與費率', () => {
    const make = (menu: unknown, feeRates: unknown = settings.feeRates) =>
      JSON.stringify({ app: 'douhua-pos', schemaVersion: 1, settings: { menu, feeRates } })
    expect(parseSettings(make([{ name: '花生', price: '150', cost: 1 }])).ok).toBe(false)
    expect(parseSettings(make([{ name: '花生', price: -1, cost: 1 }])).ok).toBe(false)
    expect(parseSettings(make([{ name: '', price: 1, cost: 1 }])).ok).toBe(false)
    expect(parseSettings(make([null])).ok).toBe(false)
    expect(parseSettings(make([], { linepay: 300 })).ok).toBe(false)
  })
})

it('缺少編號的品項會補上不重複的編號', () => {
  const r = parseSettings(
    JSON.stringify({ app: 'douhua-pos', settings: { menu: [{ name: 'A', price: 1, cost: 0 }, { name: 'B', price: 2, cost: 0 }] } }),
  )
  expect(r.ok && new Set(r.settings.menu.map((m) => m.id)).size).toBe(2)
  expect(normalizeShift({ expenses: [{}, {}] })!.expenses.map((e) => e.id)).toEqual(['legacy-1', 'legacy-2'])
})
