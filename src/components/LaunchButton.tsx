import React from 'react'

/** Nút phóng hạt nhân: vành vàng, vòng titan khía, mặt hồng ngọc khắc dấu phóng xạ, biển tên đá đen */
export const LaunchButton: React.FC<{ label: string; down: boolean; onClick: () => void }> = ({ label, down, onClick }) => (
  <button type="button" className={`launch-btn${down ? ' down' : ''}`} onClick={onClick}>
    <span className="launch-dial" aria-hidden>
      <span className="launch-cap">
        <svg viewBox="-50 -50 100 100">
          <circle r="7" />
          {[0, 120, 240].map((turn) => (
            <path key={turn} transform={`rotate(${turn})`} d="M -6 -10.4 L -17 -29.4 A 34 34 0 0 1 17 -29.4 L 6 -10.4 A 12 12 0 0 0 -6 -10.4 Z" />
          ))}
        </svg>
      </span>
    </span>
    <span className="launch-plate">{label}</span>
  </button>
)
