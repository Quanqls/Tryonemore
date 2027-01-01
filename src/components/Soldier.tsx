import React, { useEffect, useRef, useState } from 'react'
import idleArt from '@/assets/soldier.webp'
import aimArt from '@/assets/soldier-aim.webp'
import { loadShot, sfx } from '@/services/sound'

/** Nhịp bắn: khoảng 600 viên mỗi phút, giống AK-47 ở trang giới thiệu */
const FIRE_EVERY = 100
/** Chạm một cái thì bắn ít nhất chừng này */
const BURST = 700
/** Đầu nòng và cửa hất vỏ đạn, tính theo tỉ lệ trên hình đang ngắm */
const MUZZLE = [0.975, 0.522]
const PORT = [0.53, 0.29]

interface Bit { x: number; y: number; vx: number; vy: number; life: number; kind: 'tracer' | 'shell' | 'smoke' }

/**
 * Người lính trên thẻ bài học: rê chuột hoặc chạm vào thì quay ra và bắn.
 * Chỉ bấm hoặc chạm mới có tiếng súng, rê chuột thì im lặng.
 */
export const Soldier: React.FC = () => {
  const [hover, setHover] = useState(false)
  const [held, setHeld] = useState(false)
  const [burst, setBurst] = useState(false)
  const aiming = hover || held || burst
  const loud = held || burst
  const aimRef = useRef<HTMLImageElement>(null)
  const fxRef = useRef<HTMLCanvasElement>(null)
  const timer = useRef(0)
  const loudRef = useRef(loud)
  useEffect(() => { loudRef.current = loud }, [loud])

  useEffect(() => {
    loadShot()
    return () => clearTimeout(timer.current)
  }, [])

  useEffect(() => {
    if (!aiming) return
    const fx = fxRef.current!
    const ctx = fx.getContext('2d')
    const aim = aimRef.current!
    if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (loudRef.current) sfx.shot()
      return
    }
    let bits: Bit[] = []
    let flash = 0
    let frame = 0
    // Chờ người lính quay xong rồi mới khai hoả
    let next = performance.now() + 160
    let last = performance.now()
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const step = Math.min((now - last) / (1000 / 60), 3)
      last = now
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = fx.clientWidth
      const h = fx.clientHeight
      if (fx.width !== Math.floor(w * dpr) || fx.height !== Math.floor(h * dpr)) {
        fx.width = Math.floor(w * dpr)
        fx.height = Math.floor(h * dpr)
      }
      // offset* không bị ảnh hưởng bởi transform nên đầu nòng không trôi khi thẻ đang nghiêng
      const left = aim.offsetLeft - aim.offsetWidth / 2 - fx.offsetLeft
      const top = aim.offsetTop - fx.offsetTop
      const at = ([x, y]: number[]) => ({ x: left + x * aim.offsetWidth, y: top + y * aim.offsetHeight })
      const m = at(MUZZLE)
      const size = aim.offsetHeight / 340

      if (now >= next) {
        next = now + FIRE_EVERY
        flash = 1
        if (loudRef.current) sfx.shot()
        // Đạn lao ra phía người xem: toả hình quạt và to dần
        const angle = 0.62 + (Math.random() - 0.5) * 0.9
        bits.push({ x: m.x, y: m.y, vx: Math.cos(angle) * 13 * size, vy: Math.sin(angle) * 13 * size, life: 1, kind: 'tracer' })
        const p = at(PORT)
        bits.push({ x: p.x, y: p.y, vx: 1.5 + Math.random() * 2.5, vy: -4 - Math.random() * 2, life: 1, kind: 'shell' })
        bits.push({ x: m.x, y: m.y, vx: 0.4, vy: -0.7, life: 1, kind: 'smoke' })
        aim.animate([{ translate: `${-3 * size}px ${-2 * size}px` }, { translate: '0 0' }], { duration: 90, easing: 'ease-out' })
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      bits = bits.filter((b) => b.life > 0 && b.y < h + 20)
      for (const b of bits) {
        b.x += b.vx * step
        b.y += b.vy * step
        ctx.save()
        ctx.translate(b.x, b.y)
        ctx.globalAlpha = Math.max(0, b.life)
        if (b.kind === 'tracer') {
          b.life -= 0.07 * step
          const grow = (1 + (1 - b.life) * 2.4) * size
          ctx.rotate(Math.atan2(b.vy, b.vx))
          const g = ctx.createLinearGradient(-30 * grow, 0, 4, 0)
          g.addColorStop(0, 'rgba(255,200,90,0)')
          g.addColorStop(1, '#fffbe6')
          ctx.fillStyle = g
          ctx.fillRect(-30 * grow, -1.6 * grow, 32 * grow, 3.2 * grow)
        } else if (b.kind === 'shell') {
          b.vy += 0.42 * step
          b.life -= 0.022 * step
          ctx.rotate(b.y / 11)
          ctx.fillStyle = '#f2c14e'
          ctx.fillRect(-5 * size, -2 * size, 10 * size, 4 * size)
        } else {
          b.life -= 0.035 * step
          ctx.globalAlpha *= 0.25
          ctx.fillStyle = '#efe9df'
          ctx.beginPath()
          ctx.arc(0, 0, (5 + (1 - b.life) * 20) * size, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
      if (flash > 0.08) {
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        ctx.translate(m.x, m.y)
        ctx.globalAlpha = flash
        const r = (26 + Math.random() * 14) * size
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
        glow.addColorStop(0, '#fffdf0')
        glow.addColorStop(0.35, 'rgba(255,196,70,0.9)')
        glow.addColorStop(1, 'rgba(255,110,20,0)')
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, Math.PI * 2)
        ctx.fill()
        // Tia lửa hình sao
        ctx.rotate(Math.random() * Math.PI)
        ctx.fillStyle = '#ffe08a'
        ctx.beginPath()
        for (let i = 0; i < 12; i++) {
          const d = i % 2 ? r * 0.25 : r * (1 + Math.random() * 0.5)
          ctx.lineTo(Math.cos((i * Math.PI) / 6) * d, Math.sin((i * Math.PI) / 6) * d)
        }
        ctx.fill()
        ctx.restore()
        flash *= Math.pow(0.6, step)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      ctx.clearRect(0, 0, fx.width, fx.height)
    }
  }, [aiming])

  const shoot = () => {
    setBurst(true)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setBurst(false), BURST)
  }

  return (
    <button
      type="button"
      className={`soldier ${aiming ? 'aiming' : ''}`}
      aria-label="Người lính. Bấm để bắn."
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={() => { setHover(false); setHeld(false) }}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        setHeld(true)
        shoot()
      }}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onContextMenu={(e) => e.preventDefault()}
      // Enter và phím cách tạo click không có con trỏ (detail = 0)
      onClick={(e) => e.detail === 0 && shoot()}
    >
      <img className="idle" src={idleArt} alt="" draggable={false} />
      <img className="aim" ref={aimRef} src={aimArt} alt="" draggable={false} />
      <canvas ref={fxRef} />
    </button>
  )
}
