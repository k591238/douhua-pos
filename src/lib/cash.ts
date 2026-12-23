/** 收現金額上限（5 位數），避免手滑多按 */
export const MAX_CASH = 99_999

/** 結帳畫面的累加鍵；數字盤已能輸入零頭，只放大面額 */
export const CASH_STEPS = [5, 10, 50, 100, 500, 1000] as const
export const PAD_CASH_STEPS = [50, 100, 500, 1000] as const

export type PadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '00' | 'back'

/** 輸入中的金額：null 代表未輸入。超過上限的輸入直接忽略，不會悄悄改成別的數字 */
type Received = number | null

export function addCash(current: Received, step: number, max = MAX_CASH): Received {
  const next = (current ?? 0) + step
  return next > max ? current : next
}

export function pressKey(current: Received, key: PadKey, max = MAX_CASH): Received {
  const value = current ?? 0
  const next = key === 'back' ? Math.floor(value / 10) : Number(`${value}${key}`)
  if (next > max) return current
  return next === 0 ? null : next
}
