import React from 'react'
import { RefreshCw } from 'lucide-react'

/** Nút lật thẻ: thanh sapphire có gió chạy bên trong, lá bài nhỏ tự lật để gợi việc sắp làm */
export const FlipButton: React.FC<{ label: string; down: boolean; onClick: () => void }> = ({ label, down, onClick }) => (
  <button type="button" className={`flip-btn${down ? ' down' : ''}`} onClick={onClick}>
    <svg className="flip-wind" viewBox="0 0 320 84" preserveAspectRatio="none" aria-hidden>
      <path pathLength="100" strokeWidth="1.4" d="M -10 22 C 60 8, 120 36, 200 20 S 300 12, 330 24" />
      <path pathLength="100" strokeWidth="2.2" d="M -10 60 C 70 74, 150 44, 230 64 S 300 66, 330 54" />
      <path pathLength="100" strokeWidth="0.9" d="M -10 44 C 80 30, 140 60, 220 40 S 300 38, 330 42" />
    </svg>
    <span className="flip-mini" aria-hidden>
      <i>?</i>
      <i>A</i>
    </span>
    <span className="flip-word">{label}</span>
    <span className="flip-knob" aria-hidden>
      <RefreshCw size={22} strokeWidth={2.4} />
    </span>
  </button>
)
