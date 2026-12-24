import { useState } from 'react'
import { exportAll, exportSettings, parseBackup } from '../lib/backup'
import { saveFile } from '../lib/files'
import { money } from '../lib/format'
import { formatDate } from '../lib/report'
import { mergeShifts } from '../lib/shift'
import { storageUsage } from '../lib/storage'
import { importData, useStore } from '../store'
import { showToast } from '../toast'
import { TextDialog } from './TextDialog'
import { Button, Card, Dialog } from './ui'

const stamp = () => formatDate(Date.now()).replaceAll('/', '')

export function BackupSettings() {
  const { settings, shift, history } = useStore()
  const [open, setOpen] = useState<'text' | 'import' | null>(null)
  const save = async (name: string, content: string, done: string) => {
    if (await saveFile(`douhua-backup-${name}-${stamp()}.json`, content, 'application/json')) showToast(done)
  }
  return (
    <Card title="備份與還原" hint="換手機、平板，或怕手機遺失時使用。建議每次收攤後存一份完整備份。">
      <Button
        variant="export"
        className="w-full"
        onClick={() => save('full', exportAll({ settings, shift, history }, Date.now()), '完整備份已匯出')}
      >
        匯出完整備份（菜單＋所有帳）
      </Button>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="exportSoft" className="px-1!" onClick={() => save('menu', exportSettings(settings), '菜單備份已匯出')}>
          只匯出菜單
        </Button>
        <Button variant="exportSoft" className="px-1!" onClick={() => setOpen('text')}>
          複製菜單文字
        </Button>
      </div>
      <Button variant="import" className="w-full" onClick={() => setOpen('import')}>
        匯入備份
      </Button>
      {open === 'text' && (
        <TextDialog title="菜單備份文字" text={exportSettings(settings)} onClose={() => setOpen(null)} />
      )}
      {open === 'import' && <ImportDialog onClose={() => setOpen(null)} />}
    </Card>
  )
}

function ImportDialog({ onClose }: { onClose: () => void }) {
  const { settings, shift, history } = useStore()
  const [text, setText] = useState('')
  const [failed, setFailed] = useState(false)
  const result = text.trim() ? parseBackup(text) : null
  const merged = result?.ok ? mergeShifts({ shift, history }, result, result.exportedAt) : null

  const confirm = () => {
    if (!result?.ok || !merged) return
    const before = { settings, shift, history }
    if (!importData({ settings: result.settings, shift: merged.shift, history: merged.history }))
      return setFailed(true)
    showToast('備份已還原', () => importData(before))
    onClose()
  }

  return (
    <Dialog
      title="匯入備份"
      onClose={onClose}
      footer={
        <Button variant="danger" className="min-h-16 w-full text-xl" disabled={!result?.ok} onClick={confirm}>
          {result?.ok ? '確認匯入' : '請先選擇備份'}
        </Button>
      }
    >
      <div className="space-y-4">
        <label className="block">
          <span className="mb-1 block font-bold">選擇備份檔</span>
          <input
            type="file"
            accept=".json,application/json,text/plain"
            className="w-full rounded-xl border-2 border-edge bg-surface p-3 font-bold"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (file) setText(await file.text())
            }}
          />
        </label>
        <label className="block">
          <span className="mb-1 block font-bold">或貼上備份文字</span>
          <textarea
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-xl border-2 border-edge bg-surface p-3"
          />
        </label>
        {result && !result.ok && (
          <p role="alert" className="font-bold text-danger">
            {result.error}
          </p>
        )}
        {failed && (
          <p role="alert" className="rounded-xl bg-danger p-3 text-lg font-bold text-on-danger">
            空間不足，沒有匯入，原本的資料沒有變動。請先到「紀錄」刪除舊場次。
          </p>
        )}
        {result?.ok && merged && (
          <div className="space-y-2 rounded-xl bg-notice p-3 text-lg font-bold">
            {result.full && (
              <p>
                帳目：補上 {merged.added} 個場次，現有的場次都會保留。
              </p>
            )}
            <p>
              菜單：用這 {result.settings.menu.length} 個品項取代目前的 {settings.menu.length} 個：
            </p>
            <ul className="list-disc pl-6">
              {result.settings.menu.map((m) => (
                <li key={m.id}>
                  {m.name} {money(m.price)}
                </li>
              ))}
            </ul>
            <p>費率和雜支類別也會一起取代。</p>
          </div>
        )}
      </div>
    </Dialog>
  )
}

export function StorageCard() {
  useStore() // 資料變動時重新計算
  const percent = storageUsage(localStorage)
  const high = percent >= 70
  return (
    <Card title="儲存空間">
      <p className={`text-lg font-bold ${high ? 'text-danger' : ''}`}>約使用 {percent}%</p>
      <div className="h-4 overflow-hidden rounded-full bg-pad">
        <div className={`h-full ${high ? 'bg-danger' : 'bg-chart'}`} style={{ width: `${percent}%` }} />
      </div>
      <p>快滿時會提醒你。到「紀錄」選舊場次，匯出後刪除，就能釋出空間。</p>
    </Card>
  )
}

/** 開攤前提醒，避免營業到一半才存滿 */
export function StorageWarning() {
  const percent = storageUsage(localStorage)
  if (percent < 70) return null
  return (
    <p role="alert" className="rounded-xl bg-danger p-4 text-lg font-bold text-on-danger">
      儲存空間已使用約 {percent}%。開攤前請先到「設定」匯出完整備份，再到「紀錄」刪除舊場次。
    </p>
  )
}
