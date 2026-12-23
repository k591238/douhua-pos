import { useSyncExternalStore } from 'react'
import { buildOrder } from './lib/orders'
import { readJson, writeJson } from './lib/storage'
import type { Draft, Order, PaidMethod, Settings, Shift } from './types'

interface Persisted {
  settings: Settings
  shift: Shift | null
  history: Shift[]
  draft: Draft
}

interface State extends Persisted {
  /** 最近一次寫入 localStorage 失敗 */
  saveFailed: boolean
}

const KEYS: Record<keyof Persisted, string> = {
  settings: 'douhua:v1:settings',
  shift: 'douhua:v1:shift',
  history: 'douhua:v1:history',
  draft: 'douhua:v1:draft',
}
const SLICES = Object.keys(KEYS) as (keyof Persisted)[]

const DEFAULT_SETTINGS: Settings = {
  menu: [],
  feeRates: { linepay: 3, easywallet: 2 },
  expenseCategories: ['攤位費', '工資', '停車費', '冰塊/耗材', '雜支'],
  lowCash: { 100: 10, 50: 10, 10: 20 },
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

function load(): Persisted {
  return {
    settings: { ...DEFAULT_SETTINGS, ...readJson<Settings>(localStorage, KEYS.settings) },
    shift: readJson<Shift>(localStorage, KEYS.shift),
    history: readJson<Shift[]>(localStorage, KEYS.history) ?? [],
    draft: { ...EMPTY_DRAFT, ...readJson<Draft>(localStorage, KEYS.draft) },
  }
}

let state: State = { ...load(), saveFailed: false }
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function update(patch: Partial<Persisted>) {
  const next = { ...state, ...patch }
  // 曾寫入失敗時重寫全部，確保磁碟與畫面一致
  const dirty = SLICES.filter((k) => state.saveFailed || next[k] !== state[k])
  const ok = dirty.map((k) => writeJson(localStorage, KEYS[k], next[k])).every(Boolean)
  state = { ...next, saveFailed: !ok }
  emit()
}

// 同一台裝置不小心開了兩個分頁時，保持資料同步，避免互相覆蓋
window.addEventListener('storage', (e) => {
  if (e.key === null || Object.values(KEYS).includes(e.key)) {
    state = { ...load(), saveFailed: state.saveFailed }
    emit()
  }
})

export const useStore = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )

// 不用 crypto.randomUUID：以區網 http 在手機測試時不是安全環境，該函式不存在
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10)

export const updateSettings = (patch: Partial<Settings>) =>
  update({ settings: { ...state.settings, ...patch } })

export function openShift(name: string) {
  if (state.shift) return
  update({
    shift: {
      id: newId(),
      name,
      openedAt: Date.now(),
      closedAt: null,
      orders: [],
      openingCash: {},
      closingCash: {},
      expenses: [],
      feeRates: null,
    },
  })
}

export function renameShift(name: string) {
  if (state.shift) update({ shift: { ...state.shift, name } })
}

export const setDraft = (draft: Draft) => update({ draft })

export function changeQty(itemId: string, delta: number) {
  const { draft } = state
  const exists = draft.lines.some((l) => l.itemId === itemId)
  const lines = exists
    ? draft.lines.map((l) => (l.itemId === itemId ? { ...l, qty: l.qty + delta } : l))
    : [...draft.lines, { itemId, qty: delta }]
  // 金額改變，先前選的收現金額不再有效
  update({ draft: { ...draft, lines: lines.filter((l) => l.qty > 0), received: null } })
}

/** 成立訂單並清空購物車。條件不足（含重複點擊）回傳 null */
export function submitDraft(): Order | null {
  const { shift, draft, settings } = state
  if (!shift) return null
  const order = buildOrder(draft, settings.menu, {
    id: newId(),
    seq: shift.orders.length + 1,
    now: Date.now(),
  })
  if (!order) return null
  update({ shift: { ...shift, orders: [...shift.orders, order] }, draft: EMPTY_DRAFT })
  return order
}

function patchOrder(id: string, patch: (o: Order) => Partial<Order>) {
  const { shift } = state
  if (!shift) return
  update({
    shift: { ...shift, orders: shift.orders.map((o) => (o.id === id ? { ...o, ...patch(o) } : o)) },
  })
}

/** 未收款的訂單不可出餐，必須先補收款 */
export const serveOrder = (id: string) =>
  patchOrder(id, (o) => (o.payment === null ? {} : { servedAt: Date.now() }))

export const unserveOrder = (id: string) => patchOrder(id, () => ({ servedAt: null }))

export const collectPayment = (id: string, method: PaidMethod, received: number | null) =>
  patchOrder(id, () => ({
    payment: method,
    paidAt: Date.now(),
    cashReceived: method === 'cash' ? received : null,
  }))
