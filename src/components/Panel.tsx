// Bảng kính bên phải vật chính của mỗi trang trên máy tính: bốn ô số liệu, cùng một kiểu từ Tổng quan tới mọi trang.
// Ô `ember` là việc nên làm ngay, `aurora` là kết quả tốt, `ocean` và `nebula` là dữ liệu, không màu là ô thường.
import React from 'react'
import { ArrowUpRight } from 'lucide-react'

export interface Tile {
  label: string
  value: React.ReactNode
  unit?: string
  note?: React.ReactNode
  tone?: 'ember' | 'aurora' | 'ocean' | 'nebula'
  /** Hình nhỏ giữa nhãn và số */
  chart?: React.ReactNode
  /** Giá trị là tên bài, tên tình huống chứ không phải con số */
  text?: boolean
  href?: string
  onClick?: () => void
  pressed?: boolean
}

export const Panel: React.FC<{ title: string; go?: { href: string; label: string }; tiles: Tile[] }> = ({ title, go, tiles }) => (
  <section className="card panel">
    <h2>{title} {go && <a className="go" href={go.href} aria-label={go.label}><ArrowUpRight size={16} /></a>}</h2>
    <div>
      {tiles.map(({ label, value, unit, note, tone = '', chart, text, href, onClick, pressed }) => {
        const inside = (
          <>
            <span>{label}</span>
            {chart}
            <b className={text ? 'text' : undefined}>{value}{unit && <small>{unit}</small>}</b>
            {note && <em>{note}</em>}
          </>
        )
        const className = `stat-tile ${tone}`
        return href ? <a key={label} className={className} href={href}>{inside}</a>
          : onClick ? <button key={label} type="button" className={className} aria-pressed={pressed} onClick={onClick}>{inside}</button>
          : <div key={label} className={className}>{inside}</div>
      })}
    </div>
  </section>
)

/** Mỗi mục một chấm, sáng vàng là đã xong */
export const Dots: React.FC<{ on: boolean[] }> = ({ on }) => (
  <span className={on.length > 30 ? 'stat-heat' : 'stat-dots'} aria-hidden="true">{on.map((x, i) => <i key={i} className={x ? 'on' : ''} />)}</span>
)

/** Cột nhỏ không trục, chỉ để thấy dáng; con số nằm ngay bên dưới */
export const Bars: React.FC<{ values: number[] }> = ({ values }) => {
  const top = Math.max(...values, 1)
  return <span className="stat-bars" aria-hidden="true">{values.map((v, i) => <i key={i} style={{ height: `${Math.max(7, (v / top) * 100)}%` }} className={v ? '' : 'none'} />)}</span>
}

export const Share: React.FC<{ value: number; max: number }> = ({ value, max }) => (
  <span className="stat-share" aria-hidden="true"><i style={{ width: `${max ? (value / max) * 100 : 0}%` }} /></span>
)

/** Nhịp tim: chạy khi có hoạt động, phẳng khi chưa */
export const Pulse: React.FC<{ live: boolean }> = ({ live }) => (
  <svg viewBox="0 0 120 40" aria-hidden="true"><path className="pulse" pathLength="1" d={live ? 'M0 26h26l5-7 5 7h8l5-22 6 32 4-10h18l5-9 5 9h33' : 'M0 26h120'} /></svg>
)
