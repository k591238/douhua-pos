import type { ItemSales } from '../lib/settlement'
import type { HourBucket } from '../lib/stats'

/** 每小時銷量直條圖。數值直接標在長條上，戶外觸控不需要點擊才看得到 */
export function HourlyChart({ data }: { data: HourBucket[] }) {
  if (data.length === 0) return <p className="text-lg">還沒有訂單</p>
  const max = Math.max(...data.map((d) => d.qty), 1)
  const peak = data.reduce((a, b) => (b.qty > a.qty ? b : a))
  return (
    <div>
      <p className="mb-3 text-lg font-bold">
        最忙時段：{peak.hour}:00–{peak.hour + 1}:00，賣出 {peak.qty} 碗
      </p>
      <div className="overflow-x-auto">
        <ol className="flex min-w-full gap-1">
          {data.map((d) => (
            <li
              key={d.hour}
              aria-label={`${d.hour} 點，${d.qty} 碗`}
              className="flex min-w-6 flex-1 flex-col items-center"
            >
              <div className="flex h-40 w-full flex-col items-center justify-end border-b-2 border-stone-500">
                <span className="font-bold">{d.qty > 0 ? d.qty : ''}</span>
                <div
                  className="w-full max-w-10 rounded-t bg-emerald-800"
                  style={{ height: `${(d.qty / max) * 82}%` }}
                />
              </div>
              <span className="mt-1 font-bold">{d.hour}</span>
            </li>
          ))}
        </ol>
      </div>
      <p className="mt-1 text-center">時（整點起算）</p>
    </div>
  )
}

export function ItemRanking({ items }: { items: ItemSales[] }) {
  if (items.length === 0) return <p className="text-lg">還沒有訂單</p>
  const max = items[0].qty
  return (
    <ol className="space-y-3">
      {items.map((i) => (
        <li key={i.key}>
          <p className="flex justify-between gap-3 text-lg font-bold">
            <span className="min-w-0 break-words">{i.name}</span>
            <span className="shrink-0">{i.qty} 碗</span>
          </p>
          <div className="mt-1 h-4 rounded-r bg-emerald-800" style={{ width: `${(i.qty / max) * 100}%` }} />
        </li>
      ))}
    </ol>
  )
}
