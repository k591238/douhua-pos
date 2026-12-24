import { useState } from 'react'
import { BowlIcon, CalculatorIcon, CloseIcon, PencilIcon, ReceiptIcon, SlidersIcon } from './components/icons'
import { ShiftNameDialog } from './components/ShiftNameDialog'
import { soldBowls } from './lib/orders'
import { HistoryPage } from './pages/HistoryPage'
import { PosPage } from './pages/PosPage'
import { SettlePage } from './pages/SettlePage'
import { SettingsPage } from './pages/SettingsPage'
import { usePwa } from './pwa'
import { useStore } from './store'
import { hideToast, useToast } from './toast'

const TABS = [
  { id: 'pos', Icon: BowlIcon, label: '點餐' },
  { id: 'settle', Icon: CalculatorIcon, label: '結算' },
  { id: 'history', Icon: ReceiptIcon, label: '紀錄' },
  { id: 'settings', Icon: SlidersIcon, label: '設定' },
] as const
type Tab = (typeof TABS)[number]['id']

/** 美術試看版啟用的分頁。確認後改為全部套用，並移除這個清單 */
const TRIAL_TABS: Tab[] = ['pos', 'settle']

export default function App() {
  const { shift, saveFailed } = useStore()
  const toast = useToast()
  const { updateReady } = usePwa()
  const [tab, setTab] = useState<Tab>('pos')
  const [renaming, setRenaming] = useState(false)

  return (
    <div
      data-look={TRIAL_TABS.includes(tab) ? 'trial' : undefined}
      className="relative flex h-full flex-col bg-page grain text-ink pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
    >
      <header className="flex touch-none min-h-16 items-center justify-between gap-3 bg-bar grain px-3 pt-[env(safe-area-inset-top)] text-white">
        {shift ? (
          <>
            <button
              type="button"
              aria-label={`場次 ${shift.name}，點擊修改名稱`}
              className="flex min-h-14 min-w-0 flex-1 items-center gap-2 text-left text-xl font-black"
              onClick={() => setRenaming(true)}
            >
              <span className="truncate">{shift.name}</span>
              <PencilIcon className="size-4" />
            </button>
            <p className="shrink-0 text-lg font-bold">
              已售 <span className="text-2xl font-black text-sold trial:text-3xl">{soldBowls(shift)}</span> 碗
            </p>
          </>
        ) : (
          <p className="text-xl font-black">尚未開啟場次</p>
        )}
      </header>

      {toast && (
        <div
          key={toast.text}
          role="status"
          className="absolute inset-x-0 top-0 z-10 flex touch-none min-h-16 items-center gap-2 bg-toast grain px-3 trial:motion-safe:animate-drop pt-[env(safe-area-inset-top)] text-on-toast"
        >
          <p className="min-w-0 flex-1 text-xl font-black">{toast.text}</p>
          {toast.undo && (
            <button
              type="button"
              className="min-h-14 rounded-xl bg-surface px-4 text-lg font-bold text-ink"
              onClick={() => {
                toast.undo?.()
                hideToast()
              }}
            >
              復原
            </button>
          )}
          <button type="button" aria-label="關閉提示" className="min-h-14 min-w-14 text-xl font-bold" onClick={hideToast}>
            <CloseIcon className="size-5" />
          </button>
        </div>
      )}

      {saveFailed && (
        <p role="alert" className="bg-danger p-3 text-lg font-bold text-on-danger">
          資料無法存檔！請勿關閉或重新整理此頁，並先用紙筆記錄訂單。可能是儲存空間已滿：請到「紀錄」匯出並刪除舊場次。
        </p>
      )}

      {/* 點餐頁自己分區捲動，其餘頁面由 main 捲動。
          key：每個分頁用全新的捲動區，否則 iOS 會把上一頁的捲動位置帶過來，造成點餐頁被推出畫面 */}
      <main key={tab} className={`min-h-0 flex-1 ${tab === 'pos' ? 'overflow-y-auto overscroll-contain' : 'scroll-area'}`}>
        {tab === 'pos' && <PosPage goSettings={() => setTab('settings')} goSettle={() => setTab('settle')} />}
        {tab === 'settle' && <SettlePage goPos={() => setTab('pos')} />}
        {tab === 'history' && <HistoryPage />}
        {tab === 'settings' && <SettingsPage />}
      </main>

      <nav className="grid touch-none grid-cols-4 border-t-2 border-line bg-surface trial:border-rule">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => setTab(t.id)}
            className={`min-h-16 pt-1.5 pb-[env(safe-area-inset-bottom)] text-lg leading-6 font-black ${tab === t.id ? 'bg-bar text-white trial:bg-surface trial:text-ink' : 'text-ink'}`}
          >
            {/* 目前分頁：試看版以黑色膠囊標示，不只靠顏色 */}
            <span
              className={`mx-auto flex h-7 w-14 items-center justify-center rounded-full ${tab === t.id ? 'trial:bg-bar trial:text-white trial:motion-safe:animate-pop' : ''}`}
            >
              <t.Icon />
            </span>
            {t.label}
            {t.id === 'settings' && updateReady && (
              <span className="ml-1 rounded-full bg-danger px-1.5 text-base text-on-danger">新</span>
            )}
          </button>
        ))}
      </nav>

      {renaming && shift && <ShiftNameDialog name={shift.name} onClose={() => setRenaming(false)} />}
    </div>
  )
}
