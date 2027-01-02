import React, { useRef } from 'react'
import { ArrowLeft } from 'lucide-react'
import { NightScene } from '@/components/NightScene'
import { BlackHole } from '@/components/BlackHole'
import { Planet } from '@/components/Planet'
import { PLANETS, type PlanetId } from '@/components/planets'
import { useLight } from '@/hooks/useTheme'
import { useWide } from '@/hooks/useWide'

/**
 * Đầu trang chung của cả app, lấy từ trang giới thiệu: cảnh nhật thực, chữ bên trái,
 * vật riêng của trang nằm trong đĩa tối. Mỗi mục ở thanh bên có một hành tinh che kín đĩa đó.
 * Trang con dùng bản thấp (`slim`) có nút quay lại.
 * Nền trắng: bỏ cảnh đêm, sau hành tinh là quầng sáng nhuốm màu khí quyển của nó (khối CSS 37).
 * Máy tính: trang có `aside` bày như Tổng quan, hành tinh ở giữa, chữ bên trái, bảng kính bên phải.
 */
export const Sky: React.FC<{
  title: React.ReactNode
  /** Dòng nhỏ trên tiêu đề */
  note?: React.ReactNode
  back?: { href: string; label: string }
  /** Hành tinh của trang; trang chủ không có vì người lính đứng ở đó */
  planet?: PlanetId
  /** Vật nằm trước hành tinh */
  sun?: React.ReactNode
  /** Vành vàng quanh đĩa: phần đã làm được */
  ring?: { value: number; max: number; label: string }
  /** Lớp phủ kín đầu trang, nằm sau chữ; có lớp này thì cảnh đêm bỏ đĩa tối */
  scene?: React.ReactNode
  /** Nằm trên mặt hồ, dưới chữ */
  foot?: React.ReactNode
  /** Bảng kính bên phải hành tinh, chỉ có trên máy tính */
  aside?: React.ReactNode
  slim?: boolean
  className?: string
  children?: React.ReactNode
}> = ({ title, note, back, planet, sun, scene, ring, foot, aside, slim, className = '', children }) => {
  const disc = useRef<HTMLDivElement>(null)
  const staged = useWide() && !!aside
  const light = useLight()
  const share = ring?.max ? Math.min(1, ring.value / ring.max) : 0
  return (
    <header className={`sky ${slim ? 'slim' : ''} ${staged ? 'staged' : ''} ${className}`} data-theme={light ? 'light' : 'dark'}>
      {!light && <NightScene around={disc} stop={planet && PLANETS[planet].order} size={scene ? 0.02 : planet && PLANETS[planet].body} pull={planet === 'hole'} />}
      {scene}
      <div className="sky-head">
        {back && <a className="round" href={back.href} aria-label={back.label}><ArrowLeft size={20} /></a>}
        <div>
          {note && <p className="sky-note">{note}</p>}
          <h1>{title}</h1>
        </div>
      </div>
      {children && <div className="sky-text">{children}</div>}
      <div className={`sky-sun ${planet ? `on-${planet}` : ''}`} ref={disc} style={light && planet ? { '--air': PLANETS[planet].air.map((c) => Math.round(c * 255)).join(' ') } as React.CSSProperties : undefined}>
        {planet && (planet === 'hole' ? <BlackHole /> : <Planet id={planet} />)}
        <svg className="sky-ring" viewBox="-110 -110 220 220" {...(ring ? { role: 'progressbar', 'aria-label': ring.label, 'aria-valuemin': 0, 'aria-valuemax': ring.max, 'aria-valuenow': ring.value } : { 'aria-hidden': true })}>
          {(ring || !(planet || scene)) && <circle r="107" />}
          {share > 0 && <circle className="on" r="107" pathLength={1000} style={{ '--to': Math.round(share * 1000) } as React.CSSProperties} transform="rotate(-90)" />}
          {ring && <g className="bead" style={{ '--turn': `${share * 360}deg` } as React.CSSProperties}><circle cx="0" cy="-107" r="4.5" /></g>}
        </svg>
        {sun}
      </div>
      {staged && <div className="sky-aside">{aside}</div>}
      {foot && <div className="sky-foot">{foot}</div>}
    </header>
  )
}

/** Con số lớn đọc được từ xa, nằm trong đĩa tối */
export const SunNumber: React.FC<{ top?: string; children: React.ReactNode; bottom?: string }> = ({ top, children, bottom }) => (
  <p className="sun-number">{top && <span>{top}</span>}<b>{children}</b>{bottom && <span>{bottom}</span>}</p>
)
