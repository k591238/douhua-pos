import { useState, type ReactNode } from 'react'
import { addCash, MAX_CASH, pressKey, type PadKey } from '../lib/cash'
import { money } from '../lib/format'
import { Button, Choice, Dialog } from './ui'

const KEYS: PadKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'back']

/** 自製數字盤，不使用 input，因此不會叫出手機系統鍵盤。收現與折讓共用 */
export function NumberPad({
  title,
  label,
  initial,
  steps,
  max = MAX_CASH,
  above,
  below,
  onConfirm,
  onClose,
}: {
  title: string
  label: string
  initial: number | null
  /** 累加快捷鈕 */
  steps: readonly number[]
  max?: number
  above: ReactNode
  /** 依目前輸入金額顯示的結果 */
  below: (amount: number) => ReactNode
  onConfirm: (amount: number) => void
  onClose: () => void
}) {
  const [amount, setAmount] = useState(initial)
  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          className="min-h-16 w-full text-2xl"
          disabled={amount === null}
          onClick={() => amount !== null && onConfirm(amount)}
        >
          {amount === null ? '請輸入金額' : '確定'}
        </Button>
      }
    >
      <div className="space-y-2">
        <div>
          <div className="flex justify-between text-lg font-bold">{above}</div>
          <p className="flex items-baseline justify-between">
            <span className="text-lg font-bold">{label}</span>
            <span className="text-4xl leading-tight font-black tabular-nums">{money(amount ?? 0)}</span>
          </p>
          {below(amount ?? 0)}
        </div>
        <div className="flex gap-1.5">
          {steps.map((step) => (
            <Choice
              key={step}
              className="flex-1 px-0! text-base! tracking-tight"
              selected={false}
              onClick={() => setAmount((a) => addCash(a, step, max))}
            >
              +{step}
            </Choice>
          ))}
          <Choice
            className="flex-1 px-0! text-base! tracking-tight"
            selected={false}
            onClick={() => setAmount(null)}
          >
            歸零
          </Choice>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {KEYS.map((key) => (
            <button
              key={key}
              type="button"
              aria-label={key === 'back' ? '倒退' : key}
              onClick={() => setAmount((a) => pressKey(a, key, max))}
              className="min-h-[max(3rem,7.5dvh)] rounded-xl bg-stone-200 text-3xl font-black active:bg-stone-400"
            >
              {key === 'back' ? '←' : key}
            </button>
          ))}
        </div>
      </div>
    </Dialog>
  )
}
