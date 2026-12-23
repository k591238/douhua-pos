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

export function writeJson(store: KeyValueStore, key: string, value: unknown): boolean {
  try {
    store.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
