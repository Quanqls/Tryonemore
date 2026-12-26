import React from 'react'
import { Star } from 'lucide-react'
import { SpeakButton } from '@/components/SpeakButton'
import { useProgress } from '@/hooks/useProgress'
import { srsLabel } from '@/services/srs'
import type { Word } from '@/types'

/** Một từ: detail = kèm câu ví dụ và mẹo (trong bài học), không thì hiện mức độ nhớ (tra từ) */
export const WordRow: React.FC<{ word: Word; detail?: boolean }> = ({ word, detail }) => {
  const { get, toggleStar } = useProgress()
  const p = get(word.id)
  return (
    <li className="word">
      <SpeakButton text={word.en} />
      <div className="grow">
        <p>
          <b className="en" lang="en">{word.en}</b> <span className="ipa">/{word.ipa}/</span>
        </p>
        <p>{word.vi} <span className="muted">· {word.pos}{!detail && ` · ${srsLabel(p)}`}</span></p>
        {detail && (
          <>
            <p className="example"><span lang="en">{word.example.en}</span><span className="muted">{word.example.vi}</span></p>
            {word.tip && <p className="tip">{word.tip}</p>}
          </>
        )}
      </div>
      <button
        type="button"
        className={`icon-btn star ${p.starred ? 'on' : ''}`}
        aria-pressed={!!p.starred}
        aria-label={`Gắn sao ${word.en}`}
        onClick={() => toggleStar(word.id)}
      >
        <Star size={20} fill={p.starred ? 'currentColor' : 'none'} />
      </button>
    </li>
  )
}
