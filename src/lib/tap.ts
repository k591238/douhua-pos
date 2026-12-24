/**
 * 防連點：清單項目按下後會消失，下一筆會補到手指下方，連點就會誤按到下一筆。
 * 回傳 true 代表可以執行
 */
export function createTapGuard(ms = 600, now: () => number = Date.now) {
  let last = -Infinity
  return () => {
    const t = now()
    if (t - last < ms) return false
    last = t
    return true
  }
}
