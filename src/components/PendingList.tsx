import { useEffect, useState } from 'react'
import { elapsed, money, orderLabel, PAYMENT_LABEL } from '../lib/format'
import { changeDue, orderTotal, paymentReady } from '../lib/orders'
import { createTapGuard } from '../lib/tap'
import { collectPayment, serveOrder, unserveOrder } from '../store'
import { showToast } from '../toast'
import type { Order, PaidMethod } from '../types'
import { PaymentPicker } from './PaymentPicker'
import { Button, Dialog } from './ui'

export interface CollectTarget {
  order: Order
  /** 收款後是否同時完成出餐 */
  serve: boolean
}

const canServe = createTapGuard()

function serve(order: Order) {
  if (!canServe()) return
  serveOrder(order.id)
  showToast(`${orderLabel(order)} 已出餐`, () => unserveOrder(order.id))
}

export function PendingList({
  orders,
  onCollect,
  onVoid,
}: {
  orders: Order[]
  onCollect: (t: CollectTarget) => void
  onVoid: (o: Order) => void
}) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(t)
  }, [])

  if (orders.length === 0) return <p className="p-3 text-lg font-bold">目前沒有待取餐的訂單</p>
  return (
    <ul className="space-y-2">
      {orders.map((o) => (
        <li
          key={o.id}
          className={`rounded-xl border-2 bg-surface p-3 ${o.payment === null ? 'border-danger trial:border-3' : 'border-line'}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              {o.tag && <p className="text-4xl leading-tight font-black break-words">{o.tag}</p>}
              <p className="text-xl font-bold">{o.items.map((i) => `${i.name}×${i.qty}`).join('、')}</p>
            </div>
            <div className="shrink-0 text-right text-stone-700 trial:text-ink">
              <p>單 #{o.seq}</p>
              <p className="font-bold text-ink">{elapsed(o.createdAt, now)}</p>
            </div>
          </div>
          {o.payment !== null && <PaymentLine order={o} />}
          {o.note && <p className="font-bold text-link">備註：{o.note}</p>}
          <div className="mt-2 flex gap-2">
            <Button className="shrink-0 px-3!" aria-label={`作廢 ${orderLabel(o)}`} onClick={() => onVoid(o)}>
              作廢
            </Button>
            {o.payment === null && (
              <Button variant="danger" className="flex-1 px-1!" onClick={() => onCollect({ order: o, serve: false })}>
                未收款 {money(orderTotal(o))}
              </Button>
            )}
            <Button
              variant="primary"
              className="flex-1 px-1!"
              onClick={() => (o.payment === null ? onCollect({ order: o, serve: true }) : serve(o))}
            >
              完成出餐
            </Button>
          </div>
        </li>
      ))}
    </ul>
  )
}

function PaymentLine({ order }: { order: Order }) {
  const change = changeDue(order)
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-lg font-bold">
      <span>
        {PAYMENT_LABEL[order.payment!]}
        {order.payment !== 'comp' && ` ${money(orderTotal(order))}`}
      </span>
      {change > 0 && (
        <span className="flex gap-1.5">
          <span className="rounded-lg bg-paid-in px-2">收 {money(order.cashReceived!)}</span>
          <span className="rounded-lg bg-paid-out px-2 text-on-paid-out">找 {money(change)}</span>
        </span>
      )}
    </p>
  )
}

export function CollectDialog({ target, onClose }: { target: CollectTarget; onClose: () => void }) {
  const { order } = target
  const total = orderTotal(order)
  const [method, setMethod] = useState<PaidMethod | null>(null)
  const [received, setReceived] = useState<number | null>(null)
  const ready = paymentReady(total, method, received)
  return (
    <Dialog
      title={`${orderLabel(order)}・補收款`}
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          className="min-h-16 w-full text-xl"
          disabled={!ready}
          onClick={() => {
            if (!method) return
            collectPayment(order.id, method, received)
            if (target.serve) serve(order)
            else showToast(`${orderLabel(order)} 已收款 ${money(total)}`)
            onClose()
          }}
        >
          {method === null
            ? '請選擇付款方式'
            : !ready
              ? '收現金額不足'
              : target.serve
                ? '已收款，完成出餐'
                : '確認已收款'}
        </Button>
      }
    >
      <p className="mb-4 rounded-xl bg-danger p-3 text-center text-2xl font-black text-on-danger">
        尚未收款 {money(total)}
      </p>
      <PaymentPicker
        total={total}
        method={method}
        received={received}
        onChange={(m, r) => {
          setMethod(m)
          setReceived(r)
        }}
      />
    </Dialog>
  )
}
