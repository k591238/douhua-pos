import { useState } from 'react'
import { money, orderLabel, PAYMENT_LABEL } from '../lib/format'
import { discountAmount, draftReady, draftTotals } from '../lib/orders'
import { setDraft, submitDraft, useStore } from '../store'
import { showToast } from '../toast'
import type { Draft } from '../types'
import { DiscountDialog } from './DiscountDialog'
import { PaymentPicker } from './PaymentPicker'
import { Button, Dialog, Section, TextInput } from './ui'

export function CheckoutDialog({ onClose }: { onClose: () => void }) {
  const { draft, settings } = useStore()
  const { items, count, sub, discount, total } = draftTotals(draft, settings.menu)
  const [editingDiscount, setEditingDiscount] = useState(false)
  const patch = (p: Partial<Draft>) => setDraft({ ...draft, ...p })

  const ready = draftReady(draft, settings.menu)
  const hint =
    total > 0 && !draft.unpaid && draft.payment === null ? '請選擇付款方式' : '收現金額不足'

  const confirm = () => {
    const order = submitDraft()
    if (!order) return
    const pay =
      order.payment === null
        ? '未收款'
        : order.cashReceived !== null && order.cashReceived > total
          ? `應找零 ${money(order.cashReceived - total)}`
          : PAYMENT_LABEL[order.payment]
    showToast(`${orderLabel(order)} 已成立・${pay}`)
    onClose()
  }

  return (
    <Dialog
      wide
      title="結帳"
      onClose={onClose}
      footer={
        <div className="flex items-center gap-3">
          <div className="shrink-0">
            {discount > 0 && <p className="font-bold line-through">{money(sub)}</p>}
            <p className="text-2xl font-black">{money(total)}</p>
          </div>
          <Button variant="primary" className="min-h-16 flex-1 text-xl" disabled={!ready} onClick={confirm}>
            {!ready ? hint : draft.unpaid && total > 0 ? '成立訂單（未收款）' : '確認成立訂單'}
          </Button>
        </div>
      }
    >
      <div className="mb-4 flex items-center gap-2 rounded-xl bg-stone-100 p-2 pl-3">
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold">
            共 {count} 碗：{items.map((i) => `${i.name}×${i.qty}`).join('、')}
          </p>
          {draft.note.trim() && <p className="font-bold text-blue-800">備註：{draft.note}</p>}
        </div>
        <button
          type="button"
          onClick={() => setEditingDiscount(true)}
          className={`min-h-14 shrink-0 rounded-xl border-2 border-stone-500 px-3 font-bold ${
            discount > 0 ? 'bg-amber-300' : 'bg-white active:bg-stone-200'
          }`}
        >
          {draft.discount.kind === 'comp'
            ? '全額招待'
            : discount > 0
              ? `${draft.discount.kind === 'percent' ? '八折' : '折讓'} -$${discount}`
              : '折讓/招待'}
        </button>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        {/* 唯一必填的付款方式放最前面，手機不必捲動就能結帳 */}
        <div>
          <Section title="付款方式">
            {total === 0 ? (
              <p className="rounded-xl bg-amber-300 p-3 text-lg font-bold">招待，不需收款</p>
            ) : (
              <div className="space-y-3">
                {!draft.unpaid && (
                  <PaymentPicker
                    total={total}
                    method={draft.payment}
                    received={draft.received}
                    onChange={(payment, received) => patch({ payment, received })}
                  />
                )}
                <label
                  className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 px-3 text-lg font-bold ${
                    draft.unpaid ? 'border-red-700 bg-red-700 text-white' : 'border-stone-500 bg-white'
                  }`}
                >
                  <input
                    type="checkbox"
                    className="size-6 shrink-0"
                    checked={draft.unpaid}
                    onChange={(e) => patch({ unpaid: e.target.checked, payment: null, received: null })}
                  />
                  尚未付款（先點晚點拿）
                </label>
              </div>
            )}
          </Section>
        </div>
        <div>
          <Section title="取餐標記 / 號碼（選填）">
            <TextInput
              aria-label="取餐標記或號碼"
              placeholder="手寫號碼或特徵，如 12、隔壁攤"
              maxLength={12}
              value={draft.tag}
              onChange={(tag) => patch({ tag })}
            />
          </Section>
        </div>
      </div>
      {editingDiscount && (
        <DiscountDialog
          subtotal={sub}
          initial={draft.discount}
          initialNote={draft.note}
          onConfirm={(next, note) => {
            // 應收金額改變時，先前選的收現金額不再有效
            const changed = discountAmount(next, sub) !== discount
            patch({ discount: next, note, received: changed ? null : draft.received })
            setEditingDiscount(false)
          }}
          onClose={() => setEditingDiscount(false)}
        />
      )}
    </Dialog>
  )
}
