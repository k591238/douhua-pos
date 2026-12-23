import { describe, expect, it } from 'vitest'
import type { Draft, MenuItem } from '../types'
import { parseIntInput, parseRate } from './format'
import { buildOrder, changeDue, discountAmount, orderTotal, paymentReady, pendingOrders, soldBowls } from './orders'
import { readJson, writeJson } from './storage'

const menu: MenuItem[] = [
  { id: 'a', name: '花生豆花', price: 80, cost: 25, active: true },
  { id: 'b', name: '抹茶豆花', price: 100, cost: 35, active: true },
  { id: 'c', name: '下架品', price: 50, cost: 10, active: false },
]
const draft = (patch: Partial<Draft> = {}): Draft => ({
  lines: [
    { itemId: 'a', qty: 2 },
    { itemId: 'b', qty: 1 },
  ],
  tag: '',
  discount: { kind: 'none' },
  note: '',
  payment: 'cash',
  unpaid: false,
  received: null,
  ...patch,
})
const meta = { id: 'x', seq: 1, now: 1000 }

describe('折讓', () => {
  it('不可超過小計、不可為負', () => {
    expect(discountAmount({ kind: 'amount', amount: 20 }, 260)).toBe(20)
    expect(discountAmount({ kind: 'amount', amount: 999 }, 260)).toBe(260)
    expect(discountAmount({ kind: 'amount', amount: -5 }, 260)).toBe(0)
    expect(discountAmount({ kind: 'comp' }, 260)).toBe(260)
  })
})

describe('打折', () => {
  const eighty = { kind: 'percent', pay: 80 } as const
  it('打八折，實收四捨五入到整數元', () => {
    expect(discountAmount(eighty, 200)).toBe(40)
    expect(200 - discountAmount(eighty, 200)).toBe(160)
    expect(99 - discountAmount(eighty, 99)).toBe(79) // 79.2
    expect(98 - discountAmount(eighty, 98)).toBe(78) // 78.4
    expect(97 - discountAmount(eighty, 97)).toBe(78) // 77.6
    expect(discountAmount(eighty, 0)).toBe(0)
  })
  it('訂單記錄實際折讓金額', () => {
    const o = buildOrder(draft({ discount: eighty }), menu, meta)!
    expect(o).toMatchObject({ discount: 52, payment: 'cash' })
    expect(orderTotal(o)).toBe(208)
  })
})

describe('成立訂單', () => {
  it('計算折讓後實收', () => {
    const o = buildOrder(draft({ discount: { kind: 'amount', amount: 20 }, received: 500 }), menu, meta)!
    expect(orderTotal(o)).toBe(240)
    expect(o).toMatchObject({ payment: 'cash', cashReceived: 500, paidAt: 1000, servedAt: null })
  })

  it('快照：之後修改菜單不影響既有訂單', () => {
    const live = menu.map((m) => ({ ...m }))
    const o = buildOrder(draft(), live, meta)!
    Object.assign(live[0], { name: '改名', price: 999, cost: 999 })
    expect(o.items[0]).toEqual({ itemId: 'a', name: '花生豆花', price: 80, cost: 25, qty: 2 })
    expect(orderTotal(o)).toBe(260)
  })

  it('全額招待自動標記招待，且忽略付款方式與未付款', () => {
    const o = buildOrder(draft({ discount: { kind: 'comp' }, unpaid: true, payment: null }), menu, meta)!
    expect(o).toMatchObject({ payment: 'comp', paidAt: 1000, discount: 260, cashReceived: null })
  })

  it('未付款訂單不記錄付款方式', () => {
    const o = buildOrder(draft({ unpaid: true, received: 500 }), menu, meta)!
    expect(o).toMatchObject({ payment: null, paidAt: null, cashReceived: null })
  })

  it('條件不足時不成立', () => {
    expect(buildOrder(draft({ lines: [] }), menu, meta)).toBeNull()
    expect(buildOrder(draft({ lines: [{ itemId: 'c', qty: 1 }] }), menu, meta)).toBeNull()
    expect(buildOrder(draft({ payment: null }), menu, meta)).toBeNull()
    expect(buildOrder(draft({ received: 100 }), menu, meta)).toBeNull()
  })
})

it('待取餐顯示的找零：以折讓後實收計算，非現金與未輸入為 0', () => {
  const change = (p: Partial<Draft>) => changeDue(buildOrder(draft(p), menu, meta)!)
  expect(change({ received: 500 })).toBe(240)
  expect(change({ received: 500, discount: { kind: 'amount', amount: 20 } })).toBe(260)
  expect(change({ received: 260 })).toBe(0)
  expect(change({ received: null })).toBe(0)
  expect(change({ payment: 'linepay' })).toBe(0)
  expect(change({ unpaid: true })).toBe(0)
  expect(change({ discount: { kind: 'comp' } })).toBe(0)
})

it('收現金額必須足夠，未輸入則視為剛好', () => {
  expect(paymentReady(260, 'cash', null)).toBe(true)
  expect(paymentReady(260, 'cash', 260)).toBe(true)
  expect(paymentReady(260, 'cash', 259)).toBe(false)
  expect(paymentReady(260, 'linepay', null)).toBe(true)
  expect(paymentReady(260, null, null)).toBe(false)
})

it('碗數含招待、不含作廢；待取餐不含已出餐與作廢', () => {
  const base = buildOrder(draft(), menu, meta)!
  const comp = buildOrder(draft({ discount: { kind: 'comp' } }), menu, meta)!
  const shift = { orders: [base, { ...comp, servedAt: 2 }, { ...base, voidedAt: 3 }] }
  expect(soldBowls(shift)).toBe(6)
  expect(pendingOrders(shift)).toEqual([base])
})

it('輸入解析', () => {
  expect(parseIntInput('１２0元')).toBe(120)
  expect(parseIntInput('')).toBeNull()
  expect(parseRate('2.75')).toBe(2.75)
  expect(parseRate('101')).toBeNull()
  expect(parseRate('abc')).toBeNull()
})

it('儲存：毀損資料另存備份，空間不足回報失敗', () => {
  const data = new Map([['k', '{oops']])
  const store = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  }
  expect(readJson(store, 'k')).toBeNull()
  expect([...data.keys()].some((k) => k.startsWith('k:corrupt:'))).toBe(true)
  const full = { ...store, setItem: () => { throw new Error('quota') } }
  expect(writeJson(full, 'k', 1)).toBe(false)
})
