import React, { useEffect, useRef, useState } from 'react'
import { Volume2 } from 'lucide-react'
import { Button } from '@/components/Button'
import { SpeakButton } from '@/components/SpeakButton'
import { useProgress } from '@/hooks/useProgress'
import type { Question } from '@/services/quiz'
import { sfx } from '@/services/sound'
import { speak } from '@/services/speech'
import { isSameEn } from '@/services/textCheck'

interface Props {
  questions: Question[]
  /** score: tỉ lệ câu đúng ngay lần đầu (0..1) */
  onFinish: (score: number) => void
}

const ASK: Record<Question['kind'], string> = {
  'en-vi': 'Từ này nghĩa là gì?',
  'vi-en': 'Tiếng Anh là từ nào?',
  listen: 'Bạn nghe thấy từ nào?',
  type: 'Gõ từ tiếng Anh',
}

/** Gợi ý chữ đầu để phân biệt các từ gần nghĩa: wake up → w___ u_ */
const mask = (en: string) => en.replace(/\S+/g, (w) => w[0] + '_'.repeat(w.length - 1))

/** Phiên hỏi đáp dùng chung cho Luyện tập và Ôn tập. Câu sai được hỏi lại ở cuối phiên. */
export const QuizSession: React.FC<Props> = ({ questions, onFinish }) => {
  const { recordAnswer } = useProgress()
  const [queue, setQueue] = useState(questions)
  const [index, setIndex] = useState(0)
  const [firstTry, setFirstTry] = useState(0)
  const [typed, setTyped] = useState('')
  /** Kết quả câu hiện tại; null = chưa trả lời */
  const [result, setResult] = useState<{ ok: boolean; chosen?: string } | null>(null)
  const nextRef = useRef<HTMLButtonElement>(null)

  const { word, kind, options } = queue[index]

  useEffect(() => {
    if (kind === 'listen') speak(word.en)
  }, [index, kind, word])
  // Chuyển focus sang nút Tiếp để Enter đi tiếp được ngay
  useEffect(() => {
    if (result) nextRef.current?.focus()
  }, [result])

  const answer = (ok: boolean, chosen?: string) => {
    if (result) return
    setResult({ ok, chosen })
    recordAnswer(word.id, ok)
    if (ok) {
      sfx.correct()
      if (index < questions.length) setFirstTry((n) => n + 1)
    } else {
      sfx.wrong()
      setQueue((q) => [...q, q[index]])
    }
    if (kind !== 'listen') speak(word.en)
  }

  // Phím 1–4 chọn đáp án
  useEffect(() => {
    if (result || !options.length) return
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
      const o = options[Number(e.key) - 1]
      if (o) answer(o.id === word.id, o.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const next = () => {
    if (index + 1 >= queue.length) {
      sfx.complete()
      onFinish(firstTry / questions.length)
      return
    }
    setIndex(index + 1)
    setResult(null)
    setTyped('')
  }

  return (
    <section className="drill">
      <progress value={index + (result ? 1 : 0)} max={queue.length} aria-label="Tiến độ phiên" />
      <p className="muted">{index >= questions.length ? 'Hỏi lại câu đã sai' : ASK[kind]}</p>
      {kind === 'listen' ? (
        <button type="button" className="listen-big" onClick={() => speak(word.en)} aria-label="Nghe lại">
          <Volume2 size={40} />
        </button>
      ) : (
        <h2 className="prompt">{kind === 'en-vi' ? word.en : word.vi}</h2>
      )}

      {kind === 'type' ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (typed.trim()) answer(isSameEn(typed, word.en))
          }}
        >
          <p className="hint">
            {word.pos} · <span className="mask">{mask(word.en)}</span>
          </p>
          <input
            key={index}
            className="field"
            autoFocus
            value={typed}
            readOnly={!!result}
            onChange={(e) => setTyped(e.target.value)}
            aria-label="Từ tiếng Anh"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          {!result && (
            <div className="row">
              <Button type="submit" disabled={!typed.trim()}>Kiểm tra</Button>
              <Button variant="outline" onClick={() => answer(false)}>Không nhớ</Button>
            </div>
          )}
        </form>
      ) : (
        <div className="options">
          {options.map((o, i) => {
            const state = !result ? '' : o.id === word.id ? 'right' : o.id === result.chosen ? 'wrong' : 'dim'
            return (
              <button key={o.id} type="button" className={`option ${state}`} disabled={!!result} onClick={() => answer(o.id === word.id, o.id)}>
                <kbd>{i + 1}</kbd>
                {kind === 'en-vi' ? o.vi : o.en}
              </button>
            )
          })}
        </div>
      )}

      {result && (
        <div className={`feedback ${result.ok ? 'ok' : 'bad'}`} role="status">
          <strong>{result.ok ? 'Chính xác' : 'Chưa đúng'}</strong>
          <p className="answer">
            <b>{word.en}</b> <span className="ipa">/{word.ipa}/</span> {word.vi} <SpeakButton text={word.en} />
          </p>
          <p>{word.example.en}</p>
          <p className="muted">{word.example.vi}</p>
          <Button ref={nextRef} onClick={next}>Tiếp</Button>
        </div>
      )}
    </section>
  )
}
