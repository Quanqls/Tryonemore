import { useEffect } from 'react'

/** Thẻ được nghiêng 3D theo con trỏ */
const TILT = '.hero, .levels button, .lesson-list a, .dich-day-card, .dict-list a, .scenes a, .ways button, .vocab > li, .badges li, .word-grid button'
/** Thẻ chỉ có vệt sáng đi theo con trỏ (nhiều nút bên trong nên không nghiêng) */
const GLOW = '.card, ' + TILT

/** Một bộ nghe chung cho cả app: ghi vị trí con trỏ vào biến CSS của thẻ đang rê chuột */
export function useTilt() {
  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let on: HTMLElement | null = null
    const leave = () => {
      on?.style.removeProperty('--rx')
      on?.style.removeProperty('--ry')
      on?.removeAttribute('data-tilt')
      on?.removeAttribute('data-glow')
      on = null
    }
    const move = (e: PointerEvent) => {
      // Cảm ứng: thẻ nghiêng về phía ngón tay đang chạm, nhấc tay thì trả lại
      if (calm.matches) return leave()
      const el = (e.target as Element).closest<HTMLElement>(GLOW)
      if (el !== on) leave()
      if (!el) return
      on = el
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = (e.clientY - r.top) / r.height
      el.style.setProperty('--mx', `${x * 100}%`)
      el.style.setProperty('--my', `${y * 100}%`)
      el.setAttribute('data-glow', '')
      if (!el.matches(TILT)) return
      // Thẻ càng rộng nghiêng càng ít để chữ không méo
      const max = r.width > 600 ? 3 : 8
      el.style.setProperty('--rx', `${(0.5 - y) * max}deg`)
      el.style.setProperty('--ry', `${(x - 0.5) * max}deg`)
      el.setAttribute('data-tilt', '')
    }
    const lift = (e: PointerEvent) => { if (e.pointerType !== 'mouse') leave() }
    window.addEventListener('pointerdown', move, { passive: true })
    window.addEventListener('pointerup', lift, { passive: true })
    window.addEventListener('pointercancel', lift, { passive: true })
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      leave()
      window.removeEventListener('pointerdown', move)
      window.removeEventListener('pointerup', lift)
      window.removeEventListener('pointercancel', lift)
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [])
}
