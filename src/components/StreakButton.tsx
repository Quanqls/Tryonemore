import React, { useRef, useState } from 'react'
import { Flame, X } from 'lucide-react'
import { KillCard } from '@/components/KillCard'
import { useProgress } from '@/hooks/useProgress'
import { dayKey } from '@/services/srs'

/** Ô chuỗi ngày ở đầu trang, bấm vào thì mở thẻ 3D */
export const StreakButton: React.FC = () => {
  const { streak, progress } = useProgress()
  const ref = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const studied = progress.studyDays.includes(dayKey())
  return (
    <>
      <button type="button" className="stat streak" aria-label={`Chuỗi ${streak} ngày, xem thẻ`} onClick={() => { setOpen(true); ref.current?.showModal() }}>
        <Flame size={18} aria-hidden /> {streak}<span> ngày</span>
      </button>
      <dialog ref={ref} className="dialog" data-theme="dark" aria-label="Chuỗi ngày học" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <div className="dialog-in">
          <div className="dialog-head">
            <h2>Chuỗi ngày học</h2>
            <button type="button" className="round" aria-label="Đóng" onClick={() => ref.current?.close()}><X size={18} /></button>
          </div>
          {open && <KillCard streak={streak} />}
          <p className="muted">
            {!streak ? 'Học một bài hôm nay để bắt đầu chuỗi.' : studied ? `Hôm nay đã học. ${streak < 5 ? `Còn ${5 - streak} ngày nữa là Ace.` : 'Giữ vững phong độ!'}` : 'Hôm nay chưa học. Làm một bài để giữ chuỗi.'}
          </p>
          <p className="muted">Còn {10 - (streak % 10)} ngày nữa thì vụ nổ sau lưng đặc vụ ở trang chủ rực thêm một bậc.</p>
        </div>
      </dialog>
    </>
  )
}
