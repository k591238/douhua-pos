export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

/** 讀取失敗（JSON 毀損）時，把原始內容另存一份再回傳 null，避免之後被覆蓋而無法救回 */
export function readJson<T>(store: KeyValueStore, key: string): T | null {
  const raw = store.getItem(key)
  if (raw === null) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    try {
      store.setItem(`${key}:corrupt:${Date.now()}`, raw)
    } catch {
      // 空間不足時無法備份，仍讓 App 能開啟
    }
    return null
  }
}

/** iOS 每個網站約 5 MB；含中文的內容每字佔 2 位元組 */
const LIMIT_BYTES = 5 * 1024 * 1024

/** 已使用空間的估計百分比（0～100） */
export function storageUsage(store: Storage): number {
  const size = (s: string) => (/[^\0-\xff]/.test(s) ? s.length * 2 : s.length)
  let bytes = 0
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i)!
    bytes += size(key) + size(store.getItem(key) ?? '')
  }
  return Math.min(100, Math.ceil((bytes / LIMIT_BYTES) * 100))
}

export function writeJson(store: KeyValueStore, key: string, value: unknown): boolean {
  try {
    store.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
