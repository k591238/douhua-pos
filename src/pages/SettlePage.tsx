import { useState } from 'react'
import { CashCountDialog } from '../components/CashCountDialog'
import { CloseShiftDialog } from '../components/CloseShiftDialog'
import { ExpenseDialog } from '../components/ExpenseDialog'
import { ExportButtons } from '../components/ExportButtons'
import { Row, Summary } from '../components/Summary'
import { Button, Card } from '../components/ui'
import { diffLabel, money } from '../lib/format'
import { settle, type Settlement } from '../lib/settlement'
import { createTapGuard } from '../lib/tap'
import { deleteExpense, saveExpense, setCashCount, useStore } from '../store'
import { showToast } from '../toast'
import type { Expense, Shift } from '../types'

const canDelete = createTapGuard()

export function SettlePage({ goPos }: { goPos: () => void }) {
  const { shift, settings } = useStore()
  const [closing, setClosing] = useState(false)
  const [counting, setCounting] = useState<'openingCash' | 'closingCash' | null>(null)

  if (!shift) {
    return (
      <div className="mx-auto max-w-md space-y-4 p-6 text-center">
        <p className="text-xl font-black">尚未開啟場次</p>
        <p className="text-lg">先開啟今日場次，才能清點本金與結算。</p>
        <Button variant="primary" className="w-full" onClick={goPos}>
          前往開啟場次
        </Button>
      </div>
    )
  }

  const rates = shift.feeRates ?? settings.feeRates
  const result = settle(shift, rates)

  return (
    <div className="mx-auto grid max-w-5xl gap-4 p-3 md:grid-cols-2 md:items-start">
      <div className="space-y-4">
        <Card title="① 開攤本金">
          <CountRow
            counted={result.cash.openingCounted}
            total={result.cash.opening}
            onClick={() => setCounting('openingCash')}
          />
        </Card>
        <Expenses shift={shift} total={result.expenses} />
        <Card title="③ 收攤現金盤點">
          <CountRow
            counted={result.cash.closing !== null}
            total={result.cash.closing ?? 0}
            onClick={() => setCounting('closingCash')}
          />
          <CashCheck result={result} />
        </Card>
      </div>
      <div className="space-y-4">
        <Summary title="④ 今日結算" result={result} rates={rates} />
        <Card title="⑤ 匯出與結束場次">
          <ExportButtons shift={shift} rates={rates} />
          <Button variant="strong" className="w-full" onClick={() => setClosing(true)}>
            結束場次
          </Button>
        </Card>
      </div>

      {closing && (
        <CloseShiftDialog
          shift={shift}
          rates={rates}
          result={result}
          onClose={() => setClosing(false)}
          onDone={goPos}
        />
      )}
      {counting && (
        <CashCountDialog
          title={counting === 'openingCash' ? '開攤本金清點' : '收攤現金盤點'}
          count={shift[counting]}
          onChange={(count) => setCashCount(counting, count)}
          onClose={() => setCounting(null)}
        />
      )}
    </div>
  )
}

function CountRow({ counted, total, onClick }: { counted: boolean; total: number; onClick: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <p className={counted ? 'text-3xl font-black trial:text-4xl' : 'text-lg font-bold text-todo trial:rounded-full trial:bg-notice trial:px-4 trial:py-1.5'}>
        {counted ? money(total) : '還沒清點'}
      </p>
      <Button variant={counted ? 'secondary' : 'primary'} className="shrink-0" onClick={onClick}>
        {counted ? '修改' : '開始清點'}
      </Button>
    </div>
  )
}

const diffColor = (diff: number) =>
  diff === 0 ? 'bg-ok' : diff > 0 ? 'bg-over' : 'bg-danger text-on-danger'

function CashCheck({ result }: { result: Settlement }) {
  const { opening, openingCounted, closing, net, expected, diff } = result.cash
  if (closing === null || net === null || diff === null) return null
  return (
    <>
      <dl className="space-y-1">
        <Row label="實點現金總額" value={money(closing)} />
        <Row label="− 開攤總本金" value={money(opening)} />
        <Row label="實際現金淨收" value={money(net)} strong />
        <Row label="帳面現金應收" value={money(expected)} />
      </dl>
      <p className={`rounded-xl p-3 text-center text-2xl font-black ${diffColor(diff)}`}>{diffLabel(diff)}</p>
      {!openingCounted && (
        <p className="font-bold text-danger">開攤本金還沒清點，目前以 $0 計算，差額不準確。</p>
      )}
      {diff < 0 && result.expenses > 0 && (
        <p className="font-bold">
          今日有雜支 {money(result.expenses)}。如果其中有從錢箱拿現金付的，短少這個金額是正常的。
        </p>
      )}
    </>
  )
}

function Expenses({ shift, total }: { shift: Shift; total: number }) {
  const [editing, setEditing] = useState<Expense | 'new' | null>(null)
  const remove = (e: Expense) => {
    if (!canDelete()) return
    deleteExpense(e.id)
    showToast(`已刪除「${e.category}」${money(e.amount)}`, () => saveExpense(e))
  }
  return (
    <Card title="② 今日雜支">
      <ul className="space-y-2">
        {shift.expenses.map((e) => (
          <li key={e.id} className="rounded-xl border-2 border-line p-3 trial:bg-inset">
            <div className="flex items-baseline justify-between gap-3 text-lg font-bold">
              <span className="min-w-0 break-words">{e.category}</span>
              <span className="shrink-0 text-xl font-black">{money(e.amount)}</span>
            </div>
            {e.note && <p className="break-words">{e.note}</p>}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button aria-label={`編輯 ${e.category} ${money(e.amount)}`} onClick={() => setEditing(e)}>
                編輯
              </Button>
              <Button aria-label={`刪除 ${e.category} ${money(e.amount)}`} onClick={() => remove(e)}>
                刪除
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {shift.expenses.length > 0 && (
        <dl>
          <Row label="雜支合計" value={money(total)} strong />
        </dl>
      )}
      <Button variant="accent" className="w-full" onClick={() => setEditing('new')}>
        ＋ 新增支出
      </Button>
      {editing && (
        <ExpenseDialog expense={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      )}
    </Card>
  )
}
