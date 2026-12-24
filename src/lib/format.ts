import type { Order, PaymentMethod } from '../types'

const digits = (n: number) => Math.abs(n).toLocaleString('zh-TW')

export const money = (n: number) => `${n < 0 ? '-' : ''}NT$${digits(n)}`

/** 現金盤點差額 */
export const diffLabel = (diff: number) =>
  diff === 0 ? '完全吻合' : diff > 0 ? `溢收 +$${digits(diff)}` : `短少 -$${digits(diff)}`

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  cash: '現金',
  linepay: 'LINE Pay',
  easywallet: '悠遊付',
  comp: '招待',
}

/** 有取餐標記就用標記，否則用內部流水號 */
export const orderLabel = (o: Pick<Order, 'tag' | 'seq'>) => o.tag || `單 #${o.seq}`

export function elapsed(from: number, now: number) {
  const min = Math.max(0, Math.floor((now - from) / 60_000))
  if (min < 1) return '剛剛'
  if (min < 60) return `${min} 分鐘`
  return `${Math.floor(min / 60)} 小時 ${min % 60} 分`
}

/** 全形數字轉半形並去除非數字，小數點後捨去（避免 25.5 變成 255）；空字串回傳 null */
export function parseIntInput(raw: string): number | null {
  const digits = raw.normalize('NFKC').split('.')[0].replace(/\D/g, '').slice(0, 7)
  return digits === '' ? null : Number(digits)
}

/** 費率：0～100，最多兩位小數；格式不符回傳 null */
export function parseRate(raw: string): number | null {
  const s = raw.normalize('NFKC').trim()
  if (!/^\d{1,3}(\.\d{0,2})?$/.test(s)) return null
  const n = Number(s)
  return n <= 100 ? n : null
}
