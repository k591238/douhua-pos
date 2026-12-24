import { isIos } from './lib/files'
import { fullScreenHeight } from './lib/viewport'

/** 量測並持續更新 --app-height，讓版面在 iPhone 主畫面 App 剛好等於螢幕高度 */
export function watchViewport() {
  if (!isIos()) return
  const probe = document.createElement('div')
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;height:env(safe-area-inset-top)'
  document.body.append(probe)

  const update = () => {
    // 打字時鍵盤可能改變高度，等收起後再量
    if (document.activeElement?.matches('input, textarea, select')) return
    const portrait = window.innerHeight >= window.innerWidth
    const sides = [screen.width, screen.height]
    const height = fullScreenHeight({
      standalone: window.matchMedia('(display-mode: standalone)').matches,
      screenHeight: portrait ? Math.max(...sides) : Math.min(...sides),
      innerHeight: window.innerHeight,
      safeTop: probe.offsetHeight,
    })
    const { style } = document.documentElement
    if (height === null) style.removeProperty('--app-height')
    else style.setProperty('--app-height', `${height}px`)
  }

  update()
  window.addEventListener('resize', update)
  window.addEventListener('pageshow', update)
  document.addEventListener('visibilitychange', update)
  // 鍵盤收起後，iOS 有時會讓整頁停在偏移的位置
  document.addEventListener('focusout', () =>
    window.setTimeout(() => {
      if (document.activeElement?.matches('input, textarea, select')) return
      window.scrollTo(0, 0)
      update()
    }, 100),
  )
}
