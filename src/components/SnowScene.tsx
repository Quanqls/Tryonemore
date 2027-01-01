// Cảnh tuyết sau khẩu AK-47: núi trong sương, tuyết rơi và một vòm băng tự dựng bằng canvas.
// Con trỏ (hoặc ngón tay) lại gần khối nào thì khối đó bung ra, sáng lên rồi ghép lại.
import React, { useEffect, useRef } from 'react'

type V = [number, number, number]

interface Block {
  /** 8 đỉnh quanh tâm khối, theo toạ độ vòm */
  corners: V[]
  center: V
  /** Hướng bung ra */
  out: V
  spin: V
  open: number
  speed: number
}

// Mỗi mặt: 4 đỉnh, đi ngược chiều kim đồng hồ khi nhìn từ ngoài
const FACES = [[4, 5, 6, 7], [1, 0, 3, 2], [0, 4, 7, 3], [5, 1, 2, 6], [7, 6, 2, 3], [0, 1, 5, 4]]
const LIGHT: V = [-0.45, 0.72, 0.52]

const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k]
const norm = (a: V): V => mul(a, 1 / (Math.hypot(...a) || 1))
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

const turnX = ([x, y, z]: V, a: number): V => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]
const turnY = ([x, y, z]: V, a: number): V => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)]

/** Số giả ngẫu nhiên cố định để cảnh lần nào cũng giống nhau */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

const buildDome = (): Block[] => {
  const rand = seeded(11)
  const blocks: Block[] = []
  const rows = 5
  const point = (lat: number, lon: number, r: number): V => [r * Math.cos(lat) * Math.sin(lon), r * Math.sin(lat), r * Math.cos(lat) * Math.cos(lon)]
  for (let row = 0; row < rows; row++) {
    const lat0 = (row / rows) * 1.42 + 0.012
    const lat1 = ((row + 1) / rows) * 1.42 - 0.012
    const count = Math.max(4, Math.round(17 * Math.cos((lat0 + lat1) / 2)))
    for (let i = 0; i < count; i++) {
      const lon0 = ((i + (row % 2) / 2) / count) * Math.PI * 2 + 0.018
      const lon1 = lon0 + (Math.PI * 2) / count - 0.036
      const r1 = 1 + rand() * 0.05
      const ring = (r: number): V[] => [point(lat0, lon0, r), point(lat0, lon1, r), point(lat1, lon1, r), point(lat1, lon0, r)]
      const all = [...ring(0.82), ...ring(r1)]
      const center = mul(all.reduce<V>(add, [0, 0, 0]), 1 / 8)
      blocks.push({
        corners: all.map((p) => sub(p, center)),
        center,
        out: norm(add(center, [(rand() - 0.5) * 0.5, rand() * 0.35, (rand() - 0.5) * 0.5])),
        spin: [(rand() - 0.5) * 2.4, (rand() - 0.5) * 2.4, (rand() - 0.5) * 2.4],
        open: 0,
        speed: 0.6 + rand() * 0.8,
      })
    }
  }
  return blocks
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
    const blocks = buildDome()
    const ranges = [
      { pts: ridge(5, 0.5, 0.2), top: '#b7c2d3', bottom: '#dfe5ee', shift: 6 },
      { pts: ridge(23, 0.62, 0.17), top: '#8f9db3', bottom: '#d3dbe7', shift: 13 },
      { pts: ridge(41, 0.76, 0.1), top: '#dde4ee', bottom: '#f6f8fc', shift: 22 },
    ]
    const rand = seeded(7)
    const flakes = Array.from({ length: 90 }, () => ({ x: rand(), y: rand(), z: 0.3 + rand() * 0.7, s: rand() * 6 }))
    const pointer = { x: 0, y: 0, on: false }
    const eye = { x: 0, y: 0 }
    let burst = 0
    let glow = 0
    let frame = 0
    let last = performance.now()
    let visible = true

    const draw = (now: number) => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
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
      sky.addColorStop(0, '#93a4bd')
      sky.addColorStop(0.55, '#cdd6e4')
      sky.addColorStop(1, '#f2f5fa')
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

      // Vòm băng
      const size = w * 0.31
      const cx = w * 0.5 - eye.x * 26
      const cy = h * 0.83
      const yaw = t * 0.12 + eye.x * 0.9
      const pitch = 0.3 + eye.y * 0.22
      const view = (p: V) => turnX(turnY(p, yaw), pitch)
      const project = (p: V): [number, number] => {
        const k = 4.4 / (4.4 - p[2])
        return [cx + p[0] * size * k, cy - p[1] * size * k]
      }

      // Bóng trên mặt tuyết
      ctx.fillStyle = 'rgba(70,90,125,0.2)'
      ctx.beginPath()
      ctx.ellipse(cx, cy + size * 0.22, size * 1.25, size * 0.24, 0, 0, Math.PI * 2)
      ctx.fill()

      let total = 0
      burst *= Math.pow(0.93, step)
      const placed = blocks.map((b, i) => {
        const [sx, sy] = project(view(b.center))
        const near = pointer.on ? Math.max(0, 1 - Math.hypot(sx - pointer.x, sy - pointer.y) / (w * 0.24)) : 0
        const breathe = calm ? 0 : Math.max(0, Math.sin(t * 0.9 * b.speed + i)) ** 6 * 0.08
        const want = calm ? 0 : Math.min(1, near * 1.4 + burst + breathe)
        // Bung nhanh, ghép lại chậm
        b.open += (want - b.open) * (want > b.open ? 0.16 : 0.035 * b.speed) * step
        total += b.open
        const center = add(b.center, mul(b.out, b.open * 0.62))
        const points = b.corners.map((p) => {
          const s = turnY(turnX(p, b.spin[0] * b.open), b.spin[1] * b.open)
          return view(add(center, s))
        })
        return { b, points, depth: view(center)[2] }
      })
      glow += (Math.min(1, total / blocks.length * 3.2) - glow) * 0.1 * step

      const light = (alpha: number, radius: number) => {
        const g = ctx.createRadialGradient(cx, cy - size * 0.35, 0, cx, cy - size * 0.35, radius)
        g.addColorStop(0, `rgba(255,255,255,${alpha})`)
        g.addColorStop(0.35, `rgba(190,222,255,${alpha * 0.65})`)
        g.addColorStop(1, 'rgba(160,200,255,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      }
      // Ánh sáng lõi nằm sau các khối nên lọt qua khe khi vòm mở
      light(0.22 + glow * 0.55, size * (1.05 + glow * 0.6))

      placed.sort((a, b) => a.depth - b.depth)
      ctx.lineJoin = 'round'
      for (const { b, points } of placed) {
        for (const face of FACES) {
          const [a, c, d] = [points[face[0]], points[face[1]], points[face[2]]]
          const n = norm(cross(sub(c, a), sub(d, a)))
          if (n[2] <= 0) continue
          const lit = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2])
          const k = 0.3 + lit * 0.7
          const hot = b.open * 0.75
          const tone = (low: number, high: number) => Math.round(low + (high - low) * Math.min(1, k + hot))
          ctx.fillStyle = `rgb(${tone(96, 244)},${tone(114, 248)},${tone(145, 255)})`
          ctx.strokeStyle = `rgba(255,255,255,${0.35 + hot * 0.65})`
          ctx.lineWidth = 0.8 + b.open * 1.4
          ctx.beginPath()
          face.forEach((v, i) => ctx[i ? 'lineTo' : 'moveTo'](...project(points[v])))
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
        }
      }
      if (glow > 0.02) {
        ctx.globalCompositeOperation = 'lighter'
        light(glow * 0.16, size * 1.3)
        ctx.globalCompositeOperation = 'source-over'
      }

      // Đường nối mảnh với các điểm đánh số, đi theo vòm
      const marks = [9, 22, 47].map((i) => placed.find((p) => p.b === blocks[i])!)
      const anchors: [number, number][] = [[w * 0.12, h * 0.34], [w * 0.88, h * 0.5], [w * 0.8, h * 0.17]]
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'
      ctx.fillStyle = '#121317'
      ctx.lineWidth = 1
      ctx.font = '600 10px ui-monospace, monospace'
      marks.forEach((m, i) => {
        const [x, y] = project(m.points[5])
        const [ax, ay] = anchors[i]
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(ax, ay)
        ctx.stroke()
        ctx.strokeRect(ax - 3, ay - 3, 6, 6)
        ctx.fillText(`0${i + 1}`, ax - 6, ay - 8)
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
    const down = (e: PointerEvent) => {
      move(e)
      burst = 0.55
    }
    const leave = () => { pointer.on = false }
    const up = (e: PointerEvent) => { if (e.pointerType !== 'mouse') leave() }
    host.addEventListener('pointermove', move)
    host.addEventListener('pointerdown', down)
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
      host.removeEventListener('pointerdown', down)
      host.removeEventListener('pointerleave', leave)
      host.removeEventListener('pointerup', up)
      host.removeEventListener('pointercancel', leave)
    }
  }, [])

  return <canvas ref={ref} className="snow" aria-hidden="true" />
}
