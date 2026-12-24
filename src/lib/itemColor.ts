import type { MenuItem } from '../types'

/** 品項色的數量，對應 index.css 的 --item-1 ～ --item-8 */
export const ITEM_COLORS = 8

/**
 * 每個品項固定一個顏色（0 ～ 7），超過 8 個時從頭重複。
 * 品項編號以建立時間開頭，依編號排序等於依建立順序，因此不必另外儲存，
 * 重新排序、下架或改名都不會變色，新增品項也不影響原本的顏色
 */
export function itemColors(menu: Pick<MenuItem, 'id'>[]): Map<string, number> {
  const ids = menu.map((m) => m.id).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  return new Map(ids.map((id, i) => [id, i % ITEM_COLORS]))
}
