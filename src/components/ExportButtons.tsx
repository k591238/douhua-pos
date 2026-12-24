import { useState } from 'react'
import { saveFile } from '../lib/files'
import { dailyReport, exportFilename, ordersCsv, summaryCsv } from '../lib/report'
import { showToast } from '../toast'
import type { FeeRates, Shift } from '../types'
import { TextDialog } from './TextDialog'
import { Button } from './ui'

export function ExportButtons({ shift, rates }: { shift: Shift; rates: FeeRates }) {
  const [report, setReport] = useState(false)
  const save = async (kind: string, content: string) => {
    if (await saveFile(exportFilename(shift, kind), content, 'text/csv')) showToast(`${kind} CSV 已匯出`)
  }
  return (
    <div className="grid grid-cols-2 gap-2">
      <Button variant="export" className="col-span-2" onClick={() => setReport(true)}>
        文字日報（貼到 LINE）
      </Button>
      <Button variant="exportSoft" className="px-1!" onClick={() => save('訂單明細', ordersCsv(shift))}>
        訂單明細 CSV
      </Button>
      <Button variant="exportSoft" className="px-1!" onClick={() => save('場次總結', summaryCsv(shift, rates))}>
        場次總結 CSV
      </Button>
      {report && (
        <TextDialog title="文字日報" text={dailyReport(shift, rates)} onClose={() => setReport(false)} />
      )}
    </div>
  )
}
