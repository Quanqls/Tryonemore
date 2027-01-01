import React from 'react'
import back from '@/assets/cards/back.webp'
import front from '@/assets/cards/front.webp'

/** Nút lật là một lá bài 3D: đang úp mặt sau, bấm vào thì lật sang con át bích. `label` chỉ để trình đọc màn hình đọc. */
export const FlipButton: React.FC<{ label: string; down: boolean; onClick: () => void }> = ({ label, down, onClick }) => (
  <button type="button" className={`flip-btn${down ? ' down' : ''}`} onClick={onClick} aria-label={label}>
    <span className="flip-float">
      <span className="flip-deck">
        <img src={back} alt="" draggable={false} />
        <img src={front} alt="" draggable={false} />
      </span>
    </span>
  </button>
)
