import React from 'react'
import hello from '@/assets/biscuit/hello.svg'
import happy from '@/assets/biscuit/happy.svg'
import oops from '@/assets/biscuit/oops.svg'
import think from '@/assets/biscuit/think.svg'
import sleep from '@/assets/biscuit/sleep.svg'

export type Mood = 'hello' | 'happy' | 'oops' | 'think' | 'sleep'
const SRC: Record<Mood, string> = { hello, happy, oops, think, sleep }

/** Biscuit, chú corgi linh vật. Chỉ để trang trí nên trình đọc màn hình bỏ qua, trừ khi có `label`. */
export const Biscuit: React.FC<{ mood?: Mood; size?: number; label?: string; className?: string }> = ({ mood = 'hello', size = 120, label = '', className = '' }) => (
  <img className={`biscuit ${className}`} src={SRC[mood]} width={size} height={size} alt={label} />
)

export const Tip: React.FC<{ mood?: Mood; title?: string; children: React.ReactNode }> = ({ mood = 'think', title = 'Biscuit mách', children }) => (
  <aside className="tip-card">
    <Biscuit mood={mood} size={72} />
    <div>
      <b>{title}</b>
      <div>{children}</div>
    </div>
  </aside>
)

export const Logo: React.FC<{ size?: number }> = ({ size = 44 }) => (
  <>
    <img src="/favicon.svg" width={size} height={size} alt="" />
    <span className="logo-text">
      Try<span>One</span>More
    </span>
  </>
)
