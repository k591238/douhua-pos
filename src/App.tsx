import { useState } from 'react'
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
  { id: 'pos', icon: '🍮', label: '點餐' },
  { id: 'settle', icon: '💰', label: '結算' },
  { id: 'history', icon: '📒', label: '紀錄' },
  { id: 'settings', icon: '⚙️', label: '設定' },
] as const
type Tab = (typeof TABS)[number]['id']

export default function App() {
  const { shift, saveFailed } = useStore()
  const toast = useToast()
  const { updateReady } = usePwa()
  const [tab, setTab] = useState<Tab>('pos')
  const [renaming, setRenaming] = useState(false)

  return (
    <div className="relative flex h-full flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <header className="flex touch-none min-h-16 items-center justify-between gap-3 bg-stone-900 px-3 pt-[env(safe-area-inset-top)] text-white">
        {shift ? (
          <>
            <button
              type="button"
              aria-label={`場次 ${shift.name}，點擊修改名稱`}
              className="min-h-14 min-w-0 flex-1 truncate text-left text-xl font-black"
              onClick={() => setRenaming(true)}
            >
              {shift.name} ✎
            </button>
            <p className="shrink-0 text-lg font-bold">
              已售 <span className="text-2xl font-black text-amber-300">{soldBowls(shift)}</span> 碗
            </p>
          </>
        ) : (
          <p className="text-xl font-black">尚未開啟場次</p>
        )}
      </header>

      {toast && (
        <div
          role="status"
          className="absolute inset-x-0 top-0 z-10 flex touch-none min-h-16 items-center gap-2 bg-emerald-800 px-3 pt-[env(safe-area-inset-top)] text-white"
        >
          <p className="min-w-0 flex-1 text-xl font-black">{toast.text}</p>
          {toast.undo && (
            <button
              type="button"
              className="min-h-14 rounded-xl bg-white px-4 text-lg font-bold text-stone-950"
              onClick={() => {
                toast.undo?.()
                hideToast()
              }}
            >
              復原
            </button>
          )}
          <button type="button" aria-label="關閉提示" className="min-h-14 min-w-14 text-xl font-bold" onClick={hideToast}>
            ✕
          </button>
        </div>
      )}

      {saveFailed && (
        <p role="alert" className="bg-red-700 p-3 text-lg font-bold text-white">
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

      <nav className="grid touch-none grid-cols-4 border-t-2 border-stone-400 bg-white">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => setTab(t.id)}
            className={`min-h-16 pb-[env(safe-area-inset-bottom)] text-lg font-black ${tab === t.id ? 'bg-stone-900 text-white' : 'text-stone-950'}`}
          >
            <span aria-hidden className="block text-xl leading-tight">
              {t.icon}
            </span>
            {t.label}
            {t.id === 'settings' && updateReady && (
              <span className="ml-1 rounded-full bg-red-700 px-1.5 text-base text-white">新</span>
            )}
          </button>
        ))}
      </nav>

      {renaming && shift && <ShiftNameDialog name={shift.name} onClose={() => setRenaming(false)} />}
    </div>
  )
}
