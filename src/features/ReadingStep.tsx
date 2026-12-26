import React, { useState } from 'react'
import { Eye, EyeOff, Mic, Play } from 'lucide-react'
import { Button, LinkButton } from '@/components/Button'
import { shuffle } from '@/services/quiz'
import { sfx } from '@/services/sound'
import { canSpeak, speak } from '@/services/speech'
import type { Reading } from '@/types'

export const ReadingStep: React.FC<{ reading: Reading; talkHref?: string; onFinish: (score: number) => void }> = ({ reading, talkHref, onFinish }) => {
  const [showVi, setShowVi] = useState(false)
  /** Các câu người học đã bấm để xem nghĩa */
  const [opened, setOpened] = useState<number[]>([])
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [checked, setChecked] = useState(false)
  const { lines } = reading
  const speakers = [...new Set(lines.map((l) => l.speaker).filter(Boolean))]
  // Xáo thứ tự lựa chọn để không đoán được theo vị trí
  const [questions] = useState(() =>
    reading.questions.map((q) => {
      const options = shuffle(q.options)
      return { ...q, options, answer: options.indexOf(q.options[q.answer]) }
    }),
  )
  const right = questions.filter((q, i) => answers[i] === q.answer).length

  return (
    <>
      <div className="row spread">
        <div><h2 className="reading-title" lang="en">{reading.title}</h2><p className="muted">{reading.titleVi}</p></div>
        <div className="row">
          {canSpeak && <Button onClick={() => speak(lines.map((l) => l.en).join(' '))}><Play size={18} aria-hidden /> Nghe cả bài</Button>}
          <Button variant="outline" aria-pressed={showVi} onClick={() => setShowVi(!showVi)}>
            {showVi ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />} {showVi ? 'Ẩn bản dịch' : 'Hiện bản dịch'}
          </Button>
        </div>
      </div>
      <div className="split">
        <div className="stack">
          <ul className="chat">
            {lines.map((l, i) => {
              const who = l.speaker ? speakers.indexOf(l.speaker) : 0
              return (
                <li key={l.en} className={who % 2 ? 'me' : ''}>
                  {l.speaker && <span className="face" aria-hidden="true">{l.speaker[0]}</span>}
                  <button
                    type="button"
                    onClick={() => {
                      speak(l.en)
                      setOpened(opened.includes(i) ? opened.filter((x) => x !== i) : [...opened, i])
                    }}
                  >
                    {l.speaker && <small lang="en">{l.speaker}</small>}
                    <span lang="en">{l.en}</span>
                    {(showVi || opened.includes(i)) && <span className="vi">{l.vi}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="muted">Bấm vào từng câu để nghe và xem nghĩa.</p>
          {talkHref && <LinkButton variant="outline" href={talkHref}><Mic size={18} aria-hidden /> Đóng vai hội thoại này</LinkButton>}
        </div>

        <section className="card questions">
          <h2>Trả lời câu hỏi</h2>
          {questions.map((q, i) => (
            <fieldset key={q.q} disabled={checked}>
              <legend lang="en">{i + 1}. {q.q}</legend>
              {q.options.map((o, j) => {
                const state = !checked ? '' : j === q.answer ? 'right' : j === answers[i] ? 'wrong' : 'dim'
                return (
                  <label key={o} className={`choice ${state}`} lang="en">
                    <input type="radio" name={`q${i}`} checked={answers[i] === j} onChange={() => setAnswers({ ...answers, [i]: j })} />
                    {o}
                  </label>
                )
              })}
            </fieldset>
          ))}
          {checked ? (
            <>
              <p role="status"><b>Đúng {right}/{questions.length} câu</b></p>
              <Button full onClick={() => onFinish(right / questions.length)}>Xem kết quả</Button>
            </>
          ) : (
            <Button
              full
              disabled={Object.keys(answers).length < questions.length}
              onClick={() => {
                setChecked(true)
                setShowVi(true)
                if (right === questions.length) sfx.correct()
                else sfx.wrong()
              }}
            >
              Kiểm tra
            </Button>
          )}
        </section>
      </div>
    </>
  )
}
