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
 * iOS 主畫面 App 剛開啟時，回報的高度可能少掉「時間／瀏海列」，之後又自行恢復且不一定通知。
 * 因此不補差額，而是全螢幕時直接採用螢幕高度，前後兩種回報值結果都相同。
 * 其他情況（鍵盤、分割視窗、Android、Safari 分頁）回傳 null，使用瀏覽器預設高度
 */
export function fullScreenHeight({ standalone, screenHeight, innerHeight, safeTop }: ScreenInfo): number | null {
  const missing = screenHeight - innerHeight
  const near = (n: number) => Math.abs(missing - n) <= 4
  return standalone && safeTop > 0 && (near(0) || near(safeTop)) ? screenHeight : null
}
