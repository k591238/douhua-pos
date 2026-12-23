import { useState, type ReactNode } from 'react'
import { Button, Choice, Dialog, Field, IntInput, TextInput } from '../components/ui'
import { money, parseRate } from '../lib/format'
import { newId, updateSettings, useStore } from '../store'
import { showToast } from '../toast'
import { LOW_CASH_DENOMINATIONS, type FeeRates, type MenuItem } from '../types'

export function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-3">
      <MenuSettings />
      <RateSettings />
      <CategorySettings />
      <LowCashSettings />
    </div>
  )
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border-2 border-stone-400 bg-white p-4">
      <h2 className="text-xl font-black">{title}</h2>
      {hint && <p className="mt-1">{hint}</p>}
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  )
}

function MenuSettings() {
  const { menu } = useStore().settings
  const [editing, setEditing] = useState<MenuItem | 'new' | null>(null)

  const move = (index: number, delta: number) => {
    const next = [...menu]
    ;[next[index], next[index + delta]] = [next[index + delta], next[index]]
    updateSettings({ menu: next })
  }
  const toggle = (id: string) =>
    updateSettings({ menu: menu.map((m) => (m.id === id ? { ...m, active: !m.active } : m)) })

  return (
    <Card title="品項菜單" hint="修改售價或成本只影響之後的新訂單，不會動到已成立的訂單。">
      {menu.length === 0 && <p className="text-lg font-bold">還沒有品項，請先新增第一個口味。</p>}
      <ul className="space-y-3">
        {menu.map((m, i) => (
          <li
            key={m.id}
            className={`rounded-xl border-2 p-3 ${m.active ? 'border-stone-400' : 'border-dashed border-stone-500 bg-stone-200'}`}
          >
            <p className="text-lg font-black break-words">
              {m.name}
              {!m.active && '（已下架）'}
            </p>
            <p className="font-bold">
              售價 {money(m.price)}・成本 {money(m.cost)}
            </p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              <Button aria-label={`${m.name} 上移`} disabled={i === 0} onClick={() => move(i, -1)}>
                ↑
              </Button>
              <Button aria-label={`${m.name} 下移`} disabled={i === menu.length - 1} onClick={() => move(i, 1)}>
                ↓
              </Button>
              <Button className="px-1!" aria-label={`編輯 ${m.name}`} onClick={() => setEditing(m)}>
                編輯
              </Button>
              <Button
                className="px-1!"
                aria-label={`${m.active ? '下架' : '上架'} ${m.name}`}
                onClick={() => toggle(m.id)}
              >
                {m.active ? '下架' : '上架'}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <Button variant="primary" className="w-full" onClick={() => setEditing('new')}>
        ＋ 新增品項
      </Button>
      {editing && <ItemDialog item={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </Card>
  )
}

function ItemDialog({ item, onClose }: { item: MenuItem | null; onClose: () => void }) {
  const { menu } = useStore().settings
  const [name, setName] = useState(item?.name ?? '')
  const [price, setPrice] = useState<number | null>(item?.price ?? null)
  const [cost, setCost] = useState<number | null>(item?.cost ?? null)

  const save = () => {
    if (price === null || cost === null) return
    const fields = { name: name.trim(), price, cost }
    updateSettings({
      menu: item
        ? menu.map((m) => (m.id === item.id ? { ...m, ...fields } : m))
        : [...menu, { id: newId(), active: true, ...fields }],
    })
    showToast(`「${fields.name}」已儲存`)
    onClose()
  }

  return (
    <Dialog
      title={item ? '編輯品項' : '新增品項'}
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          className="w-full"
          disabled={!name.trim() || price === null || cost === null}
          onClick={save}
        >
          儲存
        </Button>
      }
    >
      <div className="space-y-4">
        <Field label="品項名稱">
          <TextInput value={name} onChange={setName} maxLength={20} placeholder="例如 花生乾豆花" />
        </Field>
        <Field label="售價（NT$）">
          <IntInput value={price} onChange={setPrice} />
        </Field>
        <Field label="預估單份食材成本（NT$，整數）">
          <IntInput value={cost} onChange={setCost} />
        </Field>
        {price !== null && cost !== null && cost > price && (
          <p className="font-bold text-red-700">成本高於售價，請確認是否輸入正確。</p>
        )}
      </div>
    </Dialog>
  )
}

function RateSettings() {
  return (
    <Card title="支付手續費率">
      <div className="grid grid-cols-2 gap-3">
        <RateInput label="LINE Pay（%）" field="linepay" />
        <RateInput label="悠遊付（%）" field="easywallet" />
      </div>
    </Card>
  )
}

function RateInput({ label, field }: { label: string; field: keyof FeeRates }) {
  const { feeRates } = useStore().settings
  // 編輯中的文字；null 代表沒有在編輯，直接顯示已儲存的值
  const [text, setText] = useState<string | null>(null)
  const invalid = text !== null && parseRate(text) === null
  return (
    <div>
      <Field label={label}>
        <TextInput
          inputMode="decimal"
          aria-invalid={invalid}
          value={text ?? String(feeRates[field])}
          onChange={(v) => {
            setText(v)
            const rate = parseRate(v)
            if (rate !== null) updateSettings({ feeRates: { ...feeRates, [field]: rate } })
          }}
          onBlur={() => setText(null)}
        />
      </Field>
      {invalid && <p className="mt-1 font-bold text-red-700">請輸入 0～100，最多兩位小數</p>}
    </div>
  )
}

function CategorySettings() {
  const { expenseCategories } = useStore().settings
  const [name, setName] = useState('')
  const trimmed = name.trim()
  const duplicate = expenseCategories.includes(trimmed)

  const remove = (category: string) => {
    updateSettings({ expenseCategories: expenseCategories.filter((c) => c !== category) })
    showToast(`已刪除「${category}」`, () => updateSettings({ expenseCategories }))
  }

  return (
    <Card title="雜支類別" hint="點類別即可刪除。">
      <div className="flex flex-wrap gap-2">
        {expenseCategories.map((c) => (
          <Choice key={c} selected={false} className="px-4!" aria-label={`刪除 ${c}`} onClick={() => remove(c)}>
            {c} ✕
          </Choice>
        ))}
      </div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!trimmed || duplicate) return
          updateSettings({ expenseCategories: [...expenseCategories, trimmed] })
          setName('')
        }}
      >
        <TextInput
          aria-label="新類別名稱"
          placeholder="新類別名稱"
          maxLength={12}
          value={name}
          onChange={setName}
        />
        <Button type="submit" variant="primary" className="shrink-0" disabled={!trimmed || duplicate}>
          新增
        </Button>
      </form>
      {duplicate && <p className="font-bold text-red-700">已經有這個類別了</p>}
    </Card>
  )
}

function LowCashSettings() {
  const { lowCash } = useStore().settings
  return (
    <Card title="零錢警戒線" hint="開攤清點時，數量低於這裡就會提醒補零錢。">
      <div className="grid grid-cols-3 gap-3">
        {LOW_CASH_DENOMINATIONS.map((d) => (
          <Field key={d} label={`${d} 元（${d === 100 ? '張' : '個'}）`}>
            <IntInput
              value={lowCash[d]}
              onFocus={(e) => e.target.select()}
              onChange={(v) => updateSettings({ lowCash: { ...lowCash, [d]: v ?? 0 } })}
            />
          </Field>
        ))}
      </div>
    </Card>
  )
}
