import React, { useRef } from 'react'
import { ArrowLeft } from 'lucide-react'
import { NightScene } from '@/components/NightScene'

/**
 * Đầu trang chung của cả app, lấy từ trang giới thiệu: cảnh nhật thực, chữ bên trái,
 * vật riêng của trang nằm trong đĩa tối. Trang con dùng bản thấp (`slim`) có nút quay lại.
 */
export const Sky: React.FC<{
  title: React.ReactNode
  /** Dòng nhỏ trên tiêu đề */
  note?: React.ReactNode
  back?: { href: string; label: string }
  /** Vật nằm trong đĩa tối */
  sun?: React.ReactNode
  /** Vành vàng quanh đĩa: phần đã làm được */
  ring?: { value: number; max: number; label: string }
  /** Nằm trên mặt hồ, dưới chữ */
  foot?: React.ReactNode
  slim?: boolean
  className?: string
  children?: React.ReactNode
}> = ({ title, note, back, sun, ring, foot, slim, className = '', children }) => {
  const disc = useRef<HTMLDivElement>(null)
  const share = ring?.max ? Math.min(1, ring.value / ring.max) : 0
  return (
    <header className={`sky ${slim ? 'slim' : ''} ${className}`} data-theme="dark">
      <NightScene around={disc} />
      <div className="sky-head">
        {back && <a className="round" href={back.href} aria-label={back.label}><ArrowLeft size={20} /></a>}
        <div>
          {note && <p className="sky-note">{note}</p>}
          <h1>{title}</h1>
        </div>
      </div>
      {children && <div className="sky-text">{children}</div>}
      <div className="sky-sun" ref={disc} {...(ring && { role: 'progressbar', 'aria-label': ring.label, 'aria-valuemin': 0, 'aria-valuemax': ring.max, 'aria-valuenow': ring.value })}>
        <svg className="sky-ring" viewBox="-110 -110 220 220" aria-hidden="true">
          <circle r="107" />
          {share > 0 && <circle className="on" r="107" pathLength={1000} style={{ '--to': Math.round(share * 1000) } as React.CSSProperties} transform="rotate(-90)" />}
          {ring && <g className="bead" style={{ '--turn': `${share * 360}deg` } as React.CSSProperties}><circle cx="0" cy="-107" r="4.5" /></g>}
        </svg>
        {sun}
      </div>
      {foot && <div className="sky-foot">{foot}</div>}
    </header>
  )
}

/** Con số lớn đọc được từ xa, nằm trong đĩa tối */
export const SunNumber: React.FC<{ top?: string; children: React.ReactNode; bottom?: string }> = ({ top, children, bottom }) => (
  <p className="sun-number">{top && <span>{top}</span>}<b>{children}</b>{bottom && <span>{bottom}</span>}</p>
)
