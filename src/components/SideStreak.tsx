import React, { useEffect, useRef, useSyncExternalStore } from 'react'
import { KillCard, type KillCardHandle } from '@/components/KillCard'
import { useProgress } from '@/hooks/useProgress'
import { dayKey } from '@/services/srs'

// Cùng mốc với lúc thanh bên chuyển xuống đáy màn hình điện thoại
const wide = window.matchMedia('(min-width: 861px)')
const watchWide = (fn: () => void) => {
  wide.addEventListener('change', fn)
  return () => wide.removeEventListener('change', fn)
}

/** Thẻ chuỗi ngày, co giãn theo chỗ còn trống. Bấm để bắn lại chuỗi, kéo để xoay thẻ */
const Card: React.FC<{ home: boolean }> = ({ home }) => {
  const { streak, progress } = useProgress()
  const studied = progress.studyDays.includes(dayKey())
  const card = useRef<KillCardHandle>(null)
  const scene = useRef<HTMLSpanElement>(null)
  const from = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const el = scene.current!
    const watch = new ResizeObserver(([{ contentRect: r }]) => el.style.setProperty('--fit', `${Math.min(1, r.width / 205, r.height / 296)}`))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const note = !streak ? 'Học một bài để mở chuỗi'
    : !studied ? 'Học một bài để giữ chuỗi'
    : streak < 5 ? `Còn ${5 - streak} ngày nữa là Ace`
    : 'Ace! Giữ vững nhé'

  return (
    <div className={`side-streak ${home ? 'home-streak' : ''}`}>
      <button
        type="button"
        aria-label={`${streak ? `Chuỗi ${streak} ngày` : 'Chưa có chuỗi'}. ${note}. Bấm để xem lại hiệu ứng`}
        onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY } }}
        onClick={(e) => {
          // Vừa kéo xoay thẻ thì không tính là bấm. Bấm bằng bàn phím có detail là 0
          if (e.detail && Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) > 6) return
          card.current?.play()
        }}
      >
        <span ref={scene} className="side-scene"><KillCard ref={card} streak={streak} mini /></span>
        <span className="side-streak-text">
          <b>{streak ? `Chuỗi ${streak}\u00a0ngày` : 'Chưa có chuỗi'}</b>
          <span>{note}</span>
        </span>
      </button>
    </div>
  )
}

/** Máy tính: nằm cuối thanh bên. Điện thoại không có thanh bên nên thẻ nằm ở trang chủ (`home`) */
export const SideStreak: React.FC<{ home?: boolean }> = ({ home = false }) =>
  useSyncExternalStore(watchWide, () => wide.matches) !== home ? <Card home={home} /> : null
