import { useState } from 'react'
import { BackupSettings, StorageCard } from '../components/BackupSettings'
import { ChevronIcon, CloseIcon } from '../components/icons'
import { AppInfo, InstallNotice, UpdateNotice } from '../components/PwaNotice'
import { Button, Card, Choice, Dialog, Field, IntInput, TextInput } from '../components/ui'
import { money, parseRate } from '../lib/format'
import { createTapGuard } from '../lib/tap'
import { newId, updateSettings, useStore } from '../store'
import { showToast } from '../toast'
import type { MenuItem } from '../types'

const canDelete = createTapGuard()

export function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-3">
      <UpdateNotice />
      <InstallNotice />
      <MenuSettings />
      <RateSettings />
      <CategorySettings />
      <BackupSettings />
      <StorageCard />
      <AppInfo />
    </div>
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
            className={`rounded-xl border-2 p-3 ${m.active ? 'border-transparent bg-inset' : 'border-dashed border-edge bg-off'}`}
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
                <ChevronIcon up className="mx-auto size-5" />
              </Button>
              <Button aria-label={`${m.name} 下移`} disabled={i === menu.length - 1} onClick={() => move(i, 1)}>
                <ChevronIcon className="mx-auto size-5" />
              </Button>
              <Button variant="edit" className="px-1!" aria-label={`編輯 ${m.name}`} onClick={() => setEditing(m)}>
                編輯
              </Button>
              <Button
                variant={m.active ? 'pause' : 'add'}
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
      <Button variant="add" className="w-full" onClick={() => setEditing('new')}>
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
          <p className="font-bold text-danger">成本高於售價，請確認是否輸入正確。</p>
        )}
      </div>
    </Dialog>
  )
}

function RateSettings() {
  const { feeRates } = useStore().settings
  const [editing, setEditing] = useState(false)
  if (editing) return <RateForm onDone={() => setEditing(false)} />
  return (
    <Card title="支付手續費率">
      <div className="flex items-center justify-between gap-3">
        <p className="text-lg font-bold">
          <span className="whitespace-nowrap">LINE Pay {feeRates.linepay}%</span> ·{' '}
          <span className="whitespace-nowrap">悠遊付 {feeRates.easywallet}%</span>
        </p>
        <Button variant="edit" className="shrink-0" aria-label="編輯支付手續費率" onClick={() => setEditing(true)}>
          編輯
        </Button>
      </div>
    </Card>
  )
}

function RateForm({ onDone }: { onDone: () => void }) {
  const { feeRates } = useStore().settings
  const [linepayText, setLinepay] = useState(String(feeRates.linepay))
  const [easywalletText, setEasywallet] = useState(String(feeRates.easywallet))
  const linepay = parseRate(linepayText)
  const easywallet = parseRate(easywalletText)
  const valid = linepay !== null && easywallet !== null

  return (
    <Card title="支付手續費率">
      <div className="grid grid-cols-2 gap-3">
        <Field label="LINE Pay（%）">
          <TextInput inputMode="decimal" value={linepayText} onChange={setLinepay} />
        </Field>
        <Field label="悠遊付（%）">
          <TextInput inputMode="decimal" value={easywalletText} onChange={setEasywallet} />
        </Field>
      </div>
      {!valid && <p className="font-bold text-danger">費率請輸入 0～100，最多兩位小數</p>}
      <div className="grid grid-cols-2 gap-3">
        <Button onClick={onDone}>取消</Button>
        <Button
          variant="primary"
          disabled={!valid}
          onClick={() => {
            if (!valid) return
            updateSettings({ feeRates: { linepay, easywallet } })
            showToast('手續費率已儲存')
            onDone()
          }}
        >
          儲存
        </Button>
      </div>
    </Card>
  )
}

function CategorySettings() {
  const { expenseCategories } = useStore().settings
  const [name, setName] = useState('')
  const trimmed = name.trim()
  const duplicate = expenseCategories.includes(trimmed)

  const remove = (category: string) => {
    if (!canDelete()) return
    const index = expenseCategories.indexOf(category)
    updateSettings({ expenseCategories: expenseCategories.filter((c) => c !== category) })
    // 放回原位，並保留這段期間新增的類別
    showToast(`已刪除「${category}」`, () =>
      updateSettings((s) =>
        s.expenseCategories.includes(category)
          ? {}
          : {
              expenseCategories: [
                ...s.expenseCategories.slice(0, index),
                category,
                ...s.expenseCategories.slice(index),
              ],
            },
      ),
    )
  }

  return (
    <Card title="雜支類別" hint="點類別即可刪除，刪除後 7 秒內可按上方的「復原」。">
      <div className="flex flex-wrap gap-2">
        {expenseCategories.map((c) => (
          <Choice key={c} selected={false} className="px-4!" aria-label={`刪除 ${c}`} onClick={() => remove(c)}>
            <span className="flex items-center gap-2">
              {c}
              <CloseIcon className="size-4 text-danger" />
            </span>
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
        <Button type="submit" variant="add" className="shrink-0" disabled={!trimmed || duplicate}>
          新增
        </Button>
      </form>
      {duplicate && <p className="font-bold text-danger">已經有這個類別了</p>}
    </Card>
  )
}
