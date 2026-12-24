import { describe, expect, it } from 'vitest'
import { viewportGap } from './viewport'

const base = { standalone: true, screenHeight: 852, innerHeight: 793, safeTop: 59 }

describe('iPhone 底部空白補正', () => {
  it('短少的高度等於瀏海列時補上', () => {
    expect(viewportGap(base)).toBe(59)
    expect(viewportGap({ ...base, screenHeight: 667, innerHeight: 647, safeTop: 20 })).toBe(20)
  })
  it('高度正確時不補，日後 iOS 修好也不會多出一截', () => {
    expect(viewportGap({ ...base, innerHeight: 852 })).toBe(0)
  })
  it('Safari 分頁、鍵盤彈出、分割視窗、沒有瀏海列時不補', () => {
    expect(viewportGap({ ...base, standalone: false })).toBe(0)
    expect(viewportGap({ ...base, innerHeight: 457 })).toBe(0)
    expect(viewportGap({ ...base, innerHeight: 600, safeTop: 24 })).toBe(0)
    expect(viewportGap({ ...base, safeTop: 0 })).toBe(0)
  })
})
