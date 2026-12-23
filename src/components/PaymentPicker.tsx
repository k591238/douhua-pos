import { useState } from 'react'
import { money, PAYMENT_LABEL } from '../lib/format'
import type { PaidMethod } from '../types'
import { Choice, Field, IntInput } from './ui'

const METHODS: PaidMethod[] = ['cash', 'linepay', 'easywallet']
const BILLS = [100, 500, 1000]

/** 付款方式三選一；選現金時顯示找零計算 */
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
  const [custom, setCustom] = useState(
    received !== null && received !== total && !BILLS.includes(received),
  )
  const pick = (amount: number) => {
    setCustom(false)
    onChange('cash', amount)
  }
  const change = received === null ? null : received - total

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
        <div className="space-y-3 rounded-xl bg-stone-100 p-3">
          <p className="font-bold">收客人多少現金？</p>
          <div className="grid grid-cols-3 gap-2">
            <Choice selected={!custom && received === total} onClick={() => pick(total)}>
              剛好
            </Choice>
            {BILLS.map((b) => (
              <Choice
                key={b}
                selected={!custom && received === b && b !== total}
                disabled={b < total}
                onClick={() => pick(b)}
              >
                {b}
              </Choice>
            ))}
            <Choice
              selected={custom}
              className="col-span-2"
              onClick={() => {
                setCustom(true)
                onChange('cash', null)
              }}
            >
              自訂金額
            </Choice>
          </div>
          {custom && (
            <Field label="實收現金">
              <IntInput value={received} onChange={(v) => onChange('cash', v)} placeholder="例如 300" />
            </Field>
          )}
          {change !== null && (
            <p
              role="status"
              className={`rounded-xl p-3 text-center text-2xl font-black ${
                change < 0 ? 'bg-red-700 text-white' : 'bg-amber-300 text-stone-950'
              }`}
            >
              {change < 0 ? `還差 ${money(-change)}` : `應找零 ${money(change)}`}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
