export type PaidMethod = 'cash' | 'linepay' | 'easywallet'
/** comp = 全額招待（實收 $0） */
export type PaymentMethod = PaidMethod | 'comp'

export interface MenuItem {
  id: string
  name: string
  price: number
  cost: number
  active: boolean
}

/** 訂單成立當下的快照，之後改菜單不得影響這裡 */
export interface OrderItem {
  itemId: string
  name: string
  price: number
  cost: number
  qty: number
}

export interface Order {
  id: string
  /** 場次內流水號 */
  seq: number
  createdAt: number
  /** 號碼牌，未使用為空字串 */
  tag: string
  items: OrderItem[]
  /** 折讓金額；全額招待時等於小計 */
  discount: number
  note: string
  /** null = 尚未收款 */
  payment: PaymentMethod | null
  paidAt: number | null
  /** 現金實際收到的金額，未輸入為 null */
  cashReceived: number | null
  servedAt: number | null
  voidedAt: number | null
}

export const DENOMINATIONS = [1000, 500, 100, 50, 10, 5, 1] as const
export type Denomination = (typeof DENOMINATIONS)[number]
export type CashCount = Partial<Record<Denomination, number>>

export interface Expense {
  id: string
  category: string
  amount: number
  note: string
}

export interface FeeRates {
  /** 百分比，3 代表 3% */
  linepay: number
  easywallet: number
}

export interface Shift {
  id: string
  name: string
  openedAt: number
  closedAt: number | null
  orders: Order[]
  openingCash: CashCount
  closingCash: CashCount
  expenses: Expense[]
  /** 封存時寫入當下費率；進行中的場次為 null，使用設定頁費率 */
  feeRates: FeeRates | null
}

export const LOW_CASH_DENOMINATIONS = [100, 50, 10] as const
export type LowCashDenomination = (typeof LOW_CASH_DENOMINATIONS)[number]

export interface Settings {
  menu: MenuItem[]
  feeRates: FeeRates
  expenseCategories: string[]
  lowCash: Record<LowCashDenomination, number>
}

export type Discount = { kind: 'none' } | { kind: 'amount'; amount: number } | { kind: 'comp' }

/** 尚未成立的訂單。會存檔，切換分頁或 App 被系統關閉都不會遺失 */
export interface Draft {
  lines: { itemId: string; qty: number }[]
  tag: string
  discount: Discount
  note: string
  payment: PaidMethod | null
  unpaid: boolean
  received: number | null
}
