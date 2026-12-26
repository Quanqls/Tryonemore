import React, { useState } from 'react'
import { Button } from '@/components/Button'
import { SpeakButton } from '@/components/SpeakButton'
import { shuffle } from '@/services/quiz'
import { sfx } from '@/services/sound'
import type { Reading } from '@/types'

export const ReadingStep: React.FC<{ reading: Reading; onFinish: (score: number) => void }> = ({ reading, onFinish }) => {
  const [showVi, setShowVi] = useState(false)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [checked, setChecked] = useState(false)
  const { lines } = reading
  // Xáo thứ tự lựa chọn để không đoán được theo vị trí
  const [questions] = useState(() =>
    reading.questions.map((q) => {
      const options = shuffle(q.options)
      return { ...q, options, answer: options.indexOf(q.options[q.answer]) }
    }),
  )
  const right = questions.filter((q, i) => answers[i] === q.answer).length

  return (
    <div className="reading">
      <article>
        <div className="row spread">
          <h2 lang="en">{reading.title}</h2>
          <SpeakButton text={lines.map((l) => l.en).join(' ')} />
          <button type="button" className="link" aria-pressed={showVi} onClick={() => setShowVi(!showVi)}>
            {showVi ? 'Ẩn bản dịch' : 'Hiện bản dịch'}
          </button>
        </div>
        {showVi && <p className="muted">{reading.titleVi}</p>}
        <ul className="lines">
          {lines.map((l) => (
            <li key={l.en}>
              <SpeakButton text={l.en} size={18} />
              <span lang="en">
                {l.speaker && <b>{l.speaker}: </b>}
                {l.en}
                {showVi && <span className="muted" lang="vi">{l.vi}</span>}
              </span>
            </li>
          ))}
        </ul>
      </article>

      <section>
        {questions.map((q, i) => (
          <fieldset key={q.q} disabled={checked}>
            <legend lang="en">{i + 1}. {q.q}</legend>
            {q.options.map((o, j) => {
              const state = !checked ? '' : j === q.answer ? 'right' : j === answers[i] ? 'wrong' : 'dim'
              return (
                <label key={o} className={`option ${state}`} lang="en">
                  <input
                    type="radio"
                    name={`q${i}`}
                    checked={answers[i] === j}
                    onChange={() => setAnswers({ ...answers, [i]: j })}
                  />
                  {o}
                </label>
              )
            })}
          </fieldset>
        ))}
        {checked ? (
          <div className="row">
            <p role="status"><b>Đúng {right}/{questions.length} câu</b></p>
            <Button onClick={() => onFinish(right / questions.length)}>Xong</Button>
          </div>
        ) : (
          <Button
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
  )
}
