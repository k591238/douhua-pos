import { useState } from 'react'
import { addCash, CASH_STEPS, PAD_CASH_STEPS } from '../lib/cash'
import { money, PAYMENT_LABEL } from '../lib/format'
import type { PaidMethod } from '../types'
import { NumberPad } from './NumberPad'
import { Choice } from './ui'

const METHODS: PaidMethod[] = ['cash', 'linepay', 'easywallet']

function ChangeText({ total, received }: { total: number; received: number }) {
  const change = received - total
  return (
    <span
      role="status"
      className={`mt-2 flex items-baseline justify-between gap-2 rounded-lg px-3 py-1.5 font-black ${
        change < 0 ? 'bg-red-700 text-white' : 'bg-amber-300 text-stone-950'
      }`}
    >
      <span className="text-lg">{change < 0 ? '還差' : '應找零'}</span>
      <span className="text-3xl">{money(Math.abs(change))}</span>
    </span>
  )
}

/** 付款方式三選一；選現金時顯示累加鈔票鍵與找零。結帳與補收款共用 */
export function PaymentPicker({
  total,
  method,
  received,
  onChange,
}: {
  total: number
  method: PaidMethod | null
  received: number | null
  onChange: (method: PaidMethod, received: number | null) => void
}) {
  const [keypad, setKeypad] = useState(false)
  const setReceived = (amount: number | null) => onChange('cash', amount)

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        {METHODS.map((m) => (
          <Choice key={m} selected={method === m} onClick={() => onChange(m, m === method ? received : null)}>
            {PAYMENT_LABEL[m]}
          </Choice>
        ))}
      </div>
      {method === 'cash' && (
        <div className="space-y-2 rounded-xl bg-stone-200 p-2">
          <button
            type="button"
            aria-label="實收現金，點擊輸入金額"
            onClick={() => setKeypad(true)}
            className="block w-full rounded-xl border-2 border-stone-500 bg-white p-3 active:bg-stone-100"
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-left">
                <span className="block text-lg leading-tight font-bold">實收現金</span>
                <span className="block text-blue-800 underline">點此輸入</span>
              </span>
              <span className={received === null ? 'text-lg font-bold' : 'text-3xl font-black'}>
                {received === null ? '未輸入（剛好）' : money(received)}
              </span>
            </span>
            <ChangeText total={total} received={received ?? total} />
          </button>
          <div className="grid grid-cols-4 gap-2">
            <Choice className="px-0!" selected={received === total} onClick={() => setReceived(total)}>
              剛好
            </Choice>
            {CASH_STEPS.map((step) => (
              <Choice
                key={step}
                className="px-0!"
                selected={false}
                onClick={() => setReceived(addCash(received, step))}
              >
                +{step}
              </Choice>
            ))}
            <Choice
              className="px-0!"
              selected={false}
              disabled={received === null}
              onClick={() => setReceived(null)}
            >
              歸零
            </Choice>
          </div>
        </div>
      )}
      {keypad && (
        <NumberPad
          title="輸入實收現金"
          label="實收現金"
          initial={received}
          steps={PAD_CASH_STEPS}
          above={
            <>
              <span>應付總額</span>
              <span>{money(total)}</span>
            </>
          }
          below={(amount) => <ChangeText total={total} received={amount} />}
          onConfirm={(amount) => {
            setReceived(amount)
            setKeypad(false)
          }}
          onClose={() => setKeypad(false)}
        />
      )}
    </div>
  )
}
