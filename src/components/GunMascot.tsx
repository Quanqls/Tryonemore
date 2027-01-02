import React, { useEffect, useRef, useState } from 'react'
import { Biscuit } from '@/components/Biscuit'
import { PARTS, apart } from '@/components/ak47/parts'
import { WIDE, clamp, lerp, placeFor } from '@/components/ak47/place'
import type { GunView, Shown } from '@/components/ak47/renderer'
import { loadShot, sfx } from '@/services/sound'

/** Nhịp bắn của AK-47: khoảng 600 viên mỗi phút */
const FIRE_EVERY = 100
/** Giữ lâu hơn chừng này thì chuyển sang bắn liên thanh */
const HOLD = 260

interface Particle { x: number; y: number; vx: number; vy: number; life: number; kind: 'bullet' | 'shell' | 'smoke' }

/** Súng rời hết ở mốc này của PARTS */
const DONE = 0.82
/** Còn chưa tháo tới đây thì vẫn bắn được */
const SHOOTABLE = 0.05

/** Máy tính: tên mọi bộ phận thành hai hàng trên dưới, nối bằng đường mảnh */
const drawLabels = (ctx: CanvasRenderingContext2D, spots: Shown['spots'], w: number, h: number, alpha: number) => {
  const all = PARTS.map((part, i) => ({ part, ...spots[i] })).filter((l) => l.part.vi)
  ctx.textAlign = 'center'
  const size = Math.min(13.5, w / 82)
  const bold = `700 ${size}px 'Tom Body', sans-serif`
  ctx.font = bold
  for (const top of [true, false]) {
    const row = all
      .filter((l) => l.part.move[1] > 0.1 === top)
      .sort((a, b) => a.x - b.x)
      .map((l) => ({ ...l, half: ctx.measureText(l.part.vi!).width / 2 + 9, tx: l.x }))
    // Chữ đè nhau thì đẩy dần ra hai bên; giữ thứ tự nên các đường nối không cắt nhau
    for (let pass = 0; pass < 60; pass++) {
      row.forEach((l, i) => {
        const next = row[i + 1]
        const over = next ? l.tx + l.half - (next.tx - next.half) : 0
        if (over > 0) {
          l.tx -= over / 2
          next.tx += over / 2
        }
        l.tx = Math.max(l.half, Math.min(w - l.half, l.tx))
      })
    }
    const ty = top ? 32 : h - 42
    for (const l of row) {
      ctx.globalAlpha = alpha * 0.5
      ctx.strokeStyle = '#ffd08a'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(l.tx, top ? ty + 24 : ty - 18)
      ctx.lineTo(l.x, l.y)
      ctx.stroke()
      ctx.globalAlpha = alpha
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(l.x, l.y, 3.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#fff'
      ctx.font = bold
      ctx.fillText(l.part.vi!, l.tx, ty)
      ctx.fillStyle = '#9fbdff'
      ctx.font = `600 ${size - 0.5}px 'Tom Body', sans-serif`
      ctx.fillText(l.part.en!, l.tx, ty + 17)
      ctx.font = bold
    }
  }
  ctx.globalAlpha = 1
}

/** Điện thoại: chỉ nêu tên bộ phận vừa rời ra */
const drawCaption = (ctx: CanvasRenderingContext2D, spots: Shown['spots'], w: number, h: number, progress: number) => {
  let now = -1
  PARTS.forEach((part, i) => { if (part.vi && i && progress > part.from + 0.06) now = i })
  if (now < 0) return
  const { x, y } = spots[now]
  ctx.strokeStyle = '#ffd08a'
  ctx.lineWidth = 2
  ctx.fillStyle = 'rgba(10,14,34,0.9)'
  ctx.beginPath()
  ctx.arc(x, y, 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fff'
  ctx.font = "800 21px 'Tom Body', sans-serif"
  ctx.fillText(PARTS[now].vi!, w / 2, h - 62)
  ctx.fillStyle = '#9fbdff'
  ctx.font = "600 16px 'Tom Body', sans-serif"
  ctx.fillText(PARTS[now].en!, w / 2, h - 38)
}

/** AK-47 ở trang giới thiệu: cuộn xuống thì tháo rời từng bộ phận; bấm để bắn, giữ để bắn liên thanh, kéo để xoay */
export const GunMascot: React.FC = () => {
  const glRef = useRef<HTMLCanvasElement>(null)
  const fxRef = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const shots = useRef(0)
  const press = useRef<{ x: number; y: number; moved: boolean; fired: boolean; timer: number } | null>(null)
  /** Góc người dùng xoay tới, và đà quay còn lại sau khi thả tay (radian mỗi giây) */
  const turn = useRef({ yaw: 0, pitch: 0, vYaw: 0, vPitch: 0, at: 0 })
  const opened = useRef(0)

  useEffect(() => {
    loadShot()
    const canvas = glRef.current!
    const fx = fxRef.current!
    const ctx = fx.getContext('2d')!
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const section = canvas.closest<HTMLElement>('.ak-scroll')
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
    // Góc đang vẽ bám theo góc người dùng cho khỏi giật theo từng sự kiện chuột
    const shownTurn = { yaw: 0, pitch: 0 }
    let openSpeed = 0
    let swayAmp = calm ? 0 : 1
    let swayPhase = 0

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

      const w = fx.clientWidth
      const h = fx.clientHeight
      // Cuộn qua khung bao nhiêu thì súng rời ra bấy nhiêu, đuổi theo như lò xo cho mượt
      const room = section ? section.offsetHeight - h : 0
      const scrolled = section && room > 0 ? clamp((canvas.getBoundingClientRect().top - section.getBoundingClientRect().top) / room) : 0
      const target = Math.min(DONE, scrolled * 1.08)
      // Lò xo tắt dần tới hạn: lăn chuột từng nấc thì súng vẫn tăng giảm tốc đều, không khựng
      const dt = step / 60
      if (calm) opened.current = target
      else for (let i = 0; i < 4; i++) {
        openSpeed += (81 * (target - opened.current) - 18 * openSpeed) * (dt / 4)
        opened.current += openSpeed * (dt / 4)
      }
      if (Math.abs(target - opened.current) < 0.0005 && Math.abs(openSpeed) < 0.005) {
        opened.current = target
        openSpeed = 0
      }
      const progress = opened.current
      section?.style.setProperty('--open', progress.toFixed(3))
      section?.toggleAttribute('data-open', progress > SHOOTABLE)

      // Thả tay thì còn đà quay một chút; để yên một lúc thì từ từ về góc đẹp, khỏi kẹt ở góc chỉ thấy sống súng
      const t = turn.current
      if (!press.current) {
        if (calm) t.vYaw = t.vPitch = 0
        if (now - t.at > 1600) {
          // Quy về vòng gần nhất để không quay ngược cả mấy vòng
          const whole = Math.round(t.yaw / (Math.PI * 2)) * Math.PI * 2
          t.yaw -= whole
          shownTurn.yaw -= whole
          if (calm) t.yaw = t.pitch = 0
          else {
            t.vYaw += (-5 * t.yaw - 4.5 * t.vYaw) * dt
            t.vPitch += (-5 * t.pitch - 4.5 * t.vPitch) * dt
          }
        } else {
          t.vYaw *= Math.pow(0.94, step)
          t.vPitch *= Math.pow(0.94, step)
        }
        t.yaw += t.vYaw * dt
        t.pitch = Math.max(-0.7, Math.min(0.7, t.pitch + t.vPitch * dt))
      }
      const chase = calm ? 1 : 1 - Math.pow(0.6, step)
      shownTurn.yaw += (t.yaw - shownTurn.yaw) * chase
      shownTurn.pitch += (t.pitch - shownTurn.pitch) * chase
      // Đung đưa nhẹ: tắt dần khi đang giữ hoặc đang xoay, rồi từ từ trở lại, không nhảy góc
      const resting = !press.current && now - t.at > 1600
      swayAmp += ((calm || !resting ? 0 : 1) - swayAmp) * (1 - Math.pow(0.97, step))
      swayPhase += (dt / 1.7) * swayAmp
      const sway = Math.sin(swayPhase) * swayAmp * lerp(0.3, 0.12, progress / DONE)
      const place = placeFor(w, h, progress)
      const { muzzle, spots } = view.draw(
        { yaw: sway + shownTurn.yaw, pitch: lerp(0.08, 0.16, progress / DONE) + shownTurn.pitch, kick: recoil.kick, climb: recoil.climb },
        place,
        calm ? 0.4 : now / 1500,
      )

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
        parts.push({ x: muzzle.x - muzzle.dx * place.unit * 1.5, y: muzzle.y - muzzle.dy * place.unit * 1.5, vx: 2 + Math.random() * 2, vy: -5 - Math.random() * 2, life: 1, kind: 'shell' })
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
          g.addColorStop(0, 'rgba(255,140,30,0)')
          g.addColorStop(1, '#ff8a1f')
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
          ctx.fillStyle = '#6b7488'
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
        const r = place.unit * 0.3 * (0.8 + Math.random() * 0.4)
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

      if (w < WIDE) drawCaption(ctx, spots, w, h, progress)
      else {
        const shown = clamp((apart(PARTS[PARTS.length - 1], progress) - 0.55) / 0.45)
        if (shown) drawLabels(ctx, spots, w, h, shown)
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
      .catch(() => {
        if (dead) return
        section?.setAttribute('data-flat', '')
        setState('failed')
      })

    return () => {
      dead = true
      cancelAnimationFrame(frame)
      watch.disconnect()
      view?.dispose()
      clearTimeout(press.current?.timer)
    }
  }, [])

  const fire = () => {
    // Đang tháo rời thì không bắn
    if (opened.current > SHOOTABLE) return
    shots.current++
    sfx.shot()
  }
  const release = (shoot: boolean) => {
    const p = press.current
    if (!p) return
    clearTimeout(p.timer)
    press.current = null
    // Dừng tay rồi mới thả thì không quăng tiếp
    if (performance.now() - turn.current.at > 90) turn.current.vYaw = turn.current.vPitch = 0
    if (shoot && !p.moved && !p.fired) fire()
  }

  if (state === 'failed') return <Biscuit size={320} label="Cam, chiến binh nhí áo cam, đang vẫy chào" />

  return (
    <button
      type="button"
      className="gun-mascot"
      aria-label="Khẩu AK-47. Bấm để bắn, cuộn trang xuống để xem từng bộ phận."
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
        const t = turn.current
        const now = performance.now()
        const dt = Math.max(0.008, Math.min(0.1, (now - t.at) / 1000))
        t.yaw += dx * 0.011
        t.pitch = Math.max(-0.7, Math.min(0.7, t.pitch + dy * 0.008))
        t.vYaw = t.vYaw * 0.5 + ((dx * 0.011) / dt) * 0.5
        t.vPitch = t.vPitch * 0.5 + ((dy * 0.008) / dt) * 0.5
        t.at = now
      }}
      onPointerUp={() => release(true)}
      onPointerCancel={() => release(false)}
      onContextMenu={(e) => e.preventDefault()}
      // Enter và phím cách tạo click không có con trỏ (detail = 0)
      onClick={(e) => { if (e.detail === 0) fire() }}
    >
      <canvas ref={glRef} />
      <canvas ref={fxRef} />
      <span className="gun-hint">{state === 'loading' ? 'Đang tải AK-47…' : 'Cuộn xuống để tháo súng · bấm để bắn'}</span>
    </button>
  )
}
