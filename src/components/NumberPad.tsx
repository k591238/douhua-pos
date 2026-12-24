import { useState, type ReactNode } from 'react'
import { addCash, MAX_CASH, pressKey, type PadKey } from '../lib/cash'
import { money } from '../lib/format'
import { Button, Choice, Dialog } from './ui'

const KEYS: PadKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'back']

/** 自製數字盤，不使用 input，因此不會叫出手機系統鍵盤。收現、折讓、清點與雜支共用 */
export function NumberPad({
  title,
  label,
  initial,
  steps,
  max = MAX_CASH,
  above,
  below,
  format = money,
  confirmLabel = '確定',
  allowEmpty = false,
  onConfirm,
  onClose,
}: {
  title: string
  label: string
  initial: number | null
  /** 累加快捷鈕 */
  steps: readonly number[]
  max?: number
  above?: ReactNode
  /** 依目前輸入金額顯示的結果 */
  below?: (amount: number) => ReactNode
  format?: (amount: number) => string
  confirmLabel?: string
  /** 允許未輸入就確定，視為 0（清點數量用） */
  allowEmpty?: boolean
  onConfirm: (amount: number) => void
  onClose: () => void
}) {
  const [amount, setAmount] = useState(initial)
  // 修改既有數字時，第一個按鍵重新輸入，而不是接在舊數字後面
  const [fresh, setFresh] = useState(true)
  const change = (next: number | null) => {
    setAmount(next)
    setFresh(false)
  }
  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          className="min-h-16 w-full text-2xl"
          disabled={amount === null && !allowEmpty}
          onClick={() => onConfirm(amount ?? 0)}
        >
          {amount === null && !allowEmpty ? '請輸入金額' : confirmLabel}
        </Button>
      }
    >
      <div className="space-y-2">
        <div>
          {above && <div className="flex justify-between text-lg font-bold">{above}</div>}
          <p className="flex items-baseline justify-between">
            <span className="text-lg font-bold">{label}</span>
            <span className="text-4xl leading-tight font-black tabular-nums">{format(amount ?? 0)}</span>
          </p>
          {below?.(amount ?? 0)}
        </div>
        <div className="flex gap-1.5">
          {steps.map((step) => (
            <Choice
              key={step}
              className="flex-1 px-0! text-base! tracking-tight"
              selected={false}
              onClick={() => change(addCash(amount, step, max))}
            >
              +{step}
            </Choice>
          ))}
          <Choice
            className="flex-1 px-0! text-base! tracking-tight"
            selected={false}
            onClick={() => change(null)}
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
              onClick={() => change(pressKey(fresh && key !== 'back' ? null : amount, key, max))}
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
