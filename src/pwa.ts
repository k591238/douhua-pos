import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { isIos } from './lib/files'

interface PwaState {
  /** 新版已下載完成，等待使用者按下更新 */
  updateReady: boolean
  /** 程式已存到裝置，可離線開啟 */
  offlineReady: boolean
}

let state: PwaState = { updateReady: false, offlineReady: Boolean(navigator.serviceWorker?.controller) }
const listeners = new Set<() => void>()
const set = (patch: Partial<PwaState>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

const activate = registerSW({
  onNeedRefresh: () => set({ updateReady: true }),
  onOfflineReady: () => set({ offlineReady: true }),
  onRegisteredSW(_url, registration) {
    if (!registration) return
    // 主畫面 App 常整天不關，因此回到前景時主動檢查新版；離線時會失敗，忽略即可
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration.update().catch(() => {})
    })
  },
})

export function applyUpdate() {
  activate(true)
  // iOS 偶爾不會通知新版已接手，逾時就自行重新載入，避免按了沒反應
  window.setTimeout(() => window.location.reload(), 4000)
}

export const usePwa = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )

// 請瀏覽器不要在空間不足時自動清除帳務資料；不支援或拒絕時不影響使用
navigator.storage?.persist?.().catch(() => {})

/** iPhone／iPad 用 Safari 開啟、尚未從主畫面進入：兩邊資料不互通，需提醒 */
export const needsInstall = isIos() && !window.matchMedia('(display-mode: standalone)').matches
