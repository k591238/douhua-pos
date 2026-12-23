import { describe, expect, it } from 'vitest'
import { orderTotal, pendingOrders, soldBowls } from './orders'
import {
  DEFAULT_SETTINGS,
  EMPTY_DRAFT,
  normalizeDraft,
  normalizeHistory,
  normalizeSettings,
  normalizeShift,
} from './schema'

const item = { itemId: 'a', name: '花生', price: 80, cost: 25, qty: 2 }

describe('舊資料相容', () => {
  it('沒有資料或型別錯誤時使用預設值，不會拋錯', () => {
    for (const bad of [null, undefined, 'x', 3, []]) {
      expect(normalizeSettings(bad)).toEqual(DEFAULT_SETTINGS)
      expect(normalizeDraft(bad)).toEqual(EMPTY_DRAFT)
      expect(normalizeShift(bad)).toBeNull()
      expect(normalizeHistory(bad)).toEqual([])
    }
  })

  it('保留第一版設定，並丟棄已移除的零錢警戒線', () => {
    const menu = [{ id: 'a', name: '花生', price: 80, cost: 25, active: false }]
    const s = normalizeSettings({ menu, feeRates: { linepay: 2.5 }, expenseCategories: [], lowCash: { 100: 10 } })
    expect(s).toEqual({ menu, feeRates: { linepay: 2.5, easywallet: 2 }, expenseCategories: [] })
  })

  it('缺少欄位的舊場次可正常計算，且原有內容不變', () => {
    const s = normalizeShift({ id: 's', name: '舊場次', openedAt: 5, orders: [{ id: 'o', items: [item] }] })!
    expect(s).toMatchObject({ name: '舊場次', openedAt: 5, openingCash: {}, expenses: [], feeRates: null })
    expect(s.orders[0].items).toEqual([item])
    expect(orderTotal(s.orders[0])).toBe(160)
    expect(soldBowls(s)).toBe(2)
    expect(pendingOrders(s)).toHaveLength(1)
  })

  it('完整的資料讀入後完全不變', () => {
    const full = normalizeShift({ id: 's', orders: [{ id: 'o', items: [item], voidedAt: 9, tag: '12' }] })!
    expect(normalizeShift(JSON.parse(JSON.stringify(full)))).toEqual(full)
    expect(normalizeHistory([full])).toEqual([full])
  })
})
