// Mỗi ngày có học là một ngôi sao, hai ngày liền nhau thì nối thành chòm
import React, { useEffect, useRef, useState } from 'react'
import { dayKey } from '@/services/srs'

const LEFT = 34
const ROW = 30
const TOP = 16
const WEEKDAYS = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật']

/** Lệch nhẹ khỏi ô cho giống trời sao thật; cùng một ngày thì luôn lệch như nhau */
const sway = (day: string, seed: number) => {
  const x = Math.sin(Number(day.replaceAll('-', '')) * 12.9898 + seed) * 43758.5453
  return (x - Math.floor(x) - 0.5) * 2
}

interface Day { day: string; on: boolean; linked: boolean }

export const StarSky: React.FC<{ days: Day[]; label: string }> = ({ days, label }) => {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [lit, setLit] = useState(false)
  const [near, setNear] = useState<number | null>(null)

  useEffect(() => {
    const el = box.current!
    const size = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)))
    // Sao thắp lần lượt theo ngày khi bầu trời vào khung nhìn
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) setLit(true) }, { threshold: 0.35 })
    size.observe(el)
    seen.observe(el)
    return () => { size.disconnect(); seen.disconnect() }
  }, [])

  // Màn hình hẹp thì chỉ vẽ những tuần gần đây cho sao khỏi dính vào nhau
  const weeks = Math.min(Math.ceil(days.length / 7), Math.max(12, Math.floor((width - LEFT) / 27)))
  const shown = days.slice((Math.ceil(days.length / 7) - weeks) * 7)
  const step = (width - LEFT) / weeks
  const height = TOP + ROW * 7 + 22
  const spot = (i: number) => ({
    x: LEFT + (Math.floor(i / 7) + 0.5) * step + sway(shown[i].day, 7) * Math.min(8, step * 0.2),
    y: TOP + ((i % 7) + 0.5) * ROW + sway(shown[i].day, 41) * 7,
  })
  const today = dayKey()
  const stars = shown.map((d, i) => ({ ...d, ...spot(i), i }))
  const on = stars.filter((s) => s.on)
  // Cả bầu trời sáng hết trong khoảng một giây rưỡi, học nhiều hay ít cũng vậy
  const wait = (n: number) => `${Math.round((n / Math.max(on.length, 12)) * 1300)}ms`
  const months = stars.filter((s) => s.i % 7 === 0 && (s.i === 0 ? Number(s.day.slice(8)) < 20 : s.day.slice(5, 7) !== shown[s.i - 7].day.slice(5, 7)))

  // Chạm bằng ngón tay thì gợi ý ở lại tới lần chạm sau, vì nhấc tay cũng tính là rời khỏi hình
  const find = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const col = Math.floor((e.clientX - r.left - LEFT) / step)
    const row = Math.floor((e.clientY - r.top - TOP) / ROW)
    const i = col * 7 + row
    setNear(col >= 0 && row >= 0 && row < 7 && i < shown.length ? i : null)
  }
  const tip = near === null ? undefined : stars[near]

  return (
    <div ref={box} className="star-sky" data-lit={lit || undefined} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={label} onPointerMove={find} onPointerDown={find} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setNear(null) }}>
          <defs>
            <radialGradient id="star-halo"><stop stopColor="#ffd08a" stopOpacity="0.55" /><stop offset="0.35" stopColor="#ffb95c" stopOpacity="0.16" /><stop offset="1" stopColor="#ffb95c" stopOpacity="0" /></radialGradient>
          </defs>
          {[0, 2, 4, 6].map((d) => <text key={d} x={0} y={TOP + (d + 0.5) * ROW + 4}>{d === 6 ? 'CN' : `T${d + 2}`}</text>)}
          {months.map((s) => <text key={s.day} x={LEFT + (s.i / 7 + 0.5) * step} y={height - 2} textAnchor="middle">Th{Number(s.day.slice(5, 7))}</text>)}
          {stars.map((s) => !s.on && <circle key={s.day} className="dim" cx={s.x} cy={s.y} r={1.4} />)}
          {on.map((s, n) => s.linked && (
            <line key={s.day} x1={s.x} y1={s.y} x2={stars[s.i + 1].x} y2={stars[s.i + 1].y} pathLength={1} style={{ animationDelay: wait(n) }} />
          ))}
          {on.map((s, n) => (
            <g key={s.day} className="lit" style={{ transformOrigin: `${s.x}px ${s.y}px`, animationDelay: wait(n) }}>
              <circle className="halo" cx={s.x} cy={s.y} r={14} />
              <circle cx={s.x} cy={s.y} r={3} />
            </g>
          ))}
          {stars.at(-1)?.day === today && <circle className="today" cx={stars.at(-1)!.x} cy={stars.at(-1)!.y} r={9} />}
          {tip && <circle className="near" cx={tip.x} cy={tip.y} r={9} />}
        </svg>
      )}
      {tip && (
        <p className="tip" style={{ left: Math.min(Math.max(tip.x, 84), width - 84), top: tip.y - 16 }}>
          <b>{tip.on ? 'Có học' : tip.day === today ? 'Hôm nay chưa học' : 'Không học'}</b>
          {WEEKDAYS[tip.i % 7]} {tip.day.split('-').reverse().join('/')}
        </p>
      )}
    </div>
  )
}
