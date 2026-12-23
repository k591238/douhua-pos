import { useState } from 'react'
import { money } from '../lib/format'
import { newId, saveExpense, useStore } from '../store'
import type { Expense } from '../types'
import { NumberPad } from './NumberPad'
import { Button, Choice, Dialog, Field, Section, TextInput } from './ui'

export function ExpenseDialog({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  const { expenseCategories } = useStore().settings
  const [category, setCategory] = useState(expense?.category ?? '')
  const [amount, setAmount] = useState<number | null>(expense?.amount ?? null)
  const [note, setNote] = useState(expense?.note ?? '')
  const [keypad, setKeypad] = useState(false)

  // 編輯舊支出時，類別可能已從設定頁刪除，仍要能顯示
  const categories =
    expense && !expenseCategories.includes(expense.category)
      ? [...expenseCategories, expense.category]
      : expenseCategories
  const ready = category !== '' && amount !== null

  return (
    <Dialog
      title={expense ? '編輯支出' : '新增支出'}
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          className="min-h-16 w-full text-xl"
          disabled={!ready}
          onClick={() => {
            if (!ready) return
            saveExpense({ id: expense?.id ?? newId(), category, amount, note: note.trim() })
            onClose()
          }}
        >
          {category === '' ? '請選擇類別' : amount === null ? '請輸入金額' : '儲存'}
        </Button>
      }
    >
      <div className="space-y-4">
        <Section title="類別">
          {categories.length === 0 && <p>目前沒有類別，請先到設定頁新增。</p>}
          <div className="grid grid-cols-3 gap-2">
            {categories.map((c) => (
              <Choice key={c} selected={category === c} onClick={() => setCategory(c)}>
                {c}
              </Choice>
            ))}
          </div>
        </Section>
        <button
          type="button"
          aria-label="支出金額，點擊輸入"
          onClick={() => setKeypad(true)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border-2 border-stone-500 bg-white p-3 active:bg-stone-100"
        >
          <span className="text-left">
            <span className="block text-lg leading-tight font-bold">金額</span>
            <span className="block text-blue-800 underline">點此輸入</span>
          </span>
          <span className="text-3xl font-black">{money(amount ?? 0)}</span>
        </button>
        <Field label="備註（選填）">
          <TextInput placeholder="例如：工讀生 5 小時" maxLength={50} value={note} onChange={setNote} />
        </Field>
      </div>
      {keypad && (
        <NumberPad
          title="輸入支出金額"
          label="金額"
          initial={amount}
          steps={[100, 500, 1000]}
          onConfirm={(n) => {
            setAmount(n)
            setKeypad(false)
          }}
          onClose={() => setKeypad(false)}
        />
      )}
    </Dialog>
  )
}
