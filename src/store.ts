import { useSyncExternalStore } from 'react'
import { buildOrder, changeDraftQty } from './lib/orders'
import {
  EMPTY_DRAFT,
  normalizeDraft,
  normalizeHistory,
  normalizeSettings,
  normalizeShift,
  SCHEMA_VERSION,
} from './lib/schema'
import { sortShifts } from './lib/shift'
import { readJson, writeJson } from './lib/storage'
import type { CashCount, Draft, Expense, Order, PaidMethod, Settings, Shift } from './types'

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

const VERSION_KEY = 'douhua:schemaVersion'

function load(): Persisted {
  const read = (key: keyof Persisted) => readJson<unknown>(localStorage, KEYS[key])
  const shift = normalizeShift(read('shift'))
  return {
    settings: normalizeSettings(read('settings')),
    shift,
    // 封存途中若 App 被關閉，同一場次可能兩邊都有，以進行中的為準
    history: normalizeHistory(read('history')).filter((s) => s.id !== shift?.id),
    draft: normalizeDraft(read('draft')),
  }
}

let state: State = { ...load(), saveFailed: false }
// 供未來改版判斷是否需要轉換；第一版沒有寫入版本號，等同版本 1
if (localStorage.getItem(VERSION_KEY) === null) writeJson(localStorage, VERSION_KEY, SCHEMA_VERSION)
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

export const updateSettings = (patch: Partial<Settings> | ((s: Settings) => Partial<Settings>)) =>
  update({
    settings: { ...state.settings, ...(typeof patch === 'function' ? patch(state.settings) : patch) },
  })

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

/**
 * 封存目前場次並清空點餐資料。先確定歷史紀錄寫入成功，才移除進行中的場次；
 * 失敗時（例如儲存空間不足）完全不變更，回傳 null
 */
export function archiveShift(): Shift | null {
  const { shift, settings, history } = state
  if (!shift) return null
  const closed: Shift = { ...shift, closedAt: Date.now(), feeRates: { ...(shift.feeRates ?? settings.feeRates) } }
  const next = sortShifts([...history, closed])
  if (!writeJson(localStorage, KEYS.history, next)) return null
  update({ history: next, shift: null, draft: EMPTY_DRAFT })
  return closed
}

/** 重新開啟已封存的場次。已有進行中的場次時不可使用。keepRates：沿用封存時的費率 */
export function reopenShift(id: string, keepRates = false) {
  const closed = state.history.find((s) => s.id === id)
  if (!closed || state.shift) return
  update({
    shift: { ...closed, closedAt: null, feeRates: keepRates ? closed.feeRates : null },
    history: state.history.filter((s) => s.id !== id),
  })
}

export const deleteShift = (id: string) => update({ history: state.history.filter((s) => s.id !== id) })

export const restoreShift = (shift: Shift) => {
  if (!state.history.some((s) => s.id === shift.id)) update({ history: sortShifts([...state.history, shift]) })
}

/** 匯入備份。先確定最大的歷史紀錄寫得進去，失敗時完全不變更 */
export function importData(data: Pick<Persisted, 'settings' | 'shift' | 'history'>): boolean {
  if (!writeJson(localStorage, KEYS.history, data.history)) return false
  update(data)
  return true
}

const patchShift = (patch: (s: Shift) => Partial<Shift>) => {
  if (state.shift) update({ shift: { ...state.shift, ...patch(state.shift) } })
}

/** 開攤本金／收攤盤點：逐項即時存檔，清點到一半被打斷也不會遺失 */
export const setCashCount = (field: 'openingCash' | 'closingCash', count: CashCount) =>
  patchShift(() => ({ [field]: count }))

/** 依 id 新增或更新一筆支出 */
export const saveExpense = (expense: Expense) =>
  patchShift(({ expenses }) => ({
    expenses: expenses.some((e) => e.id === expense.id)
      ? expenses.map((e) => (e.id === expense.id ? expense : e))
      : [...expenses, expense],
  }))

export const deleteExpense = (id: string) =>
  patchShift(({ expenses }) => ({ expenses: expenses.filter((e) => e.id !== id) }))

export const setDraft = (draft: Draft) => update({ draft })

export const changeQty = (itemId: string, delta: number) =>
  update({ draft: changeDraftQty(state.draft, state.settings.menu, itemId, delta) })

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

/** 作廢：保留紀錄，但不計入碗數、營收與成本 */
export const voidOrder = (id: string) => patchOrder(id, () => ({ voidedAt: Date.now() }))

export const unvoidOrder = (id: string) => patchOrder(id, () => ({ voidedAt: null }))

/** 事後更正付款方式。收現金額不明，因此清空 */
export const changePayment = (id: string, method: PaidMethod) =>
  patchOrder(id, () => ({ payment: method, cashReceived: null }))

/** 還原成先前的訂單內容，供「復原」使用 */
export const restoreOrder = (order: Order) => patchOrder(order.id, () => order)

export const collectPayment = (id: string, method: PaidMethod, received: number | null) =>
  patchOrder(id, () => ({
    payment: method,
    paidAt: Date.now(),
    cashReceived: method === 'cash' ? received : null,
  }))
