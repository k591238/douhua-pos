import { useEffect, useState } from 'react'
import { elapsed, money, orderLabel } from '../lib/format'
import { orderTotal, paymentReady } from '../lib/orders'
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

function serve(order: Order) {
  serveOrder(order.id)
  showToast(`${orderLabel(order)} 已出餐`, () => unserveOrder(order.id))
}

export function PendingList({
  orders,
  onCollect,
}: {
  orders: Order[]
  onCollect: (t: CollectTarget) => void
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
          className={`rounded-xl border-2 bg-white p-3 ${o.payment === null ? 'border-red-700' : 'border-stone-400'}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-2xl font-black">{orderLabel(o)}</span>
            <span className="font-bold">{elapsed(o.createdAt, now)}</span>
          </div>
          <p className="text-lg font-bold">{o.items.map((i) => `${i.name}×${i.qty}`).join('、')}</p>
          {o.note && <p className="font-bold text-blue-800">備註：{o.note}</p>}
          <div className="mt-2 flex gap-2">
            {o.payment === null && (
              <Button variant="danger" className="flex-1" onClick={() => onCollect({ order: o, serve: false })}>
                未收款 {money(orderTotal(o))}
              </Button>
            )}
            <Button
              variant="primary"
              className="flex-1"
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
      <p className="mb-4 rounded-xl bg-red-700 p-3 text-center text-2xl font-black text-white">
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
