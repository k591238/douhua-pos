import { useState } from 'react'
import { HourlyChart, ItemRanking } from '../components/Charts'
import { ExportButtons } from '../components/ExportButtons'
import { OrderDialog } from '../components/OrderDialog'
import { CollectDialog } from '../components/PendingList'
import { ShiftManage } from '../components/ShiftManage'
import { Summary } from '../components/Summary'
import { Card, Choice, inputClass } from '../components/ui'
import { VoidDialog } from '../components/VoidDialog'
import { money, PAYMENT_LABEL } from '../lib/format'
import { orderTotal } from '../lib/orders'
import { formatDate, formatTime, itemsText, orderStatus } from '../lib/report'
import { settle } from '../lib/settlement'
import { hourlySales } from '../lib/stats'
import { useStore } from '../store'
import type { Order } from '../types'

export function HistoryPage() {
  const { shift: current, history, settings } = useStore()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [view, setView] = useState<'orders' | 'stats'>('orders')
  const [dialog, setDialog] = useState<{ kind: 'detail' | 'collect' | 'void'; id: string } | null>(null)

  const shifts = [...(current ? [current] : []), ...[...history].reverse()]
  const shift = shifts.find((s) => s.id === selectedId) ?? shifts[0]
  if (!shift) {
    return (
      <div className="p-6 text-center">
        <p className="text-xl font-black">還沒有任何場次</p>
        <p className="mt-2 text-lg">到「點餐」頁開啟今日場次後，訂單會出現在這裡。</p>
      </div>
    )
  }

  const readOnly = shift !== current
  const rates = shift.feeRates ?? settings.feeRates
  const result = settle(shift, rates)
  // 每次都從最新資料取訂單，避免視窗開著時顯示舊內容
  const order = dialog && shift.orders.find((o) => o.id === dialog.id)
  const close = () => setDialog(null)

  return (
    <div className="mx-auto max-w-5xl space-y-3 p-3">
      <label className="block">
        <span className="mb-1 block font-bold">場次</span>
        <select className={inputClass} value={shift.id} onChange={(e) => setSelectedId(e.target.value)}>
          {shifts.map((s) => (
            <option key={s.id} value={s.id}>
              {s === current ? '進行中｜' : ''}
              {s.name}（{formatDate(s.openedAt)}）
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <Choice selected={view === 'orders'} onClick={() => setView('orders')}>
          訂單明細
        </Choice>
        <Choice selected={view === 'stats'} onClick={() => setView('stats')}>
          統計與匯出
        </Choice>
      </div>

      {view === 'orders' ? (
        <OrderList orders={shift.orders} onSelect={(id) => setDialog({ kind: 'detail', id })} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 md:items-start">
          <div className="space-y-4">
            <Card title="每小時銷量">
              <HourlyChart data={hourlySales(shift)} />
            </Card>
            <Card title="品項銷量排行">
              <ItemRanking items={result.items} />
            </Card>
          </div>
          <div className="space-y-4">
            <Card title="匯出這個場次">
              <ExportButtons shift={shift} rates={rates} />
            </Card>
            <Summary title="結算摘要" result={result} rates={rates} />
            {readOnly && <ShiftManage key={shift.id} shift={shift} rates={rates} />}
          </div>
        </div>
      )}

      {order && dialog.kind === 'detail' && (
        <OrderDialog
          order={order}
          readOnly={readOnly}
          onCollect={() => setDialog({ kind: 'collect', id: order.id })}
          onVoid={() => setDialog({ kind: 'void', id: order.id })}
          onClose={close}
        />
      )}
      {order && dialog.kind === 'collect' && (
        <CollectDialog target={{ order, serve: false }} onClose={close} />
      )}
      {order && dialog.kind === 'void' && <VoidDialog order={order} onClose={close} />}
    </div>
  )
}

function OrderList({ orders, onSelect }: { orders: Order[]; onSelect: (id: string) => void }) {
  if (orders.length === 0) return <p className="p-3 text-lg font-bold">這個場次還沒有訂單</p>
  return (
    <ul className="grid gap-2 md:grid-cols-2">
      {[...orders].reverse().map((o) => {
        const voided = o.voidedAt !== null
        const unpaid = o.payment === null && !voided
        return (
          <li key={o.id}>
            <button
              type="button"
              onClick={() => onSelect(o.id)}
              className={`h-full w-full rounded-xl border-3 p-3 text-left active:bg-press ${
                voided ? 'border-dashed border-edge bg-off' : unpaid ? 'border-danger bg-surface' : 'border-transparent bg-surface'
              }`}
            >
              <span className="flex justify-between gap-3 font-bold">
                <span className="min-w-0 break-words">
                  {formatTime(o.createdAt)}　#{o.seq}
                  {o.tag && `・${o.tag}`}
                </span>
                <span className={`shrink-0 ${unpaid ? 'self-start rounded-lg bg-danger px-2 text-on-danger' : ''}`}>{orderStatus(o)}</span>
              </span>
              <span className={`mt-1 flex justify-between gap-3 text-lg font-bold ${voided ? 'line-through' : ''}`}>
                <span className="min-w-0 break-words">{itemsText(o)}</span>
                <span className="shrink-0 font-black">{money(orderTotal(o))}</span>
              </span>
              <span className="mt-1 block">
                {o.payment === null ? '未收款' : PAYMENT_LABEL[o.payment]}
                {o.discount > 0 && o.payment !== 'comp' && `・折讓 -$${o.discount}`}
                {o.note && `・${o.note}`}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
