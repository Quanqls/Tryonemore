import React from 'react'
import { Star, X } from 'lucide-react'
import { useProgress } from '@/hooks/useProgress'
import { wordImage } from '@/services/images'
import type { Word } from '@/types'

type Tone = 'sky' | 'yellow' | 'coral' | 'green' | 'purple' | 'plain'

export const Pill: React.FC<{ tone?: Tone; children: React.ReactNode }> = ({ tone = 'sky', children }) => <span className={`pill t-${tone}`}>{children}</span>

export const IconTile: React.FC<{ tone?: Tone; size?: number; children: React.ReactNode }> = ({ tone = 'sky', size = 54, children }) => (
  <span className={`icon-tile t-${tone}`} style={{ width: size, height: size }}>{children}</span>
)

export const Bar: React.FC<{ value: number; max: number; label: string; tone?: 'blue' | 'green' | 'yellow' }> = ({ value, max, label, tone = 'blue' }) => (
  <div className={`bar b-${tone}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
    <div style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
  </div>
)

export const Ring: React.FC<{ value: number; max: number; big: string; small: string; size?: number; className?: string }> = ({ value, max, big, small, size = 132, className = '' }) => {
  const r = 42
  const len = 2 * Math.PI * r
  return (
    <div className={`ring ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={r} />
        {value > 0 && <circle className="on" cx="50" cy="50" r={r} strokeDasharray={`${(len * value) / max} ${len}`} transform="rotate(-90 50 50)" />}
      </svg>
      <span>
        <b>{big}</b>
        <small>{small}</small>
      </span>
    </div>
  )
}

export const PageTitle: React.FC<{ kicker: string; children: React.ReactNode }> = ({ kicker, children }) => (
  <div>
    <p className="kicker">{kicker}</p>
    <h1>{children}</h1>
  </div>
)

const TILE: Partial<Record<Word['pos'], Tone>> = { 'danh từ': 'sky', 'động từ': 'coral', 'tính từ': 'yellow', 'số từ': 'green' }

/** Hình của từ; từ chưa có hình thì là ô màu ghi chữ, mỗi từ loại một màu */
export const WordPicture: React.FC<{ word: Word; eager?: boolean }> = ({ word, eager }) => {
  const src = wordImage(word.id)
  return src ? (
    <img className="pic" src={src} alt="" width={576} height={432} loading={eager ? 'eager' : 'lazy'} />
  ) : (
    <span className={`pic pic-text t-${TILE[word.pos] ?? 'purple'}`} aria-hidden="true">
      <span style={{ fontSize: `${Math.min(18, 120 / word.en.length)}cqw` }}>{word.en}</span>
    </span>
  )
}

export const StarButton: React.FC<{ word: Word }> = ({ word }) => {
  const { get, toggleStar } = useProgress()
  const on = !!get(word.id).starred
  return (
    <button type="button" className={`round star ${on ? 'on' : ''}`} aria-pressed={on} aria-label={`Gắn sao ${word.en}`} onClick={() => toggleStar(word.id)}>
      <Star size={20} fill={on ? 'currentColor' : 'none'} />
    </button>
  )
}

/** Chọn một trong vài mục */
export function Chips<T extends string | number>({ label, items, value, onChange }: {
  label: string
  items: { id: T; label: string; count?: number }[]
  value: T
  onChange: (id: T) => void
}) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {items.map((x) => (
        <button key={x.id} type="button" className="chip" aria-pressed={x.id === value} onClick={() => onChange(x.id)}>
          {x.label}
          {x.count !== undefined && <span>{x.count.toLocaleString('vi-VN')}</span>}
        </button>
      ))}
    </div>
  )
}

/** Màn tập trung: che thanh điều hướng, chỉ còn nút thoát và tiến độ */
export const Focus: React.FC<{ value: number; max: number; label: string; onExit: () => void; footer?: React.ReactNode; children: React.ReactNode }> = ({ value, max, label, onExit, footer, children }) => (
  <div className="focus">
    <header>
      <button type="button" className="round" onClick={onExit} aria-label="Thoát">
        <X size={20} />
      </button>
      <Bar value={value} max={max} tone="green" label="Tiến độ" />
      <b>{label}</b>
    </header>
    <div className="focus-body">{children}</div>
    {footer}
  </div>
)
