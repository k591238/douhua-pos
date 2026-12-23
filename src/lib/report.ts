import type { FeeRates, Order, Shift } from '../types'
import { diffLabel, money, PAYMENT_LABEL } from './format'
import { bowls, changeDue, orderTotal, subtotal } from './orders'
import { settle } from './settlement'

const pad = (n: number) => String(n).padStart(2, '0')

export function formatDate(ts: number) {
  const d = new Date(ts)
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`
}

export function formatTime(ts: number) {
  const d = new Date(ts)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const weekday = (ts: number) => '日一二三四五六'[new Date(ts).getDay()]

export const itemsText = (order: Pick<Order, 'items'>) =>
  order.items.map((i) => `${i.name}×${i.qty}`).join('、')

export function orderStatus(o: Order) {
  if (o.voidedAt !== null) return '已作廢'
  const served = o.servedAt === null ? '待取餐' : '已出餐'
  return o.payment === null ? `未收款・${served}` : served
}

/** 可直接貼到 LINE 的純文字日報 */
export function dailyReport(shift: Shift, rates: FeeRates): string {
  const s = settle(shift, rates)
  const lines = [
    `【豆花日報】${formatDate(shift.openedAt)}（${weekday(shift.openedAt)}）`,
    `場次：${shift.name}`,
    '',
    `■ 總售出 ${s.bowls} 碗`,
    ...s.items.map((i) => `・${i.name}：${i.qty} 碗`),
    '',
    `■ 帳面總營收 ${money(s.revenue.total)}`,
    `・現金：${money(s.revenue.cash)}`,
    `・LINE Pay：${money(s.revenue.linepay)}`,
    `・悠遊付：${money(s.revenue.easywallet)}`,
  ]
  if (s.unpaid.count > 0) lines.push(`・未收款 ${s.unpaid.count} 筆：${money(s.unpaid.total)}（未計入）`)
  lines.push(
    '',
    `■ 支出 ${money(s.fees.total + s.cost + s.expenses)}`,
    `・平台手續費：${money(s.fees.total)}`,
    `・食材成本：${money(s.cost)}`,
    `・雜支：${money(s.expenses)}`,
    ...shift.expenses.map((e) => `　- ${e.category} ${money(e.amount)}${e.note ? `（${e.note}）` : ''}`),
    '',
    `■ 預估淨利 ${money(s.profit)}`,
    `■ 現金盤點：${s.cash.diff === null ? '未盤點' : diffLabel(s.cash.diff)}`,
  )
  return lines.join('\n')
}

type Cell = string | number

/** 開頭加 UTF-8 BOM，台灣版 Excel 直接開啟才不會亂碼 */
export function toCsv(rows: Cell[][]): string {
  const cell = (v: Cell) => {
    if (typeof v === 'number') return String(v)
    // 以 = + - @ 開頭的文字會被 Excel 當成公式執行，前面加單引號避免
    const text = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
  }
  return '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}

/** 一筆訂單一列。「已收金額」與「計入成本」已排除作廢單，可直接在 Excel 加總 */
export function ordersCsv(shift: Shift): string {
  const header = [
    '場次', '單號', '日期', '時間', '取餐標記', '品項', '碗數', '小計', '折讓', '應收金額',
    '已收金額', '付款方式', '實收現金', '找零', '計入成本', '備註', '狀態',
  ]
  return toCsv([
    header,
    ...shift.orders.map((o) => {
      const voided = o.voidedAt !== null
      return [
        shift.name,
        o.seq,
        formatDate(o.createdAt),
        formatTime(o.createdAt),
        o.tag,
        itemsText(o),
        bowls(o.items),
        subtotal(o.items),
        o.discount,
        orderTotal(o),
        voided || o.payment === null ? 0 : orderTotal(o),
        o.payment === null ? '未收款' : PAYMENT_LABEL[o.payment],
        o.cashReceived ?? '',
        changeDue(o),
        voided ? 0 : o.items.reduce((sum, i) => sum + i.cost * i.qty, 0),
        o.note,
        orderStatus(o),
      ]
    }),
  ])
}

export function summaryCsv(shift: Shift, rates: FeeRates): string {
  const s = settle(shift, rates)
  return toCsv([
    ['類別', '項目', '數值'],
    ['場次', '名稱', shift.name],
    ['場次', '日期', formatDate(shift.openedAt)],
    ['銷量', '總售出碗數', s.bowls],
    ...s.items.map((i): Cell[] => ['銷量', i.name, i.qty]),
    ['營收', '現金', s.revenue.cash],
    ['營收', 'LINE Pay', s.revenue.linepay],
    ['營收', '悠遊付', s.revenue.easywallet],
    ['營收', '帳面總營收', s.revenue.total],
    ['營收', '未收款（未計入）', s.unpaid.total],
    ['手續費', `LINE Pay（${rates.linepay}%）`, s.fees.linepay],
    ['手續費', `悠遊付（${rates.easywallet}%）`, s.fees.easywallet],
    ['手續費', '總平台手續費', s.fees.total],
    ['成本', '總食材成本', s.cost],
    ...shift.expenses.map((e): Cell[] => ['雜支', e.note ? `${e.category}（${e.note}）` : e.category, e.amount]),
    ['雜支', '總雜支／固定成本', s.expenses],
    ['損益', '預估淨利', s.profit],
    ['現金盤點', '開攤總本金', s.cash.opening],
    ['現金盤點', '實點現金總額', s.cash.closing ?? '未盤點'],
    ['現金盤點', '實際現金淨收', s.cash.net ?? '未盤點'],
    ['現金盤點', '帳面現金應收', s.cash.expected],
    ['現金盤點', '盤點差額', s.cash.diff ?? '未盤點'],
  ])
}

/** 檔名不可含斜線等字元，例如「12/24 華山」 */
export const exportFilename = (shift: Shift, kind: string) =>
  `${formatDate(shift.openedAt).replaceAll('/', '')}_${shift.name.replace(/[\\/:*?"<>|\s]+/g, '-')}_${kind}.csv`
