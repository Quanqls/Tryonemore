import React from 'react'
import mascot from '@/assets/mascot.jpg'
import cs2Icon from '@/assets/cs2-icon.jpg'

export type Mood = 'hello' | 'happy' | 'oops' | 'think' | 'sleep'

/** Cam, chiến binh nhí áo cam - linh vật của TryOneMore. Chỉ để trang trí nên trình đọc màn hình bỏ qua, trừ khi có `label`. */
export const Biscuit: React.FC<{ mood?: Mood; size?: number; label?: string; className?: string }> = ({ mood = 'hello', size = 120, label = '', className = '' }) => (
  <img className={`biscuit mood-${mood} ${className}`} src={mascot} width={size} height={Math.round(size * 1.5)} style={{ width: size, height: 'auto' }} alt={label} />
)

export const Tip: React.FC<{ mood?: Mood; title?: string; children: React.ReactNode }> = ({ mood = 'think', title = 'Cam mách', children }) => (
  <aside className="tip-card">
    <Biscuit mood={mood} size={72} />
    <div>
      <b>{title}</b>
      <div>{children}</div>
    </div>
  </aside>
)

/** Biểu tượng CS2 là avatar/huy hiệu của app */
export const Logo: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <>
    <img className="logo-mark" src={cs2Icon} width={size} height={size} alt="" />
    <span className="logo-text">
      Try<span>One</span>More
    </span>
  </>
)
