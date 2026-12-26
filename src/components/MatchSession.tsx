import React, { useState } from 'react'
import { Button } from '@/components/Button'
import { Focus, WordPicture } from '@/components/ui'
import { useProgress } from '@/hooks/useProgress'
import { wordImage } from '@/services/images'
import { shuffle } from '@/services/quiz'
import { sfx } from '@/services/sound'
import { speak } from '@/services/speech'
import type { Word } from '@/types'

const ROUND = 5

/** Ghép cặp: nối từ tiếng Anh với nghĩa và hình, mỗi vòng 5 cặp */
export const MatchSession: React.FC<{ words: Word[]; onFinish: (score: number) => void; onExit: () => void }> = ({ words, onFinish, onExit }) => {
  const { recordAnswer } = useProgress()
  const [rounds] = useState(() =>
    Array.from({ length: Math.ceil(words.length / ROUND) }, (_, i) => {
      const list = words.slice(i * ROUND, (i + 1) * ROUND)
      return { left: shuffle(list), right: shuffle(list) }
    }),
  )
  const [round, setRound] = useState(0)
  const [left, setLeft] = useState<string>()
  const [right, setRight] = useState<string>()
  const [matched, setMatched] = useState<string[]>([])
  const [missed, setMissed] = useState<string[]>([])
  const [bad, setBad] = useState(false)
  const now = rounds[round]
  const roundDone = now.left.every((w) => matched.includes(w.id))

  const choose = (l: string | undefined, r: string | undefined) => {
    setBad(false)
    if (!l || !r) {
      setLeft(l)
      setRight(r)
      return
    }
    setLeft(undefined)
    setRight(undefined)
    if (l === r) {
      sfx.correct()
      recordAnswer(l, !missed.includes(l))
      setMatched([...matched, l])
    } else {
      sfx.wrong()
      setBad(true)
      setMissed([...new Set([...missed, l, r])])
    }
  }

  const next = () => {
    if (round + 1 < rounds.length) return setRound(round + 1)
    sfx.complete()
    onFinish((words.length - missed.length) / words.length)
  }

  const cell = (w: Word, side: 'l' | 'r') => {
    const done = matched.includes(w.id)
    return (
      <button
        key={w.id}
        type="button"
        className={`option ${done ? 'right' : ''}`}
        disabled={done}
        aria-pressed={(side === 'l' ? left : right) === w.id}
        onClick={() => {
          if (side === 'l') {
            speak(w.en)
            choose(w.id === left ? undefined : w.id, right)
          } else choose(left, w.id === right ? undefined : w.id)
        }}
      >
        {side === 'l' ? <span lang="en">{w.en}</span> : <>{wordImage(w.id) && <WordPicture word={w} eager />}<span>{w.vi}</span></>}
      </button>
    )
  }

  return (
    <Focus value={matched.length} max={words.length} label={`${matched.length}/${words.length}`} onExit={onExit}>
      <p className="ask" role="status">{bad ? 'Chưa đúng cặp, thử lại nhé' : 'Chọn một từ, rồi chọn nghĩa của nó'}</p>
      <div className="match">
        <div>{now.left.map((w) => cell(w, 'l'))}</div>
        <div>{now.right.map((w) => cell(w, 'r'))}</div>
      </div>
      {roundDone && <div className="row center"><Button big autoFocus onClick={next}>{round + 1 < rounds.length ? 'Vòng tiếp' : 'Xem kết quả'}</Button></div>}
    </Focus>
  )
}
