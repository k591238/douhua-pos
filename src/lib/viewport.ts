export interface ScreenInfo {
  /** 是否從主畫面圖示開啟 */
  standalone: boolean
  /** 依目前方向的螢幕實際高度 */
  screenHeight: number
  /** 系統回報給網頁的高度 */
  innerHeight: number
  /** 時間／瀏海列的高度 */
  safeTop: number
}

/**
 * iOS 主畫面 App 回報的高度有時會少掉「時間／瀏海列」，底部因此空一截。
 * 只有短少的高度正好等於該列時才補上；其他情況（鍵盤、分割視窗、Android）一律不動
 */
export function viewportGap({ standalone, screenHeight, innerHeight, safeTop }: ScreenInfo): number {
  const gap = screenHeight - innerHeight
  return standalone && safeTop > 0 && Math.abs(gap - safeTop) <= 4 ? gap : 0
}
