import React, { useEffect, useRef } from 'react'

/** Số vạch xanh trôi trên nền */
const DASHES = 130

/**
 * Phông nền chung: những vạch xanh nhỏ trôi chậm, xoay quanh con trỏ và lệch nhẹ theo nó.
 * Màu lấy từ biến CSS nên tự đổi theo nền sáng/tối.
 */
export const Backdrop: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const aim = { x: 0, y: 0 }
    const eye = { x: 0, y: 0 }
    const dots = Array.from({ length: DASHES }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, s: Math.random() * 6 }))
    const pointer = { x: -1, y: -1 }
    let sparks = ['']
    let frame = 0
    let last = 0

    const paint = () => {
      sparks = getComputedStyle(document.documentElement).getPropertyValue('--ember').split(',')
    }
    const draw = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const w = window.innerWidth
      const h = window.innerHeight
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr)
        canvas.height = Math.floor(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      eye.x += (aim.x - eye.x) * 0.06
      eye.y += (aim.y - eye.y) * 0.06

      ctx.lineCap = 'round'
      for (const d of dots) {
        // Màu đầu dùng nhiều nhất, các màu sau điểm xuyết
        ctx.strokeStyle = sparks[Math.max(0, Math.floor((d.s / 6) * sparks.length * 1.7 - sparks.length * 0.7))].trim()
        const drift = calm.matches ? 0 : now / 30000
        const x = d.x * w + Math.sin(now / 1900 + d.s) * (calm.matches ? 0 : 12) - eye.x * 50 * d.z
        const y = ((((d.y - drift * d.z) % 1) + 1) % 1) * h - eye.y * 24 * d.z
        // Vạch xoay thành vòng quanh con trỏ; càng gần càng đậm
        const px = pointer.x < 0 ? w / 2 : pointer.x
        const py = pointer.y < 0 ? h / 2 : pointer.y
        const angle = Math.atan2(y - py, x - px) + Math.PI / 2
        const near = Math.max(0, 1 - Math.hypot(x - px, y - py) / 420)
        const len = 2 + d.z * 4 + near * 5
        const dx = (Math.cos(angle) * len) / 2
        const dy = (Math.sin(angle) * len) / 2
        ctx.globalAlpha = 0.14 + d.z * 0.22 + near * 0.35
        ctx.lineWidth = 1 + d.z * 1.4
        ctx.beginPath()
        ctx.moveTo(x - dx, y - dy)
        ctx.lineTo(x + dx, y + dy)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
    // 30 khung/giây là đủ cho nền, đỡ tốn pin
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (now - last < 33) return
      last = now
      draw(now)
    }
    const start = () => {
      cancelAnimationFrame(frame)
      paint()
      if (calm.matches) draw(0)
      else frame = requestAnimationFrame(tick)
    }
    const move = (e: PointerEvent) => {
      if (calm.matches || e.pointerType !== 'mouse') return
      pointer.x = e.clientX
      pointer.y = e.clientY
      aim.x = e.clientX / window.innerWidth - 0.5
      aim.y = e.clientY / window.innerHeight - 0.5
    }
    // Điện thoại không có chuột: nghiêng máy hoặc cuộn trang thì nền lệch theo.
    // Máy nào chặn cảm biến (iPhone chưa cấp quyền) thì chỉ còn hiệu ứng cuộn.
    const clamp = (n: number) => Math.max(-0.5, Math.min(0.5, n))
    const shift = (x: number, y: number) => {
      aim.x = x
      aim.y = y
      // Nhân vật trên thẻ bài học nhích cùng nhịp với nền
      document.documentElement.style.setProperty('--gx', x.toFixed(3))
    }
    const tilt = (e: DeviceOrientationEvent) => {
      if (calm.matches || e.gamma === null || e.beta === null) return
      shift(clamp(e.gamma / 50), clamp((e.beta - 45) / 60))
    }
    const scroll = () => {
      if (!calm.matches && window.matchMedia('(hover: none)').matches) aim.y = clamp(window.scrollY / 900 - 0.3)
    }
    const theme = new MutationObserver(start)
    theme.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('resize', start)
    window.addEventListener('deviceorientation', tilt)
    window.addEventListener('scroll', scroll, { passive: true })
    calm.addEventListener('change', start)
    start()
    return () => {
      cancelAnimationFrame(frame)
      theme.disconnect()
      window.removeEventListener('pointermove', move)
      window.removeEventListener('resize', start)
      window.removeEventListener('deviceorientation', tilt)
      window.removeEventListener('scroll', scroll)
      calm.removeEventListener('change', start)
    }
  }, [])
  return <canvas ref={ref} className="backdrop" aria-hidden="true" />
}
