import { useState } from 'react'
import { exportSettings, parseSettings } from '../lib/backup'
import { saveFile } from '../lib/files'
import { money } from '../lib/format'
import { formatDate } from '../lib/report'
import { updateSettings, useStore } from '../store'
import { showToast } from '../toast'
import { TextDialog } from './TextDialog'
import { Button, Card, Dialog } from './ui'

export function BackupSettings() {
  const { settings } = useStore()
  const [open, setOpen] = useState<'text' | 'import' | null>(null)
  return (
    <Card title="設定備份與還原" hint="換手機或平板時，可把菜單、費率和雜支類別搬過去。不包含訂單帳目。">
      <div className="grid grid-cols-2 gap-2">
        <Button
          className="px-1!"
          onClick={async () => {
            const name = `douhua-backup-${formatDate(Date.now()).replaceAll('/', '')}.json`
            if (await saveFile(name, exportSettings(settings), 'application/json')) showToast('設定備份已匯出')
          }}
        >
          匯出檔案
        </Button>
        <Button className="px-1!" onClick={() => setOpen('text')}>
          複製文字
        </Button>
        <Button variant="primary" className="col-span-2" onClick={() => setOpen('import')}>
          匯入備份
        </Button>
      </div>
      {open === 'text' && (
        <TextDialog title="設定備份文字" text={exportSettings(settings)} onClose={() => setOpen(null)} />
      )}
      {open === 'import' && <ImportDialog onClose={() => setOpen(null)} />}
    </Card>
  )
}

function ImportDialog({ onClose }: { onClose: () => void }) {
  const { settings } = useStore()
  const [text, setText] = useState('')
  const result = text.trim() ? parseSettings(text) : null
  return (
    <Dialog
      title="匯入設定備份"
      onClose={onClose}
      footer={
        <Button
          variant="danger"
          className="min-h-16 w-full text-xl"
          disabled={!result?.ok}
          onClick={() => {
            if (!result?.ok) return
            updateSettings(result.settings)
            showToast('設定已還原', () => updateSettings(settings))
            onClose()
          }}
        >
          {result?.ok ? '取代目前設定' : '請先選擇備份'}
        </Button>
      }
    >
      <div className="space-y-4">
        <label className="block">
          <span className="mb-1 block font-bold">選擇備份檔</span>
          <input
            type="file"
            accept=".json,application/json,text/plain"
            className="w-full rounded-xl border-2 border-stone-500 p-3 font-bold"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (file) setText(await file.text())
            }}
          />
        </label>
        <label className="block">
          <span className="mb-1 block font-bold">或貼上備份文字</span>
          <textarea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-xl border-2 border-stone-500 p-3"
          />
        </label>
        {result && !result.ok && (
          <p role="alert" className="font-bold text-red-700">
            {result.error}
          </p>
        )}
        {result?.ok && (
          <div className="rounded-xl bg-amber-300 p-3 text-lg font-bold">
            <p>
              將用這 {result.settings.menu.length} 個品項取代目前的 {settings.menu.length} 個：
            </p>
            <ul className="list-disc pl-6">
              {result.settings.menu.map((m) => (
                <li key={m.id}>
                  {m.name} {money(m.price)}
                </li>
              ))}
            </ul>
            <p className="mt-2">費率和雜支類別也會一起取代，訂單帳目不受影響。</p>
          </div>
        )}
      </div>
    </Dialog>
  )
}
