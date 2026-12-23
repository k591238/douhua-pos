import { useState } from 'react'
import { CheckoutDialog } from '../components/CheckoutDialog'
import { CollectDialog, PendingList, type CollectTarget } from '../components/PendingList'
import { InstallNotice, UpdateNotice } from '../components/PwaNotice'
import { Button, Field, TextInput } from '../components/ui'
import { VoidDialog } from '../components/VoidDialog'
import { money, orderLabel } from '../lib/format'
import { draftTotals, pendingOrders } from '../lib/orders'
import { EMPTY_DRAFT } from '../lib/schema'
import { changeQty, openShift, setDraft, useStore } from '../store'
import { showToast } from '../toast'
import type { Order } from '../types'

export function PosPage({ goSettings }: { goSettings: () => void }) {
  const { shift, settings, draft } = useStore()
  const [checkout, setCheckout] = useState(false)
  const [voiding, setVoiding] = useState<Order | null>(null)
  const [collect, setCollect] = useState<CollectTarget | null>(null)

  if (!shift) return <OpenShift />

  const menu = settings.menu.filter((m) => m.active)
  if (menu.length === 0) {
    return (
      <div className="mx-auto max-w-md space-y-4 p-6 text-center">
        <p className="text-xl font-black">還沒有可販售的品項</p>
        <p className="text-lg">先到設定頁新增豆花口味、售價與成本。</p>
        <Button variant="primary" className="w-full" onClick={goSettings}>
          前往新增品項
        </Button>
      </div>
    )
  }

  const pending = pendingOrders(shift)
  const { items, count, total } = draftTotals(draft, settings.menu)
  const qtyOf = (id: string) => items.find((i) => i.itemId === id)?.qty ?? 0
  const clear = () => {
    setDraft(EMPTY_DRAFT)
    showToast('購物車已清空', () => setDraft(draft))
  }

  const checkoutButton = (
    <Button
      variant="primary"
      className="min-h-16 w-full text-xl"
      disabled={count === 0}
      onClick={() => setCheckout(true)}
    >
      {count === 0 ? '請先點選品項' : `結帳　${count} 碗　${money(total)}`}
    </Button>
  )

  const cart = (
    <section className="rounded-xl border-2 border-stone-400 bg-white p-3">
      <div className="flex min-h-14 items-center justify-between">
        <h2 className="text-xl font-black">購物車</h2>
        {count > 0 && <Button onClick={clear}>清空</Button>}
      </div>
      {count === 0 && <p className="text-lg">點品項加入，點一下加 1 碗</p>}
      <ul className="divide-y-2 divide-stone-200">
        {items.map((i) => (
          <li key={i.itemId} className="flex items-center gap-2 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold break-words">{i.name}</p>
              <p className="font-bold">{money(i.price * i.qty)}</p>
            </div>
            <Button className="w-14 text-2xl" aria-label={`${i.name} 減 1`} onClick={() => changeQty(i.itemId, -1)}>
              −
            </Button>
            <span className="w-8 text-center text-2xl font-black">{i.qty}</span>
            <Button className="w-14 text-2xl" aria-label={`${i.name} 加 1`} onClick={() => changeQty(i.itemId, 1)}>
              +
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )

  return (
    <div className="flex h-full flex-col md:grid md:grid-cols-[minmax(0,1fr)_minmax(20rem,2fr)] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <PendingStrip orders={pending} onCollect={setCollect} onVoid={setVoiding} />

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {menu.map((m) => {
            const qty = qtyOf(m.id)
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => changeQty(m.id, 1)}
                className={`relative min-h-28 rounded-2xl border-3 p-3 text-left active:bg-emerald-200 ${
                  qty > 0 ? 'border-emerald-800 bg-emerald-50' : 'border-stone-500 bg-white'
                }`}
              >
                <span className="block pr-8 text-xl leading-tight font-black break-words">{m.name}</span>
                <span className="mt-1 block text-xl font-bold">{money(m.price)}</span>
                {qty > 0 && (
                  <span className="absolute top-2 right-2 min-w-9 rounded-full bg-emerald-800 px-2 py-1 text-center text-lg font-black text-white">
                    {qty}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <div className="md:hidden">{cart}</div>
      </div>

      <div className="border-t-2 border-stone-300 bg-white p-3 md:hidden">{checkoutButton}</div>

      <aside className="hidden min-h-0 flex-col gap-3 overflow-y-auto border-l-2 border-stone-300 p-3 md:flex">
        {cart}
        {checkoutButton}
        <section>
          <h2 className="mb-2 text-xl font-black">待取餐（{pending.length}）</h2>
          <PendingList orders={pending} onCollect={setCollect} onVoid={setVoiding} />
        </section>
      </aside>

      {checkout && <CheckoutDialog onClose={() => setCheckout(false)} />}
      {collect && <CollectDialog target={collect} onClose={() => setCollect(null)} />}
      {voiding && <VoidDialog order={voiding} onClose={() => setVoiding(null)} />}
    </div>
  )
}

/** 手機版：常駐在點餐頁上方，可折疊 */
function PendingStrip({
  orders,
  onCollect,
  onVoid,
}: {
  orders: Order[]
  onCollect: (t: CollectTarget) => void
  onVoid: (o: Order) => void
}) {
  const [open, setOpen] = useState(false)
  const unpaid = orders.filter((o) => o.payment === null).length
  return (
    <div className="border-b-2 border-stone-300 bg-amber-100 md:hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-14 w-full items-center gap-2 px-3 text-lg font-black"
      >
        <span className="shrink-0">待取餐 {orders.length}</span>
        {unpaid > 0 && <span className="shrink-0 rounded-lg bg-red-700 px-2 text-white">未收款 {unpaid}</span>}
        <span className="min-w-0 flex-1 truncate text-left text-base font-bold">
          {!open && orders.map(orderLabel).join('、')}
        </span>
        <span className="shrink-0">{open ? '收合 ▲' : '展開 ▼'}</span>
      </button>
      {open && (
        <div className="max-h-[45dvh] overflow-y-auto overscroll-contain px-3 pb-3">
          <PendingList orders={orders} onCollect={onCollect} onVoid={onVoid} />
        </div>
      )}
    </div>
  )
}

function OpenShift() {
  const [name, setName] = useState(() => {
    const d = new Date()
    return `${d.getMonth() + 1}/${d.getDate()} `
  })
  return (
    <div className="mx-auto max-w-md space-y-4 p-6">
      <UpdateNotice />
      <InstallNotice />
      <h2 className="text-2xl font-black">開啟今日場次</h2>
      <Field label="場次名稱（日期＋市集名）">
        <TextInput value={name} onChange={setName} placeholder="例如 12/26 華山市集" maxLength={30} />
      </Field>
      <Button
        variant="primary"
        className="min-h-16 w-full text-xl"
        disabled={!name.trim()}
        onClick={() => openShift(name.trim())}
      >
        開始營業
      </Button>
    </div>
  )
}
