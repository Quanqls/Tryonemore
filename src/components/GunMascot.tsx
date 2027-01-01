import React, { useEffect, useRef, useState } from 'react'
import { Biscuit } from '@/components/Biscuit'
import type { GunView } from '@/components/ak47/renderer'
import { sfx } from '@/services/sound'

/** Nhịp bắn của AK-47: khoảng 600 viên mỗi phút */
const FIRE_EVERY = 100
/** Giữ lâu hơn chừng này thì chuyển sang bắn liên thanh */
const HOLD = 260

interface Particle { x: number; y: number; vx: number; vy: number; life: number; kind: 'bullet' | 'shell' | 'smoke' }

/** Linh vật AK-47 ở trang giới thiệu: bấm để bắn, giữ để bắn liên thanh, kéo để xoay */
export const GunMascot: React.FC = () => {
  const glRef = useRef<HTMLCanvasElement>(null)
  const fxRef = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const shots = useRef(0)
  const press = useRef<{ x: number; y: number; moved: boolean; fired: boolean; timer: number } | null>(null)
  const turn = useRef({ yaw: 0, pitch: 0 })

  useEffect(() => {
    const canvas = glRef.current!
    const fx = fxRef.current!
    const ctx = fx.getContext('2d')!
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let view: GunView | null = null
    let frame = 0
    let dead = false
    let visible = true
    let seen = 0
    let flash = 0
    // Lò xo kéo súng về chỗ cũ sau mỗi phát
    const recoil = { kick: 0, climb: 0, vKick: 0, vClimb: 0 }
    let parts: Particle[] = []
    let last = performance.now()

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      // Tính theo số khung 60 Hz để màn hình 120 Hz không chạy nhanh gấp đôi
      const step = Math.min((now - last) / (1000 / 60), 3)
      last = now
      if (!view || !visible) return

      let muzzleShots = shots.current - seen
      seen = shots.current
      if (muzzleShots > 0) {
        recoil.vKick += calm ? 0.015 : 0.05
        recoil.vClimb += calm ? 0.008 : 0.032
        flash = 1
      }
      for (let t = 0; t < step; t += 1) {
        const s = Math.min(1, step - t)
        recoil.vKick = (recoil.vKick - recoil.kick * 0.16 * s) * Math.pow(0.72, s)
        recoil.vClimb = (recoil.vClimb - recoil.climb * 0.12 * s) * Math.pow(0.76, s)
        recoil.kick = Math.min(0.22, recoil.kick + recoil.vKick * s)
        recoil.climb = Math.min(0.24, recoil.climb + recoil.vClimb * s)
      }

      const sway = calm || press.current ? 0 : Math.sin(now / 1700) * 0.32
      const muzzle = view.draw(
        { yaw: sway + turn.current.yaw, pitch: 0.08 + turn.current.pitch, kick: recoil.kick, climb: recoil.climb },
        calm ? 0.4 : now / 1500,
      )

      const w = fx.clientWidth
      const h = fx.clientHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (fx.width !== Math.floor(w * dpr) || fx.height !== Math.floor(h * dpr)) {
        fx.width = Math.floor(w * dpr)
        fx.height = Math.floor(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      while (muzzleShots-- > 0) {
        const spread = (Math.random() - 0.5) * 0.08
        parts.push({ x: muzzle.x, y: muzzle.y, vx: (muzzle.dx - muzzle.dy * spread) * 26, vy: (muzzle.dy + muzzle.dx * spread) * 26, life: 1, kind: 'bullet' })
        // Vỏ đạn văng ra từ hộp khoá nòng, ngược phía nòng
        parts.push({ x: muzzle.x - muzzle.dx * w * 0.5, y: muzzle.y - muzzle.dy * w * 0.5, vx: 2 + Math.random() * 2, vy: -5 - Math.random() * 2, life: 1, kind: 'shell' })
        parts.push({ x: muzzle.x, y: muzzle.y, vx: muzzle.dx * 1.2, vy: -0.6, life: 1, kind: 'smoke' })
      }

      parts = parts.filter((p) => p.life > 0 && p.y < h + 20 && p.x > -60 && p.x < w + 60)
      for (const p of parts) {
        p.x += p.vx * step
        p.y += p.vy * step
        ctx.save()
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life))
        ctx.translate(p.x, p.y)
        if (p.kind === 'bullet') {
          p.life -= 0.045 * step
          ctx.rotate(Math.atan2(p.vy, p.vx))
          const g = ctx.createLinearGradient(-46, 0, 4, 0)
          g.addColorStop(0, 'rgba(255,214,120,0)')
          g.addColorStop(1, '#fff6d8')
          ctx.fillStyle = g
          ctx.fillRect(-46, -2, 50, 4)
        } else if (p.kind === 'shell') {
          p.vy += 0.42 * step
          p.life -= 0.016 * step
          ctx.rotate(p.x / 9)
          ctx.fillStyle = '#e9b53c'
          ctx.fillRect(-6, -2.5, 12, 5)
          ctx.fillStyle = '#8a6417'
          ctx.fillRect(3, -2.5, 3, 5)
        } else {
          p.life -= 0.03 * step
          ctx.globalAlpha *= 0.28
          ctx.fillStyle = '#e8e4dc'
          ctx.beginPath()
          ctx.arc(0, 0, 6 + (1 - p.life) * 22, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      if (flash > 0.05) {
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        ctx.translate(muzzle.x, muzzle.y)
        ctx.rotate(Math.atan2(muzzle.dy, muzzle.dx))
        ctx.globalAlpha = flash
        const r = w * 0.09 * (0.8 + Math.random() * 0.4)
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
        glow.addColorStop(0, '#fffbe8')
        glow.addColorStop(0.35, 'rgba(255,190,60,0.85)')
        glow.addColorStop(1, 'rgba(255,120,20,0)')
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#ffd36b'
        ctx.beginPath()
        ;[[0, -5], [r * 1.5, 0], [0, 5]].forEach(([x, y]) => ctx.lineTo(x, y))
        ctx.fill()
        ctx.restore()
        flash *= Math.pow(0.55, step)
      }
    }

    const watch = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    watch.observe(canvas)
    import('@/components/ak47/renderer')
      .then((m) => m.createGunView(canvas))
      .then((v) => {
        if (dead) return v.dispose()
        view = v
        setState('ready')
        frame = requestAnimationFrame(tick)
      })
      .catch(() => { if (!dead) setState('failed') })

    return () => {
      dead = true
      cancelAnimationFrame(frame)
      watch.disconnect()
      view?.dispose()
      clearTimeout(press.current?.timer)
    }
  }, [])

  const fire = () => {
    shots.current++
    sfx.shot()
  }
  const release = (shoot: boolean) => {
    const p = press.current
    if (!p) return
    clearTimeout(p.timer)
    press.current = null
    if (shoot && !p.moved && !p.fired) fire()
  }

  if (state === 'failed') return <Biscuit size={320} label="Cam, chiến binh nhí áo cam, đang vẫy chào" />

  return (
    <button
      type="button"
      className="gun-mascot"
      aria-label="Linh vật AK-47. Bấm để bắn."
      onPointerDown={(e) => {
        if (e.button !== 0) return
        release(false)
        e.currentTarget.setPointerCapture(e.pointerId)
        const p = { x: e.clientX, y: e.clientY, moved: false, fired: false, timer: 0 }
        const auto = () => {
          p.fired = true
          fire()
          p.timer = window.setTimeout(auto, FIRE_EVERY)
        }
        p.timer = window.setTimeout(auto, HOLD)
        press.current = p
      }}
      onPointerMove={(e) => {
        const p = press.current
        if (!p) return
        const dx = e.clientX - p.x
        const dy = e.clientY - p.y
        if (!p.moved && Math.hypot(dx, dy) < 8) return
        if (!p.moved) clearTimeout(p.timer)
        p.moved = true
        p.x = e.clientX
        p.y = e.clientY
        turn.current.yaw += dx * 0.011
        turn.current.pitch = Math.max(-1, Math.min(1, turn.current.pitch + dy * 0.008))
      }}
      onPointerUp={() => release(true)}
      onPointerCancel={() => release(false)}
      onContextMenu={(e) => e.preventDefault()}
      // Enter và phím cách tạo click không có con trỏ (detail = 0)
      onClick={(e) => { if (e.detail === 0) fire() }}
    >
      <canvas ref={glRef} />
      <canvas ref={fxRef} />
      <span className="gun-hint">{state === 'loading' ? 'Đang tải AK-47…' : 'Bấm để bắn · giữ để xả đạn'}</span>
    </button>
  )
}
