import { useState } from 'react'
import { applyUpdate, needsInstall, usePwa } from '../pwa'
import { Button, Card } from './ui'

/** 只放在「開啟場次」與「設定」，不打斷點餐與結帳 */
export function UpdateNotice() {
  const { updateReady } = usePwa()
  const [updating, setUpdating] = useState(false)
  if (!updateReady) return null
  return (
    <div className="space-y-2 rounded-xl bg-amber-300 p-4">
      <p className="text-lg font-black">有新版本可以更新</p>
      <p className="font-bold">更新只要幾秒，訂單、購物車和設定都會保留。</p>
      <Button variant="primary" className="w-full"
        disabled={updating}
        onClick={() => {
          setUpdating(true)
          applyUpdate()
        }}
      >
        {updating ? '更新中…' : '立即更新'}
      </Button>
    </div>
  )
}

export function InstallNotice() {
  if (!needsInstall) return null
  return (
    <div className="rounded-xl border-2 border-red-700 bg-white p-4">
      <p className="text-lg font-black">請先加入主畫面，再開始記帳</p>
      <p className="mt-1">
        在 Safari 按「分享」→「加入主畫面」，之後都從主畫面圖示開啟。Safari 和主畫面的資料是分開的，混用會找不到帳。
      </p>
    </div>
  )
}

export function AppInfo() {
  const { offlineReady } = usePwa()
  const built = new Date(__BUILD_TIME__).toLocaleString('zh-TW', { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <Card title="關於這個 App">
      <p className="font-bold">
        {offlineReady ? '✓ 已存到這台裝置，沒有網路也能使用' : '尚未完成離線準備，請連網停留幾秒後重新開啟'}
      </p>
      <p>版本：{built}</p>
    </Card>
  )
}
