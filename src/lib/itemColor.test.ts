// @ts-expect-error 測試在 Node 執行，不為了這一行多裝型別套件
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ITEM_COLORS, itemColors } from './itemColor'

const menu = ['mk01aaaa', 'mk02aaaa', 'mk03aaaa', 'mk04aaaa'].map((id) => ({ id }))

describe('品項顏色', () => {
  it('依建立順序分配，與菜單排列順序無關', () => {
    const colors = itemColors(menu)
    expect([...colors.values()]).toEqual([0, 1, 2, 3])
    expect(itemColors([...menu].reverse())).toEqual(colors)
  })
  it('新增品項不影響原本的顏色', () => {
    const more = itemColors([{ id: 'mk09aaaa' }, ...menu])
    expect(menu.map((m) => more.get(m.id))).toEqual([0, 1, 2, 3])
    expect(more.get('mk09aaaa')).toBe(4)
  })
  it('超過 8 個時從頭重複', () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ id: `mk1${i}` }))
    expect([...itemColors(many).values()]).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 0, 1])
  })
})

describe('配色的對比', () => {
  const css = readFileSync('src/index.css', 'utf8').split(':root {')[1].split('}')[0]
  const token = (name: string) => css.match(new RegExp(`--${name}: (#[0-9a-f]{6});`))![1]
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrast = (a: string, b: string) => {
    const [x, y] = [lum(token(a)), lum(token(b))]
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
  }
  it.each(Array.from({ length: ITEM_COLORS }, (_, i) => `item-${i + 1}`))('%s 配黑字至少 7', (item) =>
    expect(contrast(item, 'ink')).toBeGreaterThanOrEqual(7),
  )
  it.each([
    ['primary', 'on-primary'],
    ['act-edit', 'ink'],
    ['act-add', 'ink'],
    ['act-export', 'ink'],
    ['act-export-soft', 'ink'],
    ['act-import', 'ink'],
    ['act-pause', 'ink'],
    ['act-remove', 'on-act-remove'],
    ['strong', 'on-strong'],
    ['tonal', 'ink'],
    ['focus', 'on-focus'],
    ['hero', 'on-hero'],
    ['notice', 'ink'],
    ['ok', 'ink'],
    ['over', 'ink'],
    ['paid-in', 'ink'],
    ['paid-out', 'on-paid-out'],
    ['toast', 'on-toast'],
    ['link', 'surface'],
    ['ink', 'inset'],
    ['ink', 'page'],
  ])('%s 配 %s 至少 7', (a, b) => expect(contrast(a, b)).toBeGreaterThanOrEqual(7))
  it.each([
    ['danger', 'on-danger'],
    ['off', 'on-off'],
    ['danger', 'surface'],
    ['on-off', 'surface'],
  ])('%s 配 %s 至少 4.5', (a, b) => expect(contrast(a, b)).toBeGreaterThanOrEqual(4.5))
  it('長條圖和卡片底色至少 3', () => expect(contrast('chart', 'surface')).toBeGreaterThanOrEqual(3))
})
