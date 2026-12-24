import { useState } from 'react'
import { deleteShift, reopenShift, restoreShift, useStore } from '../store'
import { showToast } from '../toast'
import type { FeeRates, Shift } from '../types'
import { ExportButtons } from './ExportButtons'
import { Button, Card, Dialog } from './ui'

/** 已封存場次：補做漏掉的盤點，或刪除以釋出空間 */
export function ShiftManage({ shift, rates }: { shift: Shift; rates: FeeRates }) {
  const { shift: current } = useStore()
  const [deleting, setDeleting] = useState(false)
  return (
    <Card title="管理這個場次">
      <Button
        variant="edit"
        className="w-full"
        disabled={current !== null}
        onClick={() => {
          reopenShift(shift.id, true)
          showToast(`「${shift.name}」已重新開啟`)
        }}
      >
        重新開啟（補盤點或更正）
      </Button>
      {current && <p>要先結束進行中的「{current.name}」，才能重新開啟這個場次。</p>}
      <Button variant="remove" className="w-full" onClick={() => setDeleting(true)}>
        刪除這個場次
      </Button>
      {deleting && (
        <Dialog
          title="刪除這個場次？"
          onClose={() => setDeleting(false)}
          footer={
            <Button
              variant="danger"
              className="min-h-16 w-full text-xl"
              onClick={() => {
                deleteShift(shift.id)
                showToast(`「${shift.name}」已刪除`, () => restoreShift(shift))
                setDeleting(false)
              }}
            >
              確認刪除
            </Button>
          }
        >
          <div className="space-y-4">
            <p className="rounded-xl bg-notice p-3 text-lg font-bold">
              「{shift.name}」的 {shift.orders.length} 筆訂單會從這台裝置移除，超過 7 秒就無法復原。
            </p>
            <p className="text-lg font-bold">請先確認帳已經匯出：</p>
            <ExportButtons shift={shift} rates={rates} />
          </div>
        </Dialog>
      )}
    </Card>
  )
}
