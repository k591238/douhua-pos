import { DENOMINATIONS, type CashCount, type FeeRates, type PaidMethod, type Shift } from '../types'
import { orderTotal } from './orders'

/** Σ(幣值 × 數量) */
export const cashTotal = (count: CashCount) =>
  DENOMINATIONS.reduce((sum, d) => sum + d * (count[d] ?? 0), 0)

/** 只要填過任一面額（包含填 0）就算清點過，用來區分「還沒清點」與「清點結果為 0」 */
export const isCounted = (count: CashCount) => DENOMINATIONS.some((d) => count[d] !== undefined)

/**
 * 四捨五入到整數元。費率先換成整數（最多兩位小數）再計算，
 * 避免浮點誤差，例如 3000 × 1.15% 應為 34.5 → 35，直接相乘會得到 34
 */
export const platformFee = (total: number, ratePercent: number) =>
  Math.round((total * Math.round(ratePercent * 100)) / 10_000)

export interface ItemSales {
  key: string
  name: string
  qty: number
}

/** 各品項銷量，由多到少。同一品項中途改名時合併，並顯示最新名稱 */
export function itemSales(shift: Pick<Shift, 'orders'>): ItemSales[] {
  const map = new Map<string, ItemSales>()
  for (const order of shift.orders) {
    if (order.voidedAt !== null) continue
    for (const item of order.items) {
      const key = item.itemId || item.name
      map.set(key, { key, name: item.name, qty: (map.get(key)?.qty ?? 0) + item.qty })
    }
  }
  return [...map.values()].sort((a, b) => b.qty - a.qty)
}

export interface Settlement {
  items: ItemSales[]
  bowls: number
  revenue: Record<PaidMethod, number> & { total: number }
  fees: { linepay: number; easywallet: number; total: number }
  cost: number
  expenses: number
  profit: number
  /** 尚未收款的有效訂單：不計入營收，但成本已計入 */
  unpaid: { count: number; total: number }
  cash: {
    opening: number
    openingCounted: boolean
    /** 以下三項在收攤盤點前為 null */
    closing: number | null
    net: number | null
    diff: number | null
    /** 帳面現金應收 */
    expected: number
  }
}

export function settle(
  shift: Pick<Shift, 'orders' | 'expenses' | 'openingCash' | 'closingCash'>,
  rates: FeeRates,
): Settlement {
  const valid = shift.orders.filter((o) => o.voidedAt === null)
  const revenueOf = (method: PaidMethod) =>
    valid.reduce((sum, o) => (o.payment === method ? sum + orderTotal(o) : sum), 0)

  const cash = revenueOf('cash')
  const linepay = revenueOf('linepay')
  const easywallet = revenueOf('easywallet')
  const revenue = { cash, linepay, easywallet, total: cash + linepay + easywallet }

  const linepayFee = platformFee(linepay, rates.linepay)
  const easywalletFee = platformFee(easywallet, rates.easywallet)
  const fees = { linepay: linepayFee, easywallet: easywalletFee, total: linepayFee + easywalletFee }

  const cost = valid.reduce((sum, o) => o.items.reduce((s, i) => s + i.cost * i.qty, sum), 0)
  const expenses = shift.expenses.reduce((sum, e) => sum + e.amount, 0)
  const unpaidOrders = valid.filter((o) => o.payment === null)
  const items = itemSales(shift)

  const opening = cashTotal(shift.openingCash)
  const closing = isCounted(shift.closingCash) ? cashTotal(shift.closingCash) : null
  const net = closing === null ? null : closing - opening

  return {
    items,
    bowls: items.reduce((sum, i) => sum + i.qty, 0),
    revenue,
    fees,
    cost,
    expenses,
    profit: revenue.total - fees.total - cost - expenses,
    unpaid: {
      count: unpaidOrders.length,
      total: unpaidOrders.reduce((sum, o) => sum + orderTotal(o), 0),
    },
    cash: {
      opening,
      openingCounted: isCounted(shift.openingCash),
      closing,
      net,
      expected: cash,
      diff: net === null ? null : net - cash,
    },
  }
}
