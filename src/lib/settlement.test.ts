import { describe, expect, it } from 'vitest'
import type { Expense, Order, PaymentMethod, Shift } from '../types'
import { diffLabel, money } from './format'
import { soldBowls } from './orders'
import { cashTotal, isCounted, itemSales, platformFee, settle } from './settlement'

const rates = { linepay: 3, easywallet: 2 }
const peanut = { itemId: 'a', name: '花生', price: 150, cost: 40 }
const matcha = { itemId: 'b', name: '抹茶', price: 200, cost: 60 }

let seq = 0
const order = (payment: PaymentMethod | null, items: Order['items'], patch: Partial<Order> = {}): Order => ({
  id: `o${++seq}`,
  seq,
  createdAt: 0,
  tag: '',
  items,
  discount: 0,
  note: '',
  payment,
  paidAt: null,
  cashReceived: null,
  servedAt: null,
  voidedAt: null,
  ...patch,
})
const expense = (amount: number): Expense => ({ id: `e${amount}`, category: '雜支', amount, note: '' })
const shift = (patch: Partial<Shift>) => ({ orders: [], expenses: [], openingCash: {}, closingCash: {}, ...patch })

describe('現金清點', () => {
  it('七種面額加總', () => {
    expect(cashTotal({ 1000: 1, 500: 2, 100: 3, 50: 4, 10: 5, 5: 6, 1: 7 })).toBe(2587)
    expect(cashTotal({})).toBe(0)
  })
  it('未清點與清點為 0 不同', () => {
    expect(isCounted({})).toBe(false)
    expect(isCounted({ 100: 0 })).toBe(true)
  })
})

describe('平台手續費', () => {
  it('四捨五入到整數元', () => {
    expect(platformFee(1000, 3)).toBe(30)
    expect(platformFee(150, 3)).toBe(5) // 4.5
    expect(platformFee(140, 3)).toBe(4) // 4.2
    expect(platformFee(0, 3)).toBe(0)
    expect(platformFee(999, 0)).toBe(0)
  })
  it('小數費率不受浮點誤差影響', () => {
    expect((3000 * 1.15) / 100).toBeLessThan(34.5) // 直接相乘的誤差
    expect(platformFee(3000, 1.15)).toBe(35)
    expect(platformFee(200, 2.75)).toBe(6) // 5.5
  })
})

describe('結算總表', () => {
  // 手算：現金 150×2−20=280、LINE Pay 200+150=350、悠遊付 200×3=600
  const day = shift({
    orders: [
      order('cash', [{ ...peanut, qty: 2 }], { discount: 20, cashReceived: 500 }),
      order('linepay', [{ ...matcha, qty: 1 }, { ...peanut, qty: 1 }]),
      order('easywallet', [{ ...matcha, qty: 3 }]),
      order('comp', [{ ...matcha, qty: 1 }], { discount: 200 }),
      order(null, [{ ...peanut, qty: 1 }]),
      order('cash', [{ ...matcha, qty: 9 }], { voidedAt: 1 }),
    ],
    expenses: [expense(500), expense(120)],
    openingCash: { 100: 10, 10: 20 }, // 1200
    closingCash: { 1000: 1, 100: 4, 10: 8 }, // 1480
  })
  const s = settle(day, rates)

  it('營收扣除折讓，不含作廢與未收款', () => {
    expect(s.revenue).toEqual({ cash: 280, linepay: 350, easywallet: 600, total: 1230 })
  })
  it('手續費分開四捨五入後相加', () => {
    expect(s.fees).toEqual({ linepay: 11, easywallet: 12, total: 23 }) // 10.5 → 11
  })
  it('碗數與成本包含招待、折讓、未收款，不含作廢', () => {
    expect(s.bowls).toBe(9)
    expect(s.bowls).toBe(soldBowls(day))
    expect(s.cost).toBe(4 * 40 + 5 * 60)
  })
  it('淨利 = 營收 − 手續費 − 成本 − 雜支', () => {
    expect(s.expenses).toBe(620)
    expect(s.profit).toBe(1230 - 23 - 460 - 620)
  })
  it('未收款另外列出', () => {
    expect(s.unpaid).toEqual({ count: 1, total: 150 })
  })
  it('現金盤點完全吻合', () => {
    expect(s.cash).toEqual({
      opening: 1200,
      openingCounted: true,
      closing: 1480,
      net: 280,
      expected: 280,
      diff: 0,
    })
  })
  it('現金溢收與短少', () => {
    expect(settle({ ...day, closingCash: { 1000: 1, 100: 5 } }, rates).cash.diff).toBe(20)
    expect(settle({ ...day, closingCash: { 1000: 1, 100: 4 } }, rates).cash.diff).toBe(-80)
  })
  it('還沒盤點時沒有差額，不會誤報短少', () => {
    expect(settle({ ...day, closingCash: {} }, rates).cash).toMatchObject({ closing: null, net: null, diff: null })
  })
  it('空場次全部為 0', () => {
    expect(settle(shift({}), rates)).toMatchObject({ bowls: 0, profit: 0, cost: 0, revenue: { total: 0 } })
  })
  it('全部招待時淨利為負', () => {
    const free = shift({ orders: [order('comp', [{ ...peanut, qty: 2 }], { discount: 300 })] })
    expect(settle(free, rates).profit).toBe(-80)
  })
})

it('品項銷量由多到少，改名後合併顯示最新名稱', () => {
  const orders = [
    order('cash', [{ ...peanut, qty: 1 }, { ...matcha, qty: 2 }]),
    order('cash', [{ ...peanut, name: '花生（大）', price: 999, qty: 4 }]),
  ]
  expect(itemSales({ orders })).toEqual([
    { key: 'a', name: '花生（大）', qty: 5 },
    { key: 'b', name: '抹茶', qty: 2 },
  ])
})

it('金額與差額文字', () => {
  expect(money(1230)).toBe('NT$1,230')
  expect(money(-80)).toBe('-NT$80')
  expect(diffLabel(0)).toBe('完全吻合')
  expect(diffLabel(20)).toBe('溢收 +$20')
  expect(diffLabel(-1080)).toBe('短少 -$1,080')
})
