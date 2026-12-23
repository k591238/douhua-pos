import type { Draft, FeeRates, MenuItem, Order, OrderItem, Settings, Shift } from '../types'

/**
 * 資料結構版本。改變既有欄位的「意義」時才 +1，並在讀取前加上對應的轉換；
 * 單純新增欄位只要在下方 normalize* 補預設值即可。
 */
export const SCHEMA_VERSION = 1

export const DEFAULT_SETTINGS: Settings = {
  menu: [],
  feeRates: { linepay: 3, easywallet: 2 },
  expenseCategories: ['攤位費', '工資', '停車費', '冰塊/耗材', '雜支'],
}

export const EMPTY_DRAFT: Draft = {
  lines: [],
  tag: '',
  discount: { kind: 'none' },
  note: '',
  payment: null,
  unpaid: false,
  received: null,
}

type Raw = Record<string, unknown>
const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const list = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter(isObject) : [])

const feeRates = (v: unknown): FeeRates => ({
  ...DEFAULT_SETTINGS.feeRates,
  ...(isObject(v) ? (v as Partial<FeeRates>) : {}),
})

const menuItem = (v: Raw, index: number) =>
  ({ id: `legacy-${index + 1}`, name: '未命名品項', price: 0, cost: 0, active: true, ...v }) as MenuItem

export function normalizeSettings(raw: unknown): Settings {
  if (!isObject(raw)) return DEFAULT_SETTINGS
  // 只挑出目前使用的欄位，已移除的舊設定（如零錢警戒線）不再帶著走
  return {
    menu: list(raw.menu).map(menuItem),
    feeRates: feeRates(raw.feeRates),
    expenseCategories: Array.isArray(raw.expenseCategories)
      ? raw.expenseCategories.filter((c) => typeof c === 'string')
      : DEFAULT_SETTINGS.expenseCategories,
  }
}

const orderItem = (v: Raw) =>
  ({ itemId: '', name: '未命名品項', price: 0, cost: 0, qty: 0, ...v }) as OrderItem

const order = (v: Raw, index: number) =>
  ({
    id: `legacy-${index + 1}`,
    seq: index + 1,
    createdAt: 0,
    tag: '',
    discount: 0,
    note: '',
    payment: null,
    paidAt: null,
    cashReceived: null,
    servedAt: null,
    voidedAt: null,
    ...v,
    items: list(v.items).map(orderItem),
  }) as Order

export function normalizeShift(raw: unknown): Shift | null {
  if (!isObject(raw)) return null
  return {
    id: 'legacy',
    name: '未命名場次',
    openedAt: 0,
    closedAt: null,
    ...raw,
    orders: list(raw.orders).map(order),
    openingCash: isObject(raw.openingCash) ? raw.openingCash : {},
    closingCash: isObject(raw.closingCash) ? raw.closingCash : {},
    expenses: list(raw.expenses).map((e, i) => ({
      id: `legacy-${i + 1}`,
      category: '雜支',
      amount: 0,
      note: '',
      ...e,
    })),
    feeRates: isObject(raw.feeRates) ? feeRates(raw.feeRates) : null,
  } as Shift
}

export const normalizeHistory = (raw: unknown): Shift[] =>
  list(raw).flatMap((s) => normalizeShift(s) ?? [])

export function normalizeDraft(raw: unknown): Draft {
  if (!isObject(raw)) return EMPTY_DRAFT
  const draft = { ...EMPTY_DRAFT, ...raw } as Draft
  return {
    ...draft,
    lines: list(raw.lines) as unknown as Draft['lines'],
    discount: isObject(raw.discount) ? draft.discount : EMPTY_DRAFT.discount,
  }
}
