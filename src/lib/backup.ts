import type { Settings } from '../types'
import { normalizeSettings, SCHEMA_VERSION } from './schema'

const APP = 'douhua-pos'

export const exportSettings = (settings: Settings) =>
  JSON.stringify({ app: APP, kind: 'settings', schemaVersion: SCHEMA_VERSION, settings }, null, 2)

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
  return { ok: true, settings }
}
