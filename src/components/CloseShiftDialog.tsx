import { useState } from 'react'
import { money } from '../lib/format'
import { pendingOrders } from '../lib/orders'
import type { Settlement } from '../lib/settlement'
import { archiveShift, reopenShift } from '../store'
import { showToast } from '../toast'
import type { FeeRates, Shift } from '../types'
import { ExportButtons } from './ExportButtons'
import { Button, Dialog } from './ui'

/** 結束場次前列出尚未處理的事項，並提供匯出 */
export function CloseShiftDialog({
  shift,
  rates,
  result,
  onClose,
  onDone,
}: {
  shift: Shift
  rates: FeeRates
  result: Settlement
  onClose: () => void
  onDone: () => void
}) {
  const [failed, setFailed] = useState(false)
  const pending = pendingOrders(shift).length
  const warnings = [
    result.unpaid.count > 0 &&
      `還有 ${result.unpaid.count} 筆未收款，共 ${money(result.unpaid.total)}。建議先收款再結束。`,
    pending > 0 && `還有 ${pending} 筆待取餐。`,
    !result.cash.openingCounted && '開攤本金還沒清點。',
    result.cash.closing === null && '收攤現金還沒盤點。',
  ].filter((w) => w !== false)

  return (
    <Dialog
      title="結束這個場次？"
      onClose={onClose}
      footer={
        <Button
          variant="danger"
          className="min-h-16 w-full text-xl"
          onClick={() => {
            const closed = archiveShift()
            if (!closed) return setFailed(true)
            showToast(`「${closed.name}」已封存`, () => reopenShift(closed.id))
            onDone()
          }}
        >
          確認結束並封存
        </Button>
      }
    >
      <div className="space-y-4">
        {failed && (
          <p role="alert" className="rounded-xl bg-red-700 p-3 text-lg font-bold text-white">
            封存失敗，場次資料沒有變動。可能是儲存空間已滿，請先匯出 CSV 保存。
          </p>
        )}
        {warnings.length > 0 && (
          <div className="rounded-xl bg-amber-300 p-3 text-lg font-bold">
            <p className="font-black">還有事情沒完成：</p>
            <ul className="list-disc pl-6">
              {warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <p className="mb-2 text-lg font-bold">建議先把今天的帳傳出去，手機遺失時才不會一起不見：</p>
          <ExportButtons shift={shift} rates={rates} />
        </div>
        <p>封存後會移到「紀錄」頁，可以查看和重新匯出；需要更正時，可以從那裡重新開啟。購物車會一併清空。</p>
      </div>
    </Dialog>
  )
}
