import type { ReactNode } from 'react'
import { money, orderLabel, PAYMENT_LABEL } from '../lib/format'
import { changeDue, orderTotal, subtotal } from '../lib/orders'
import { formatTime, orderStatus } from '../lib/report'
import { changePayment, restoreOrder, unvoidOrder } from '../store'
import { showToast } from '../toast'
import type { Order, PaidMethod } from '../types'
import { Button, Choice, Dialog, Section } from './ui'

const METHODS: PaidMethod[] = ['cash', 'linepay', 'easywallet']

/** 單筆訂單明細。已封存的場次只能查看 */
export function OrderDialog({
  order,
  readOnly,
  onCollect,
  onVoid,
  onClose,
}: {
  order: Order
  readOnly: boolean
  onCollect: () => void
  onVoid: () => void
  onClose: () => void
}) {
  const voided = order.voidedAt !== null
  const change = changeDue(order)

  return (
    <Dialog
      title={`${orderLabel(order)} 明細`}
      onClose={onClose}
      footer={
        readOnly ? (
          <p className="p-2 text-center font-bold">場次已封存。要更正請到「統計與匯出」最下方重新開啟</p>
        ) : voided ? (
          <Button
            variant="primary"
            className="min-h-16 w-full text-xl"
            onClick={() => {
              unvoidOrder(order.id)
              showToast(`${orderLabel(order)} 已取消作廢`)
              onClose()
            }}
          >
            取消作廢，恢復這筆訂單
          </Button>
        ) : (
          <Button variant="danger" className="min-h-16 w-full text-xl" onClick={onVoid}>
            作廢這筆訂單
          </Button>
        )
      }
    >
      <div className="space-y-5">
        <dl className="space-y-1 text-lg">
          <Line label="單號／時間">
            #{order.seq}・{formatTime(order.createdAt)}
          </Line>
          <Line label="狀態">{orderStatus(order)}</Line>
          {order.items.map((i) => (
            <Line key={i.itemId || i.name} label={`${i.name} ×${i.qty}`}>
              {money(i.price * i.qty)}
            </Line>
          ))}
          {order.discount > 0 && (
            <>
              <Line label="小計">{money(subtotal(order.items))}</Line>
              <Line label="折讓">-{money(order.discount)}</Line>
            </>
          )}
          <Line label="實收金額">
            <span className="text-2xl font-black">{money(orderTotal(order))}</span>
          </Line>
          {change > 0 && (
            <Line label="收現／找零">
              {money(order.cashReceived!)}／{money(change)}
            </Line>
          )}
          {order.note && <Line label="備註">{order.note}</Line>}
          {(readOnly || voided || order.payment === 'comp') && (
            <Line label="付款方式">{order.payment ? PAYMENT_LABEL[order.payment] : '未收款'}</Line>
          )}
        </dl>
        {!readOnly && !voided && order.payment === null && (
          <Button variant="primary" className="min-h-16 w-full text-xl" onClick={onCollect}>
            補收款 {money(orderTotal(order))}
          </Button>
        )}
        {!readOnly && !voided && order.payment !== null && order.payment !== 'comp' && (
          <Section title="付款方式（點選即可更正）">
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map((m) => (
                <Choice
                  key={m}
                  selected={order.payment === m}
                  onClick={() => {
                    if (m === order.payment) return
                    changePayment(order.id, m)
                    showToast(`${orderLabel(order)} 改為 ${PAYMENT_LABEL[m]}`, () => restoreOrder(order))
                    onClose()
                  }}
                >
                  {PAYMENT_LABEL[m]}
                </Choice>
              ))}
            </div>
          </Section>
        )}
      </div>
    </Dialog>
  )
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="min-w-0 break-words">{label}</dt>
      <dd className="text-right font-bold break-words">{children}</dd>
    </div>
  )
}
