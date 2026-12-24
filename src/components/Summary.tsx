import type { ReactNode } from 'react'
import { diffLabel, money } from '../lib/format'
import type { Settlement } from '../lib/settlement'
import type { FeeRates } from '../types'
import { Card } from './ui'

export function Row({ label, value, strong = false }: { label: ReactNode; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${strong ? 'text-xl font-black' : 'text-lg font-bold'}`}>
      <dt>{label}</dt>
      <dd className="shrink-0 tabular-nums">{value}</dd>
    </div>
  )
}

export function Summary({
  title,
  result,
  rates,
}: {
  title: string
  result: Settlement
  rates: FeeRates
}) {
  const { items, bowls, revenue, fees, cost, expenses, profit, unpaid, cash } = result
  return (
    <Card title={title}>
      {unpaid.count > 0 && (
        <p className="rounded-xl bg-danger p-3 text-lg font-bold text-on-danger">
          還有 {unpaid.count} 筆未收款，共 {money(unpaid.total)}，尚未計入營收。
        </p>
      )}
      <div className="rounded-xl bg-hero grain p-4 text-on-hero">
        <p className="text-lg font-bold">
          預估淨利
          {profit < 0 && (
            <span className="ml-2 hidden rounded-lg bg-ink px-2 text-white trial:inline-block">虧損</span>
          )}
        </p>
        <p className={`text-4xl font-black trial:my-1 trial:text-[3.25rem] trial:leading-none trial:break-all ${profit < 0 ? 'text-hero-loss' : 'text-hero-number'}`}>{money(profit)}</p>
        <p className="mt-1 font-bold">現金盤點：{cash.diff === null ? '還沒盤點' : diffLabel(cash.diff)}</p>
      </div>

      <details className="rounded-xl border-2 border-line trial:bg-inset" open>
        <summary className="flex min-h-14 cursor-pointer items-center justify-between px-3 text-xl font-black">
          <span>總售出碗數</span>
          <span>
            <span className="trial:text-3xl">{bowls}</span> 碗
          </span>
        </summary>
        <dl className="space-y-1 px-3 pb-3">
          {items.length === 0 && <p className="text-lg">還沒有訂單</p>}
          {items.map((i) => (
            <Row key={i.key} label={i.name} value={`${i.qty} 碗`} />
          ))}
        </dl>
      </details>

      <dl className="space-y-1">
        <Row label="現金" value={money(revenue.cash)} />
        <Row label="LINE Pay" value={money(revenue.linepay)} />
        <Row label="悠遊付" value={money(revenue.easywallet)} />
        <Row label="帳面總營收" value={money(revenue.total)} strong />
      </dl>
      <dl className="space-y-1 border-t-2 border-rule pt-3">
        <Row label={`− LINE Pay 手續費（${rates.linepay}%）`} value={money(fees.linepay)} />
        <Row label={`− 悠遊付手續費（${rates.easywallet}%）`} value={money(fees.easywallet)} />
        <Row label="− 食材成本（含招待）" value={money(cost)} />
        <Row label="− 雜支／固定成本" value={money(expenses)} />
        <Row label="預估淨利" value={money(profit)} strong />
      </dl>
    </Card>
  )
}
