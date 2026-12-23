import { useRef, useState } from 'react'
import { copyFrom } from '../lib/files'
import { Button, Dialog } from './ui'

/** 顯示一段文字供預覽與一鍵複製 */
export function TextDialog({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  const box = useRef<HTMLTextAreaElement>(null)
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          className="min-h-16 w-full text-xl"
          onClick={async () => box.current && setStatus((await copyFrom(box.current)) ? 'copied' : 'failed')}
        >
          {status === 'copied' ? '✓ 已複製，可到 LINE 貼上' : '複製全部文字'}
        </Button>
      }
    >
      {status === 'failed' && (
        <p role="alert" className="mb-2 font-bold text-red-700">
          無法自動複製，請長按下方文字，選「全選」再「拷貝」。
        </p>
      )}
      <textarea
        ref={box}
        readOnly
        aria-label={title}
        value={text}
        rows={Math.min(22, text.split('\n').length + 1)}
        className="w-full resize-none rounded-xl border-2 border-stone-500 bg-stone-50 p-3 font-medium"
      />
    </Dialog>
  )
}
