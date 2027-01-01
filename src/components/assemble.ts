// Hiệu ứng "hiện lên xung quanh" trên máy tính: vật chính của trang có mặt trước, rồi tiêu đề,
// các ô và thẻ hiện dần quanh đó (mờ sang rõ, nổi lên nhẹ), sau cùng số liệu bên trong mới chạy.
import { useLayoutEffect } from 'react'

const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'
const ENTER: Keyframe[] = [
  { opacity: 0, translate: '0 16px', scale: '0.955', filter: 'blur(12px)' },
  { opacity: 1, translate: '0 0', scale: '1', filter: 'blur(0px)' },
]
const FADE: Keyframe[] = [{ opacity: 0.4, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)' }]
const GROW: Keyframe[] = [{ width: '0%' }, {}]
const CELL: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }]

/** [phần tử, kiểu, bắt đầu sau (ms), cách nhau (ms), dài (ms)] */
type Step = [string, Keyframe[], number, number, number]
const FRAME: Step[] = [['.side .logo, .nav-main > *, .nav-more > *, .topbar > *', ENTER, 60, 60, 650]]
const PAGE: Step[] = [
  ['.sky-sun', FADE, 0, 0, 1000],
  ['.sky-head', ENTER, 80, 0, 750],
  ['.sky-text > *', ENTER, 260, 100, 750],
  ['.stage-left > *', ENTER, 180, 140, 750],
  ['.stage-right > *', ENTER, 400, 160, 750],
  ['.sky-aside > *', ENTER, 340, 0, 750],
  ['.stage-bottom > *', ENTER, 680, 130, 750],
  ['.sky-foot', ENTER, 550, 0, 750],
  // Thân trang: lưới thẻ thì từng thẻ hiện, còn lại hiện cả khối
  ['.page > :not(.sky, .stage, .grid-3, .split, .stack, dialog, .focus), :is(.page > .grid-3, .page > .split, .page > .stack) > *', ENTER, 520, 90, 750],
  ['.page .bar > div', GROW, 950, 60, 900],
  ['.stat-heat i, .stat-dots i, .heat span', CELL, 1000, 7, 350],
  ['.stat-tile', ENTER, 480, 90, 650],
  ['.tasks li, .path li, .mini-badges li', ENTER, 900, 70, 500],
]

/** Thanh trên cùng chỉ ráp một lần mỗi lần mở app */
let framed = false

export const useAssemble = (key: string, on: boolean) => {
  useLayoutEffect(() => {
    if (!on || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const started = performance.now()
    const all: Animation[] = []
    const waiting = new Map<Element, Animation[]>()
    // Thẻ nằm dưới màn hình thì chờ cuộn tới mới hiện
    const seen = new IntersectionObserver((entries) => {
      let n = 0
      for (const e of entries) {
        if (!e.isIntersecting) continue
        const late = performance.now() - started > 400
        for (const a of waiting.get(e.target) ?? []) {
          // Đã cuộn thì không bắt chờ đủ nhịp mở đầu nữa
          if (late) a.effect!.updateTiming({ delay: Math.max(0, Number(a.effect!.getTiming().delay) - 900) + n * 80 })
          a.play()
        }
        n++
        waiting.delete(e.target)
        seen.unobserve(e.target)
      }
    })

    for (const [selector, frames, delay, gap, duration] of framed ? PAGE : [...FRAME, ...PAGE]) {
      document.querySelectorAll<HTMLElement>(selector).forEach((el, i) => {
        const a = el.animate(frames, { delay: delay + Math.min(i * gap, 900), duration, easing: OUT, fill: 'backwards' })
        all.push(a)
        if (el.getBoundingClientRect().top < window.innerHeight) return
        a.pause()
        waiting.set(el, [...(waiting.get(el) ?? []), a])
        seen.observe(el)
      })
    }
    framed = true
    return () => {
      seen.disconnect()
      all.forEach((a) => a.cancel())
    }
  }, [key, on])
}
