import { describe, expect, it } from 'vitest'
import { addCash, pressKey, type PadKey } from './cash'

const type = (keys: PadKey[], start: number | null = null) => keys.reduce((a, k) => pressKey(a, k), start)

describe('累加鈔票鍵', () => {
  it('每按一下往上累加', () => {
    expect([100, 100, 50].reduce<number | null>((a, s) => addCash(a, s), null)).toBe(250)
    expect(addCash(180, 500)).toBe(680)
  })
  it('可湊出 155、220 這類有零頭的金額', () => {
    const sum = (steps: number[]) => steps.reduce<number | null>((a, s) => addCash(a, s), null)
    expect(sum([100, 50, 5])).toBe(155)
    expect(sum([100, 100, 10, 10])).toBe(220)
  })
  it('超過 5 位數時忽略', () => {
    expect(addCash(99_000, 1000)).toBe(99_000)
    expect(addCash(98_999, 1000)).toBe(99_999)
  })
})

it('折讓：累加與輸入都不可超過訂單金額', () => {
  const add10 = (a: number | null) => addCash(a, 10, 25)
  expect(add10(add10(null))).toBe(20)
  expect(add10(20)).toBe(20)
  expect(pressKey(2, '5', 25)).toBe(25)
  expect(pressKey(2, '6', 25)).toBe(2)
})

describe('數字盤', () => {
  it('依序輸入數字與 00', () => {
    expect(type(['3', '00'])).toBe(300)
    expect(type(['1', '0', '5', '0'])).toBe(1050)
  })
  it('開頭的 0 視為未輸入', () => {
    expect(type(['0', '00'])).toBeNull()
    expect(type(['0', '7'])).toBe(7)
  })
  it('倒退到空時回到未輸入', () => {
    expect(type(['back'], 125)).toBe(12)
    expect(type(['back'], 5)).toBeNull()
    expect(type(['back'])).toBeNull()
  })
  it('最多 5 位數', () => {
    expect(type(['1', '2', '3', '4', '5', '6'])).toBe(12_345)
    expect(type(['00'], 1000)).toBe(1000)
  })
})
