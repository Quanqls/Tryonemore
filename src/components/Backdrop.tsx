import React, { useEffect, useRef } from 'react'

/** Số tàn lửa bay trên nền */
const EMBERS = 46

/**
 * Phông nền chung: sàn lưới 3D trôi về phía người xem và tàn lửa bay lên, lệch nhẹ theo con trỏ.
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
    const embers = Array.from({ length: EMBERS }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, s: Math.random() * 6 }))
    let line = ''
    let spark = ''
    let frame = 0
    let last = 0

    const paint = () => {
      const css = getComputedStyle(document.documentElement)
      line = css.getPropertyValue('--grid').trim()
      spark = css.getPropertyValue('--ember').trim()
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

      const horizon = h * 0.56 + eye.y * 18
      const cx = w / 2 - eye.x * 60
      ctx.strokeStyle = line
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let i = -14; i <= 14; i++) {
        ctx.moveTo(cx + i * 14, horizon)
        ctx.lineTo(cx + i * w * 0.16, h)
      }
      const roll = calm.matches ? 0 : (now / 2600) % 1
      for (let i = 0; i < 14; i++) {
        const t = (i + roll) / 14
        const y = horizon + (h - horizon) * t * t
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
      }
      ctx.stroke()

      ctx.fillStyle = spark
      for (const e of embers) {
        const rise = calm.matches ? 0 : now / 26000
        const y = ((((e.y - rise * e.z) % 1) + 1) % 1) * h
        const x = e.x * w + Math.sin(now / 1400 + e.s) * (calm.matches ? 0 : 10) - eye.x * 46 * e.z
        ctx.globalAlpha = 0.25 + e.z * 0.6
        ctx.beginPath()
        ctx.arc(x, y - eye.y * 20 * e.z, e.z * 2.2, 0, Math.PI * 2)
        ctx.fill()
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
