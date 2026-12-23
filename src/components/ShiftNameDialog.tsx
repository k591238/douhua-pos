import { useState } from 'react'
import { renameShift } from '../store'
import { showToast } from '../toast'
import { Button, Dialog, Field, TextInput } from './ui'

export function ShiftNameDialog({ name, onClose }: { name: string; onClose: () => void }) {
  const [value, setValue] = useState(name)
  return (
    <Dialog
      title="修改場次名稱"
      onClose={onClose}
      footer={
        <Button
          variant="primary"
          className="w-full"
          disabled={!value.trim()}
          onClick={() => {
            renameShift(value.trim())
            showToast('場次名稱已更新')
            onClose()
          }}
        >
          儲存
        </Button>
      }
    >
      <Field label="場次名稱">
        <TextInput value={value} onChange={setValue} maxLength={30} />
      </Field>
    </Dialog>
  )
}
