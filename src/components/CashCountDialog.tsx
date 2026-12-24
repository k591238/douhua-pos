import { useState } from 'react'
import { money } from '../lib/format'
import { cashTotal } from '../lib/settlement'
import { DENOMINATIONS, type CashCount, type Denomination } from '../types'
import { NumberPad } from './NumberPad'
import { Button, Dialog } from './ui'

const unit = (d: Denomination) => (d >= 100 ? '張' : '個')

/** 逐一輸入各面額數量。每輸入一項立即存檔，並自動跳到下一個面額 */
export function CashCountDialog({
  title,
  count,
  onChange,
  onClose,
}: {
  title: string
  count: CashCount
  onChange: (count: CashCount) => void
  onClose: () => void
}) {
  const [active, setActive] = useState<Denomination | null>(null)
  const next = active === null ? undefined : DENOMINATIONS[DENOMINATIONS.indexOf(active) + 1]

  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={
        <Button variant="primary" className="min-h-16 w-full text-xl" onClick={onClose}>
          完成　合計 {money(cashTotal(count))}
        </Button>
      }
    >
      <p className="mb-3">點任一列開始輸入，會自動跳到下一個面額，數量隨時存檔。</p>
      <ul className="space-y-2">
        {DENOMINATIONS.map((d) => (
          <li key={d}>
            <button
              type="button"
              aria-label={`${d} 元，${count[d] ?? 0} ${unit(d)}`}
              onClick={() => setActive(d)}
              className="flex min-h-14 w-full items-center gap-2 rounded-xl border-2 border-tonal-edge bg-tonal px-3 text-lg font-bold active:bg-press"
            >
              <span className="w-20 text-left">{d} 元</span>
              <span className={count[d] === undefined ? '' : 'text-xl font-black'}>
                {count[d] === undefined ? '未填' : `× ${count[d]} ${unit(d)}`}
              </span>
              <span className="ml-auto">{money(d * (count[d] ?? 0))}</span>
            </button>
          </li>
        ))}
      </ul>
      {active !== null && (
        <NumberPad
          key={active}
          title={`${active} 元有幾${unit(active)}？`}
          label="數量"
          initial={count[active] || null}
          steps={[10, 20, 50]}
          max={9999}
          format={(n) => `${n} ${unit(active)}`}
          below={(n) => (
            <p className="mt-2 flex items-baseline justify-between rounded-lg bg-focus text-on-focus px-3 py-1.5 font-black">
              <span className="text-lg">小計</span>
              <span className="text-3xl">{money(active * n)}</span>
            </p>
          )}
          allowEmpty
          confirmLabel={next === undefined ? '完成' : `下一個：${next} 元`}
          onConfirm={(n) => {
            onChange({ ...count, [active]: n })
            setActive(next ?? null)
          }}
          onClose={() => setActive(null)}
        />
      )}
    </Dialog>
  )
}
