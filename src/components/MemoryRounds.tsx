import React from 'react'
import { SRS_INTERVALS } from '@/services/srs'

/** Một viên đạn, kéo cao theo khoảng cách ôn */
const Round: React.FC = () => (
  <svg viewBox="0 0 40 150" aria-hidden="true">
    <path fill="url(#round-tip)" d="M14.5 46V33C14.5 19 18 8 20 3c2 5 5.5 16 5.5 30v13z" />
    <path fill="url(#round-case)" d="M6.5 137 9 64l5-11v-9h12v9l5 11 2.5 73z" />
    <path fill="#5f430f" d="M9 137h22v4H9z" />
    <path fill="url(#round-case)" d="M6 141h28v7H6z" />
  </svg>
)

/**
 * Lịch ôn vẽ thành sáu viên đạn: nhớ đúng một lần thì từ lên viên kế, hẹn xa hơn.
 * counts[i] là số từ đang ở viên thứ i.
 */
export const MemoryRounds: React.FC<{ counts: number[] }> = ({ counts }) => (
  <div className="rounds">
    <svg width="0" height="0" aria-hidden="true">
      <linearGradient id="round-case"><stop offset="0" stopColor="#7b5414" /><stop offset=".3" stopColor="#ffe09a" /><stop offset=".62" stopColor="#cf9733" /><stop offset="1" stopColor="#6b4810" /></linearGradient>
      <linearGradient id="round-tip"><stop offset="0" stopColor="#8a3c17" /><stop offset=".35" stopColor="#ffb78a" /><stop offset=".7" stopColor="#c4622f" /><stop offset="1" stopColor="#70300f" /></linearGradient>
    </svg>
    <ol>
      {SRS_INTERVALS.slice(1).map((days, i) => (
        <li key={days} style={{ '--i': i } as React.CSSProperties}>
          {counts[i] > 0 && <b>{counts[i]} từ</b>}
          <Round />
          <span>{days} ngày</span>
        </li>
      ))}
    </ol>
    <p>Mỗi lần nhớ đúng, từ lên một viên và được hẹn xa hơn.</p>
  </div>
)
