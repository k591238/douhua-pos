import { useState } from 'react'
import { money, PAYMENT_LABEL } from '../lib/format'
import { draftReady, draftTotals, pendingOrders } from '../lib/orders'
import { setDraft, submitDraft, useStore } from '../store'
import { showToast } from '../toast'
import type { Discount, Draft } from '../types'
import { PaymentPicker } from './PaymentPicker'
import { Button, Choice, Dialog, Field, IntInput, Section, TextInput } from './ui'

const TAGS = Array.from({ length: 30 }, (_, i) => String(i + 1))
const QUICK_DISCOUNTS = [10, 20]

export function CheckoutDialog({ onClose }: { onClose: () => void }) {
  const { draft, settings, shift } = useStore()
  const { items, count, sub, discount, total } = draftTotals(draft, settings.menu)
  const [customDiscount, setCustomDiscount] = useState(
    draft.discount.kind === 'amount' && !QUICK_DISCOUNTS.includes(draft.discount.amount),
  )
  const patch = (p: Partial<Draft>) => setDraft({ ...draft, ...p })
  const tagsInUse = new Set(shift ? pendingOrders(shift).map((o) => o.tag) : [])
  const tagConflict = draft.tag.trim() !== '' && tagsInUse.has(draft.tag.trim())

  // 折讓改變會影響應收，先前選的收現金額不再有效
  const setDiscount = (d: Discount, custom = false) => {
    setCustomDiscount(custom)
    patch({ discount: d, received: null })
  }
  const toggleAmount = (amount: number) =>
    setDiscount(isAmount(amount) ? { kind: 'none' } : { kind: 'amount', amount })
  const isAmount = (amount: number) =>
    !customDiscount && draft.discount.kind === 'amount' && draft.discount.amount === amount

  const ready = draftReady(draft, settings.menu)
  const hint =
    total > 0 && !draft.unpaid && draft.payment === null ? '請選擇付款方式' : '收現金額不足'

  const confirm = () => {
    const order = submitDraft()
    if (!order) return
    const label = order.tag ? `${order.tag} 號` : `單 #${order.seq}`
    const pay =
      order.payment === null
        ? '未收款'
        : order.cashReceived !== null && order.cashReceived > total
          ? `應找零 ${money(order.cashReceived - total)}`
          : PAYMENT_LABEL[order.payment]
    showToast(`${label} 已成立・${pay}`)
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
      <p className="mb-4 rounded-xl bg-stone-100 p-3 text-lg font-bold">
        共 {count} 碗：{items.map((i) => `${i.name}×${i.qty}`).join('、')}
      </p>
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
        <div className="space-y-6">
          <Section title="號碼牌（選填）">
            <div className="grid grid-cols-6 gap-2">
              {TAGS.map((t) => (
                <Choice
                  key={t}
                  selected={draft.tag === t}
                  disabled={tagsInUse.has(t)}
                  aria-label={`${t} 號${tagsInUse.has(t) ? '（使用中）' : ''}`}
                  className={`min-h-12! px-0! ${tagsInUse.has(t) ? 'line-through' : ''}`}
                  onClick={() => patch({ tag: draft.tag === t ? '' : t })}
                >
                  {t}
                </Choice>
              ))}
            </div>
            <TextInput
              className="mt-2"
              aria-label="手動輸入號碼牌"
              placeholder="或手動輸入號碼"
              maxLength={6}
              value={draft.tag}
              onChange={(tag) => patch({ tag })}
            />
            {tagConflict && (
              <p className="mt-2 font-bold text-red-700">這個號碼牌還有訂單待取餐，請確認沒有重複。</p>
            )}
          </Section>
          <Section title="折讓／招待">
            <div className="grid grid-cols-2 gap-2">
              {QUICK_DISCOUNTS.map((d) => (
                <Choice key={d} selected={isAmount(d)} onClick={() => toggleAmount(d)}>
                  -${d}
                </Choice>
              ))}
              <Choice
                selected={draft.discount.kind === 'comp'}
                onClick={() => setDiscount({ kind: draft.discount.kind === 'comp' ? 'none' : 'comp' })}
              >
                全額招待 $0
              </Choice>
              <Choice
                selected={customDiscount}
                onClick={() => setDiscount({ kind: 'none' }, !customDiscount)}
              >
                自訂折讓
              </Choice>
            </div>
            {customDiscount && (
              <div className="mt-2">
                <Field label={`折讓金額（最多 ${money(sub)}）`}>
                  <IntInput
                    placeholder="例如 15"
                    value={draft.discount.kind === 'amount' ? draft.discount.amount : null}
                    onChange={(v) =>
                      setDiscount(
                        v === null ? { kind: 'none' } : { kind: 'amount', amount: Math.min(v, sub) },
                        true,
                      )
                    }
                  />
                </Field>
              </div>
            )}
            <TextInput
              className="mt-2"
              aria-label="備註"
              placeholder="備註（選填），例如：熟客、隔壁攤主"
              maxLength={50}
              value={draft.note}
              onChange={(note) => patch({ note })}
            />
          </Section>
        </div>
      </div>
    </Dialog>
  )
}
