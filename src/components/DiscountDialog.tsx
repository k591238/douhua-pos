import { useState } from 'react'
import { addCash } from '../lib/cash'
import { money } from '../lib/format'
import { discountAmount } from '../lib/orders'
import type { Discount } from '../types'
import { NumberPad } from './NumberPad'
import { Button, Choice, Dialog, Field, TextInput } from './ui'

const NONE: Discount = { kind: 'none' }
const STEP = 10

/** 折讓／招待／備註：不常用，獨立成視窗。八折、固定金額、招待三者擇一，按「確定」才套用 */
export function DiscountDialog({
  subtotal,
  initial,
  initialNote,
  onConfirm,
  onClose,
}: {
  subtotal: number
  initial: Discount
  initialNote: string
  onConfirm: (discount: Discount, note: string) => void
  onClose: () => void
}) {
  const [discount, setDiscount] = useState(initial)
  const [note, setNote] = useState(initialNote)
  const [keypad, setKeypad] = useState(false)

  const off = discountAmount(discount, subtotal)
  const fixed = discount.kind === 'amount' ? off : null
  const setFixed = (amount: number | null) => setDiscount(amount === null ? NONE : { kind: 'amount', amount })
  const toggle = (d: Discount) => setDiscount(discount.kind === d.kind ? NONE : d)

  return (
    <Dialog
      title="折讓／招待"
      onClose={onClose}
      footer={
        <Button variant="primary" className="min-h-16 w-full text-xl" onClick={() => onConfirm(discount, note)}>
          確定　實收 {money(subtotal - off)}
        </Button>
      }
    >
      <div className="space-y-3">
        <button
          type="button"
          aria-label="折讓金額，點擊輸入"
          onClick={() => setKeypad(true)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border-2 border-edge bg-surface p-3 active:bg-stone-100"
        >
          <span className="text-left">
            <span className="block text-lg leading-tight font-bold">折讓金額</span>
            <span className="block text-link underline">點此輸入</span>
          </span>
          <span className="text-3xl font-black">{off > 0 ? `-${money(off)}` : money(0)}</span>
        </button>
        <div className="grid grid-cols-2 gap-2">
          <Choice selected={discount.kind === 'percent'} onClick={() => toggle({ kind: 'percent', pay: 80 })}>
            打八折
          </Choice>
          <Choice selected={discount.kind === 'comp'} onClick={() => toggle({ kind: 'comp' })}>
            全額招待 $0
          </Choice>
          <Choice selected={false} onClick={() => setFixed(addCash(fixed, STEP, subtotal))}>
            -${STEP}（可連按）
          </Choice>
          <Choice selected={false} disabled={discount.kind === 'none'} onClick={() => setDiscount(NONE)}>
            歸零
          </Choice>
        </div>
        <Field label="備註（選填）">
          <TextInput placeholder="例如：熟客、隔壁攤主" maxLength={50} value={note} onChange={setNote} />
        </Field>
      </div>
      {keypad && (
        <NumberPad
          title="輸入折讓金額"
          label="折讓金額"
          initial={fixed}
          steps={[10, 50, 100]}
          max={subtotal}
          above={
            <>
              <span>原價（最多折到 $0）</span>
              <span>{money(subtotal)}</span>
            </>
          }
          below={(amount) => (
            <p className="mt-2 flex items-baseline justify-between rounded-lg bg-focus text-on-focus px-3 py-1.5 font-black">
              <span className="text-lg">折後實收</span>
              <span className="text-3xl">{money(subtotal - amount)}</span>
            </p>
          )}
          onConfirm={(amount) => {
            setFixed(amount)
            setKeypad(false)
          }}
          onClose={() => setKeypad(false)}
        />
      )}
    </Dialog>
  )
}
