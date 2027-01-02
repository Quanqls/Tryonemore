// Thẻ hạ gục 3D kiểu CS2 cho chuỗi ngày học, chuyển từ bản dựng cs2_kill_card_3d.html
import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { sfx } from '@/services/sound'

const GOLD = '#facc15'
const BLUE = '#7dd3fc'
const STEP = 520

const Skull = ({ color }: { color: string }) => (
  <svg viewBox="0 0 24 24" fill={color} aria-hidden>
    <path d="M12 2a8 8 0 0 0-8 8c0 2.7 1.3 5 3.4 6.5V19a1 1 0 0 0 1 1h1v1a1 1 0 0 0 1 1h3.2a1 1 0 0 0 1-1v-1h1a1 1 0 0 0 1-1v-2.5A8 8 0 0 0 20 10a8 8 0 0 0-8-8zm-3 9.8a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6zm6 0a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6zm-2.3 3.4h-1.4L12 13l.7 2.2z" />
  </svg>
)

const Wings = () => (
  <svg viewBox="0 0 64 64" fill="url(#kc-wing)" aria-hidden>
    <defs>
      <linearGradient id="kc-wing" x1="32" y1="8" x2="32" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#fff" />
        <stop offset="48%" stopColor="#cfeaff" />
        <stop offset="100%" stopColor={BLUE} />
      </linearGradient>
    </defs>
    <path d="M29 44C19 42 12 34 11 23c0-6 3-10 7-12-1 5 1 10 6 14-3-4-4-9-3-13 3 5 6 12 8 19z" />
    <path d="M28 45c-10 0-18-6-20-14 3 4 8 7 14 8-6-2-10-6-12-11 5 4 11 8 18 10z" opacity=".88" />
    <path d="M35 44c10-2 17-10 18-21 0-6-3-10-7-12 1 5-1 10-6 14 3-4 4-9 3-13-3 5-6 12-8 19z" />
    <path d="M36 45c10 0 18-6 20-14-3 4-8 7-14 8 6-2 10-6 12-11-5 4-11 8-18 10z" opacity=".88" />
    <path d="M24 51V39l5-6 3-12v15l-3 4v11zM40 51V39l-5-6-3-12v15l3 4v11z" />
    <path d="M32 14l2.6 5.5-2.6 5-2.6-5z" fill="#fff" />
  </svg>
)

const range = (from: number, to: number, step: number) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step)

export interface KillCardHandle { play: () => void }

/**
 * Đếm lên tới số ngày của chuỗi (tối đa 5 nhịp như một cú Ace), mỗi nhịp thẻ xoay một vòng.
 * Từ 5 ngày là ACE. Di chuột hoặc kéo để nghiêng thẻ.
 * mini: bản nhỏ nằm cố định ở thanh bên, tự đếm trong im lặng và đung đưa nhẹ, gọi play() mới có tiếng.
 */
export const KillCard: React.FC<{ streak: number; mini?: boolean; ref?: React.Ref<KillCardHandle> }> = ({ streak, mini = false, ref }) => {
  const beats = Math.min(streak, 5)
  const [beat, setBeat] = useState(0)
  const stageRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const burst = useRef(0)
  const tilt = useRef({ x: 8, y: -14, dragX: 0, dragY: 0, spin: 0 })
  const drag = useRef<{ x: number; y: number } | null>(null)

  const [round, setRound] = useState(0)
  const timers = useRef<number[]>([])

  const play = useCallback((loud: boolean, wait = 0) => {
    timers.current.forEach(clearTimeout)
    // Chưa có chuỗi thì vẫn xoay một vòng cho có phản hồi
    timers.current = range(1, Math.max(beats, 1), 1).map((n) =>
      window.setTimeout(() => {
        setBeat(Math.min(n, beats))
        setRound((r) => r + 1)
        tilt.current.spin += 360
        burst.current = n
        if (loud) sfx.kill(n)
      }, wait + (n - 1) * STEP),
    )
  }, [beats])

  useEffect(() => {
    if (beats) play(!mini, 250)
    return () => timers.current.forEach(clearTimeout)
  }, [beats, mini, play])
  useImperativeHandle(ref, () => ({ play: () => play(true) }), [play])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    let parts: { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; decay: number; size: number; color: string }[] = []
    const sway = mini ? 15 : 26
    let rx = 8, ry = -14, phase = 0, frame = 0, last = performance.now()

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const step = Math.min((now - last) / (1000 / 60), 3)
      last = now
      const t = tilt.current
      if (!drag.current) phase += 0.012 * step
      const ease = 1 - Math.pow(0.9, step)
      rx += (t.x + t.dragX + Math.cos(phase * 0.8) * 6 - rx) * ease
      ry += (t.y + t.dragY + Math.sin(phase) * sway + t.spin - ry) * ease
      const world = worldRef.current
      if (world) world.style.transform = `translateY(${Math.sin(phase * 2) * 5}px) rotateX(${rx}deg) rotateY(${ry}deg)`

      const w = canvas.clientWidth
      const h = canvas.clientHeight
      const dpr = window.devicePixelRatio || 1
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr)
        canvas.height = Math.floor(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      if (burst.current) {
        const ace = burst.current >= 5
        for (let i = 0; i < (ace ? 56 : 28); i++) {
          const theta = Math.random() * Math.PI * 2
          const phi = (Math.random() - 0.5) * Math.PI * 0.9
          const speed = 2.4 + Math.random() * 5.2
          parts.push({
            x: (Math.random() - 0.5) * 40, y: -15 + (Math.random() - 0.5) * 40, z: 20 + (Math.random() - 0.5) * 40,
            vx: Math.cos(theta) * Math.cos(phi) * speed, vy: Math.sin(phi) * speed - 1.4, vz: Math.sin(theta) * Math.cos(phi) * speed,
            life: 1, decay: 0.016 + Math.random() * 0.016, size: 1.8 + Math.random() * 3, color: i % 3 === 0 ? '#fff' : ace ? GOLD : BLUE,
          })
        }
        burst.current = 0
      }
      parts = parts.filter((p) => p.life > 0.02)
      for (const p of parts) {
        p.x += p.vx * step
        p.y += p.vy * step
        p.z += p.vz * step
        p.vy += 0.08 * step
        p.life -= p.decay * step
        const scale = 460 / Math.max(80, 460 - p.z)
        ctx.globalAlpha = Math.max(0, p.life)
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(w / 2 + p.x * scale, h / 2 + p.y * scale, Math.max(0.8, p.size * scale), 0, Math.PI * 2)
        ctx.fill()
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [mini])

  const ace = beat >= 5
  // Nhịp cuối hiện đúng số ngày thật, kể cả khi chuỗi dài hơn 5
  const number = beat === beats ? streak : beat
  const rim = ace ? GOLD : BLUE
  const end = () => { drag.current = null }

  return (
    <div
      ref={stageRef}
      className="kc"
      role="img"
      aria-label={`Thẻ chuỗi ${streak} ngày học liên tiếp`}
      style={{ '--kc-rim': rim } as React.CSSProperties}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, y: e.clientY }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const t = tilt.current
        if (drag.current) {
          t.dragY += (e.clientX - drag.current.x) * 0.55
          t.dragX = Math.max(-42, Math.min(42, t.dragX - (e.clientY - drag.current.y) * 0.45))
          drag.current = { x: e.clientX, y: e.clientY }
        } else {
          const r = e.currentTarget.getBoundingClientRect()
          t.y = ((e.clientX - r.left) / r.width - 0.5) * 42
          t.x = -((e.clientY - r.top) / r.height - 0.5) * 26
        }
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={() => {
        if (!drag.current) Object.assign(tilt.current, { x: 8, y: -12 })
      }}
    >
      <canvas ref={canvasRef} />
      {!mini && (
        <span className="kc-badge">
          {!streak ? 'CHƯA CÓ CHUỖI' : ace ? `ACE! CHUỖI ${streak} NGÀY` : `CHUỖI ${number} NGÀY`}
        </span>
      )}
      <div ref={worldRef} className="kc-world">
        <div className="kc-orbit" />
        {round > 0 && <div key={round} className="kc-shock" />}
        {range(1, beat - 1, 1).slice(0, 4).map((i) => {
          const dir = i % 2 === 1 ? -1 : 1
          const spread = Math.ceil(i / 2)
          return (
            <div key={i} className="kc-ghost" style={{ opacity: Math.max(0.45, 0.88 - i * 0.1), transform: `translate3d(${dir * spread * 24}px, ${spread * 6}px, ${-18 - i * 11}px) rotateZ(${dir * spread * 10.5}deg)` }}>
              {Math.min(beat, 5) - i}
            </div>
          )
        })}
        <div className="kc-card">
          {range(-5, 5, 1.25).map((z) => <div key={z} className="kc-slice" style={{ transform: `translateZ(${z}px)` }} />)}
          <div className="kc-face kc-front">
            <div className="kc-sheen" />
            <div className="kc-row"><Skull color="#f8fafc" /><b>{ace ? 'ACE' : 'CS2'}</b></div>
            <div className="kc-number">{number}</div>
            <div className="kc-row"><span /><Skull color="#cbd5e1" /></div>
          </div>
          <div className="kc-face kc-back">
            <span>COUNTER</span><b>CS2</b><i /><span>KILL CARD</span>
          </div>
        </div>
        <div className="kc-medal">
          {range(-5, 5, 1.5).map((z) => <div key={z} className="kc-coin" style={{ transform: `translateZ(${z}px)` }} />)}
          <div className="kc-medal-face"><Wings /></div>
        </div>
      </div>
    </div>
  )
}
