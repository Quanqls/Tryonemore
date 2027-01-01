import React from 'react'

/** Nút bấm kiểu nút phóng hạt nhân: đế kim loại, vạch cảnh báo, mũ đỏ lún xuống khi bấm */
export const LaunchButton: React.FC<{ label: string; down: boolean; onClick: () => void }> = ({ label, down, onClick }) => (
  <div className="launch">
    <span className="launch-hazard" aria-hidden />
    <button type="button" className={`launch-btn${down ? ' down' : ''}`} onClick={onClick}>
      <span className="launch-cap">{label}</span>
    </button>
    <span className="launch-hazard" aria-hidden />
  </div>
)
