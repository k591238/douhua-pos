import { money, orderLabel, PAYMENT_LABEL } from '../lib/format'
import { orderTotal } from '../lib/orders'
import { unvoidOrder, voidOrder } from '../store'
import { showToast } from '../toast'
import type { Order } from '../types'
import { Button, Dialog } from './ui'

function refundHint(order: Order) {
  if (order.payment === null) return '這單尚未收款，不需退款。'
  if (order.payment === 'comp') return '這單是招待，不需退款。'
  return `這單已收款，請記得退 ${money(orderTotal(order))}（${PAYMENT_LABEL[order.payment]}）給客人。`
}

export function VoidDialog({ order, onClose }: { order: Order; onClose: () => void }) {
  return (
    <Dialog
      title={`作廢 ${orderLabel(order)}？`}
      onClose={onClose}
      footer={
        <Button
          variant="danger"
          className="min-h-16 w-full text-xl"
          onClick={() => {
            voidOrder(order.id)
            showToast(`${orderLabel(order)} 已作廢`, () => unvoidOrder(order.id))
            onClose()
          }}
        >
          確認作廢
        </Button>
      }
    >
      <div className="space-y-3 text-lg">
        <p className="text-xl font-bold">{order.items.map((i) => `${i.name}×${i.qty}`).join('、')}</p>
        <p className="rounded-xl bg-amber-300 p-3 font-bold">{refundHint(order)}</p>
        <p>作廢後不計入碗數、營收與成本，但會保留紀錄供日後查帳。</p>
      </div>
    </Dialog>
  )
}
