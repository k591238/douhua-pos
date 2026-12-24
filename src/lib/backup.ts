import type { Settings, Shift } from '../types'
import { normalizeHistory, normalizeSettings, normalizeShift, SCHEMA_VERSION } from './schema'
import { readJson, type KeyValueStore } from './storage'

const APP = 'douhua-pos'

export const exportSettings = (settings: Settings) =>
  JSON.stringify({ app: APP, kind: 'settings', schemaVersion: SCHEMA_VERSION, settings }, null, 2)

export interface AllData {
  settings: Settings
  shift: Shift | null
  history: Shift[]
}

/** 完整備份：菜單、進行中的場次與所有歷史場次 */
export const exportAll = (data: AllData, exportedAt: number) =>
  JSON.stringify({ app: APP, kind: 'full', schemaVersion: SCHEMA_VERSION, exportedAt, ...data })

/** 程式出錯時使用：直接打包儲存內容，不經過任何可能再次出錯的處理 */
export const exportRaw = (store: KeyValueStore) => {
  const read = (key: string) => readJson<unknown>(store, `douhua:v1:${key}`)
  return JSON.stringify({
    app: APP,
    kind: 'full',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: Date.now(),
    settings: read('settings') ?? { menu: [] },
    shift: read('shift'),
    history: read('history') ?? [],
  })
}

export type ImportResult = { ok: true; settings: Settings } | { ok: false; error: string }

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isAmount = (v: unknown) => Number.isInteger(v) && (v as number) >= 0
const isRate = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 100

/** 匯入會取代現有菜單，因此內容有任何疑慮就拒絕，不做猜測 */
export function parseSettings(text: string): ImportResult {
  const fail = (error: string): ImportResult => ({ ok: false, error })
  let data: unknown
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, '').trim())
  } catch {
    return fail('內容不完整或不是備份檔，請確認整份都有複製到。')
  }
  if (!isObject(data) || data.app !== APP || !isObject(data.settings) || !Array.isArray(data.settings.menu))
    return fail('這不是本 App 的設定備份。')
  if (typeof data.schemaVersion === 'number' && data.schemaVersion > SCHEMA_VERSION)
    return fail('這份備份來自較新的版本，請先更新 App 再匯入。')

  const settings = normalizeSettings(data.settings)
  const bad = settings.menu.findIndex(
    (m) => typeof m.name !== 'string' || !m.name.trim() || !isAmount(m.price) || !isAmount(m.cost),
  )
  if (bad >= 0 || settings.menu.length !== data.settings.menu.length)
    return fail(`菜單第 ${bad >= 0 ? bad + 1 : '?'} 個品項的資料不正確，沒有匯入。`)
  if (!isRate(settings.feeRates.linepay) || !isRate(settings.feeRates.easywallet))
    return fail('手續費率不正確，沒有匯入。')
  // 編號重複會讓編輯、下架同時影響兩個品項
  const ids = new Set<unknown>()
  settings.menu = settings.menu.map((m, i) => {
    const id = typeof m.id === 'string' && m.id && !ids.has(m.id) ? m.id : `import-${i + 1}`
    ids.add(id)
    return { ...m, id, active: m.active !== false }
  })
  return { ok: true, settings }
}

const isValidShift = (v: unknown) =>
  isObject(v) &&
  typeof v.id === 'string' &&
  typeof v.name === 'string' &&
  Number.isFinite(v.openedAt) &&
  Array.isArray(v.orders) &&
  v.orders.every(
    (o) =>
      isObject(o) &&
      Number.isFinite(o.createdAt) &&
      Number.isFinite(o.discount) &&
      Array.isArray(o.items) &&
      o.items.every((i) => isObject(i) && typeof i.name === 'string' && [i.price, i.cost, i.qty].every(isAmount)),
  ) &&
  (v.expenses === undefined ||
    (Array.isArray(v.expenses) && v.expenses.every((e) => isObject(e) && isAmount(e.amount))))

export type BackupResult = (AllData & { ok: true; full: boolean; exportedAt: number }) | { ok: false; error: string }

/** 同時支援「只有菜單」與「完整備份」。任何一個場次有問題就整份拒絕 */
export function parseBackup(text: string): BackupResult {
  const parsed = parseSettings(text)
  if (!parsed.ok) return parsed
  const data = JSON.parse(text.replace(/^\uFEFF/, '').trim()) as Record<string, unknown>
  const exportedAt = Number.isFinite(data.exportedAt) ? (data.exportedAt as number) : Date.now()
  if (data.kind !== 'full')
    return { ok: true, full: false, exportedAt, settings: parsed.settings, shift: null, history: [] }
  const history = Array.isArray(data.history) ? data.history : []
  if (![...history, ...(data.shift ? [data.shift] : [])].every(isValidShift))
    return { ok: false, error: '備份中有場次資料不完整，沒有匯入。' }
  return {
    ok: true,
    full: true,
    exportedAt,
    settings: parsed.settings,
    shift: normalizeShift(data.shift),
    history: normalizeHistory(history),
  }
}
