import { useEffect, useState } from 'react'
import { CheckoutDialog } from '../components/CheckoutDialog'
import { CollectDialog, PendingList, type CollectTarget } from '../components/PendingList'
import { StorageWarning } from '../components/BackupSettings'
import { InstallNotice, UpdateNotice } from '../components/PwaNotice'
import { ChevronIcon } from '../components/icons'
import { Button, Field, TextInput } from '../components/ui'
import { VoidDialog } from '../components/VoidDialog'
import { money, orderLabel } from '../lib/format'
import { itemColors } from '../lib/itemColor'
import { draftTotals, pendingOrders } from '../lib/orders'
import { EMPTY_DRAFT } from '../lib/schema'
import { isCounted } from '../lib/settlement'
import { defaultShiftName, isStaleShift } from '../lib/shift'
import { changeQty, openShift, setDraft, useStore } from '../store'
import { showToast } from '../toast'
import type { Order } from '../types'

/** 依序對應 index.css 的品項色。Tailwind 需要完整的類別名稱，不可用字串組合 */
const ITEM_BG = [
  'trial:bg-item-1',
  'trial:bg-item-2',
  'trial:bg-item-3',
  'trial:bg-item-4',
  'trial:bg-item-5',
  'trial:bg-item-6',
  'trial:bg-item-7',
  'trial:bg-item-8',
]

/** 目前時間，回到前景時更新。主畫面 App 可能隔天才又打開 */
function useNow() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const refresh = () => setNow(Date.now())
    document.addEventListener('visibilitychange', refresh)
    const t = window.setInterval(refresh, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.clearInterval(t)
    }
  }, [])
  return now
}

export function PosPage({ goSettings, goSettle }: { goSettings: () => void; goSettle: () => void }) {
  const { shift, settings, draft } = useStore()
  const [checkout, setCheckout] = useState(false)
  const [voiding, setVoiding] = useState<Order | null>(null)
  const [collect, setCollect] = useState<CollectTarget | null>(null)
  const now = useNow()

  if (!shift) return <OpenShift />

  const menu = settings.menu.filter((m) => m.active)
  const colors = itemColors(settings.menu)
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
      className="min-h-16 w-full text-xl trial:enabled:text-2xl"
      disabled={count === 0}
      onClick={() => setCheckout(true)}
    >
      {count === 0 ? '請先點選品項' : `結帳　${count} 碗　${money(total)}`}
    </Button>
  )

  const cart = (
    <section className="rounded-xl border-2 border-line bg-surface p-3">
      <div className="flex min-h-14 items-center justify-between">
        <h2 className="text-xl font-black">購物車</h2>
        {count > 0 && <Button onClick={clear}>清空</Button>}
      </div>
      {count === 0 && <p className="text-lg">點品項加入，點一下加 1 碗</p>}
      <ul className="divide-y-2 divide-rule">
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

      <div className="scroll-area min-h-0 flex-1 space-y-3 p-3">
        {isStaleShift(shift, now) ? (
          <Reminder text={`這是 ${defaultShiftName(shift.openedAt).trim()} 開的場次，還沒結束`} action="去結束" onClick={goSettle} />
        ) : (
          shift.orders.length === 0 &&
          !isCounted(shift.openingCash) && (
            <Reminder text="還沒清點開攤本金" action="去清點" onClick={goSettle} />
          )
        )}
        {menu.length === 0 && (
          <div className="space-y-3 p-3 text-center">
            <p className="text-xl font-black">目前沒有上架的品項</p>
            <p className="text-lg">到設定頁新增口味，或把已下架的品項重新上架。</p>
            <Button variant="primary" className="w-full" onClick={goSettings}>
              前往設定品項
            </Button>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {menu.map((m) => {
            const qty = qtyOf(m.id)
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => changeQty(m.id, 1)}
                className={`grain relative min-h-28 rounded-2xl border-3 p-3 text-left active:bg-emerald-200 trial:flex trial:flex-col trial:justify-between trial:gap-2 trial:border-transparent trial:bg-origin-border trial:active:brightness-85 ${
                  qty > 0
                    ? 'border-emerald-800 bg-emerald-50 trial:border-ink!'
                    : 'border-stone-500 bg-white'
                } ${ITEM_BG[colors.get(m.id) ?? 0]}`}
              >
                <span className="block pr-8 text-xl leading-tight font-black break-words">{m.name}</span>
                <span className="mt-1 block text-xl font-bold trial:mt-0 trial:self-end trial:text-[2rem] trial:leading-none trial:font-semibold">
                  {money(m.price)}
                </span>
                {qty > 0 && (
                  <span
                    key={qty}
                    className="absolute top-2 right-2 min-w-9 rounded-full bg-emerald-800 px-2 py-1 text-center text-lg font-black text-white trial:bg-ink trial:text-xl trial:motion-safe:animate-pop"
                  >
                    {qty}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <div className="md:hidden">{cart}</div>
      </div>

      <div className="touch-none border-t-2 border-rule bg-surface p-3 md:hidden">{checkoutButton}</div>

      <aside className="scroll-area hidden min-h-0 flex-col gap-3 border-l-2 border-rule p-3 md:flex">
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

function Reminder({ text, action, onClick }: { text: string; action: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl bg-notice px-3 py-2 text-left text-lg font-bold active:bg-notice-press"
    >
      <span>{text}</span>
      <span className="shrink-0 underline">{action}</span>
    </button>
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
    <div className="border-b-2 border-rule bg-strip grain trial:border-strip md:hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-14 w-full touch-none items-center gap-2 px-3 text-lg font-black"
      >
        <span className="shrink-0">
          待取餐{' '}
          <span key={orders.length} className="inline-block trial:motion-safe:animate-pop">
            {orders.length}
          </span>
        </span>
        {unpaid > 0 && <span className="shrink-0 rounded-lg bg-danger px-2 text-on-danger">未收款 {unpaid}</span>}
        <span className="min-w-0 flex-1 truncate text-left text-base font-bold">
          {!open && orders.map(orderLabel).join('、')}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {open ? '收合' : '展開'}
          <ChevronIcon up={open} className="size-4" />
        </span>
      </button>
      {open && (
        <div className="scroll-area max-h-[45dvh] px-3 pb-3">
          <PendingList orders={orders} onCollect={onCollect} onVoid={onVoid} />
        </div>
      )}
    </div>
  )
}

function OpenShift() {
  const now = useNow()
  // 還沒輸入前跟著日期走，避免隔天打開仍是昨天的日期
  const [typed, setName] = useState<string | null>(null)
  const name = typed ?? defaultShiftName(now)
  return (
    <div className="mx-auto max-w-md space-y-4 p-6">
      <UpdateNotice />
      <InstallNotice />
      <StorageWarning />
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
