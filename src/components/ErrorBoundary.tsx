import { Component, type ReactNode } from 'react'
import { exportRaw } from '../lib/backup'
import { saveFile } from '../lib/files'
import { Button } from './ui'

/** 程式出錯時的最後防線：不留白屏，並讓使用者能把資料帶出來 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null }

  static getDerivedStateFromError(error: unknown) {
    return { message: error instanceof Error ? error.message : String(error) }
  }

  render() {
    if (this.state.message === null) return this.props.children
    return (
      <div className="mx-auto flex h-full max-w-md flex-col justify-center gap-4 p-6">
        <h1 className="text-2xl font-black">畫面發生錯誤</h1>
        <p className="text-lg font-bold">你的帳還在這台裝置裡，沒有消失。請先按「重新開啟」。</p>
        <Button variant="primary" className="min-h-16 text-xl" onClick={() => window.location.reload()}>
          重新開啟
        </Button>
        <p className="text-lg">如果又回到這個畫面，請先匯出資料保存，再把下面的訊息截圖回報。不要刪除 App。</p>
        <Button variant="export" onClick={() => saveFile('douhua-backup-rescue.json', exportRaw(localStorage), 'application/json')}>
          匯出全部資料
        </Button>
        <p className="rounded-xl bg-surface p-3 break-words">{this.state.message}</p>
      </div>
    )
  }
}
