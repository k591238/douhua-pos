import { EMPTY_DRAFT } from './schema'
import type { Discount, Draft, MenuItem, Order, OrderItem, PaidMethod, Shift } from '../types'

export const subtotal = (items: Pick<OrderItem, 'price' | 'qty'>[]) =>
  items.reduce((sum, i) => sum + i.price * i.qty, 0)

export const bowls = (items: Pick<OrderItem, 'qty'>[]) => items.reduce((sum, i) => sum + i.qty, 0)

/** 折讓不可超過小計，實收不會變負數 */
export function discountAmount(discount: Discount, sub: number): number {
  if (discount.kind === 'comp') return sub
  // 打折後的實收四捨五入到整數元
  if (discount.kind === 'percent') return sub - Math.round((sub * discount.pay) / 100)
  if (discount.kind === 'amount') return Math.min(Math.max(discount.amount, 0), sub)
  return 0
}

export const orderTotal = (o: Pick<Order, 'items' | 'discount'>) => subtotal(o.items) - o.discount

/** 應找零；非現金、未輸入收現金額或剛好時為 0 */
export const changeDue = (o: Pick<Order, 'items' | 'discount' | 'payment' | 'cashReceived'>) =>
  o.payment === 'cash' && o.cashReceived !== null ? Math.max(0, o.cashReceived - orderTotal(o)) : 0

/** 今日已售碗數：含招待，不含作廢 */
export const soldBowls = (shift: Pick<Shift, 'orders'>) =>
  shift.orders.reduce((sum, o) => (o.voidedAt === null ? sum + bowls(o.items) : sum), 0)

export const pendingOrders = (shift: Pick<Shift, 'orders'>) =>
  shift.orders.filter((o) => o.servedAt === null && o.voidedAt === null)

/** 購物車 → 含當下品名、售價、成本的快照。已下架或不存在的品項會略過 */
export function draftItems(draft: Draft, menu: MenuItem[]): OrderItem[] {
  return draft.lines.flatMap(({ itemId, qty }) => {
    const item = menu.find((m) => m.id === itemId && m.active)
    return item && qty > 0
      ? [{ itemId, name: item.name, price: item.price, cost: item.cost, qty }]
      : []
  })
}

/**
 * 增減購物車品項。購物車變空就全部重設，
 * 否則上一位客人的折讓、招待或備註會套用到下一位
 */
export function changeDraftQty(draft: Draft, menu: MenuItem[], itemId: string, delta: number): Draft {
  // 已下架的品項在畫面上看不到，視為不存在
  const visible = draft.lines.filter((l) => menu.some((m) => m.id === l.itemId && m.active))
  const base = visible.length > 0 ? draft : EMPTY_DRAFT
  const lines = (
    visible.some((l) => l.itemId === itemId)
      ? visible.map((l) => (l.itemId === itemId ? { ...l, qty: l.qty + delta } : l))
      : [...visible, { itemId, qty: delta }]
  ).filter((l) => l.qty > 0)
  // 金額改變，先前選的收現金額不再有效
  return lines.length > 0 ? { ...base, lines, received: null } : EMPTY_DRAFT
}

export function draftTotals(draft: Draft, menu: MenuItem[]) {
  const items = draftItems(draft, menu)
  const sub = subtotal(items)
  const discount = discountAmount(draft.discount, sub)
  return { items, count: bowls(items), sub, discount, total: sub - discount }
}

/** 收款資訊是否足以成立／補收。現金可不輸入收現金額，但輸入了就必須足夠 */
export const paymentReady = (total: number, method: PaidMethod | null, received: number | null) =>
  method !== null && (method !== 'cash' || received === null || received >= total)

export const draftReady = (draft: Draft, menu: MenuItem[]) => {
  const { count, total } = draftTotals(draft, menu)
  return (
    count > 0 && (total === 0 || draft.unpaid || paymentReady(total, draft.payment, draft.received))
  )
}

export function buildOrder(
  draft: Draft,
  menu: MenuItem[],
  meta: { id: string; seq: number; now: number },
): Order | null {
  if (!draftReady(draft, menu)) return null
  const { items, discount, total } = draftTotals(draft, menu)
  const payment = total === 0 ? 'comp' : draft.unpaid ? null : draft.payment
  return {
    id: meta.id,
    seq: meta.seq,
    createdAt: meta.now,
    tag: draft.tag.trim(),
    items,
    discount,
    note: draft.note.trim(),
    payment,
    paidAt: payment === null ? null : meta.now,
    cashReceived: payment === 'cash' ? draft.received : null,
    servedAt: null,
    voidedAt: null,
  }
}
