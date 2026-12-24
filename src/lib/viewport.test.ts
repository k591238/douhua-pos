import { describe, expect, it } from 'vitest'
import { fullScreenHeight } from './viewport'

const mini = { standalone: true, screenHeight: 812, innerHeight: 762, safeTop: 50 }

describe('iPhone 主畫面 App 高度', () => {
  it('iPhone 13 mini：不論回報值短少或正確，都等於螢幕高度', () => {
    expect(fullScreenHeight(mini)).toBe(812)
    expect(fullScreenHeight({ ...mini, innerHeight: 812 })).toBe(812)
  })
  it('Safari 分頁、鍵盤彈出、分割視窗、沒有瀏海列時使用預設高度', () => {
    expect(fullScreenHeight({ ...mini, standalone: false })).toBeNull()
    expect(fullScreenHeight({ ...mini, innerHeight: 457 })).toBeNull()
    expect(fullScreenHeight({ ...mini, innerHeight: 600, safeTop: 24 })).toBeNull()
    expect(fullScreenHeight({ ...mini, safeTop: 0 })).toBeNull()
  })
})
