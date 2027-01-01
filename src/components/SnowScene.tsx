// Nền sau khẩu AK-47: núi trong sương và tuyết rơi, vẽ bằng canvas, lệch nhẹ theo con trỏ.
import React, { useEffect, useRef } from 'react'

/** Số giả ngẫu nhiên cố định để cảnh lần nào cũng giống nhau */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

/** Dãy núi: đường gấp khúc chia đôi dần cho gồ ghề */
const ridge = (seed: number, base: number, rough: number) => {
  const rand = seeded(seed)
  let pts = [base + rand() * rough, base - rough, base + rand() * rough * 0.4, base - rough * 0.6, base + rand() * rough]
  for (let k = 0, amp = rough * 0.5; k < 4; k++, amp *= 0.52) {
    pts = pts.flatMap((y, i) => (i === pts.length - 1 ? [y] : [y, (y + pts[i + 1]) / 2 + (rand() - 0.5) * amp]))
  }
  return pts
}

export const SnowScene: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    const host = canvas.parentElement
    if (!ctx || !host) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ranges = [
      { pts: ridge(5, 0.5, 0.2), top: '#c9d5e9', bottom: '#edf2fa', shift: 6 },
      { pts: ridge(23, 0.62, 0.17), top: '#b3c2da', bottom: '#e9eff8', shift: 13 },
      { pts: ridge(41, 0.76, 0.1), top: '#e6edf7', bottom: '#ffffff', shift: 22 },
    ]
    const rand = seeded(7)
    const flakes = Array.from({ length: 90 }, () => ({ x: rand(), y: rand(), z: 0.3 + rand() * 0.7, s: rand() * 6 }))
    const pointer = { x: 0, y: 0, on: false }
    const eye = { x: 0, y: 0 }
    let frame = 0
    let last = performance.now()
    let visible = true

    const draw = (now: number) => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25)
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr)
        canvas.height = Math.floor(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const step = Math.min((now - last) / (1000 / 60), 3)
      last = now
      const t = calm ? 0 : now / 1000
      eye.x += ((pointer.on ? pointer.x / w - 0.5 : 0) - eye.x) * 0.05 * step
      eye.y += ((pointer.on ? pointer.y / h - 0.5 : 0) - eye.y) * 0.05 * step

      // Trời
      const sky = ctx.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#c3d4f0')
      sky.addColorStop(0.55, '#dfe8f7')
      sky.addColorStop(1, '#ffffff')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, w, h)

      // Núi, xen giữa là các lớp sương trôi
      ranges.forEach((r, k) => {
        const dx = -eye.x * r.shift
        const g = ctx.createLinearGradient(0, h * 0.3, 0, h)
        g.addColorStop(0, r.top)
        g.addColorStop(1, r.bottom)
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(-30, h)
        r.pts.forEach((y, i) => ctx.lineTo(-30 + dx + (i / (r.pts.length - 1)) * (w + 60), y * h))
        ctx.lineTo(w + 30, h)
        ctx.fill()
        const fx = w * (0.5 + Math.sin(t * 0.12 + k * 2.1) * 0.35)
        const fy = h * (0.6 + k * 0.09)
        const fog = ctx.createRadialGradient(fx, fy, 0, fx, fy, w * 0.6)
        fog.addColorStop(0, 'rgba(255,255,255,0.5)')
        fog.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = fog
        ctx.fillRect(0, 0, w, h)
      })

      // Tuyết rơi
      ctx.fillStyle = '#fff'
      for (const f of flakes) {
        const y = ((f.y + t * 0.035 * f.z) % 1) * h
        const x = (((f.x + Math.sin(t * 0.7 + f.s) * 0.012 - eye.x * 0.04 * f.z) % 1) + 1) % 1 * w
        ctx.globalAlpha = 0.35 + f.z * 0.55
        ctx.beginPath()
        ctx.arc(x, y, f.z * 2, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      if (visible) draw(now)
    }
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      pointer.x = e.clientX - r.left
      pointer.y = e.clientY - r.top
      pointer.on = true
    }
    const leave = () => { pointer.on = false }
    const up = (e: PointerEvent) => { if (e.pointerType !== 'mouse') leave() }
    host.addEventListener('pointermove', move)
    host.addEventListener('pointerleave', leave)
    host.addEventListener('pointerup', up)
    host.addEventListener('pointercancel', leave)
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    seen.observe(canvas)
    const resize = new ResizeObserver(() => draw(performance.now()))
    resize.observe(canvas)
    if (!calm) frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
      resize.disconnect()
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', leave)
      host.removeEventListener('pointerup', up)
      host.removeEventListener('pointercancel', leave)
    }
  }, [])

  return <canvas ref={ref} className="snow" aria-hidden="true" />
}
