import React, { useEffect, useState } from 'react'
import { Volume2 } from 'lucide-react'
import { Button } from '@/components/Button'
import { Feedback } from '@/components/Feedback'
import { SpeakButton } from '@/components/SpeakButton'
import { Focus, WordPicture } from '@/components/ui'
import { useProgress } from '@/hooks/useProgress'
import { wordImage } from '@/services/images'
import { WORDS } from '@/services/lessons'
import type { Question } from '@/services/quiz'
import { sfx } from '@/services/sound'
import { speak } from '@/services/speech'
import { XP_ANSWER } from '@/services/stats'
import { isSameEn } from '@/services/textCheck'

interface Props {
  questions: Question[]
  /** score: tỉ lệ câu đúng ngay lần đầu (0..1) */
  onFinish: (score: number) => void
  onExit: () => void
}

const ASK: Record<Question['kind'], string> = {
  'en-vi': 'Từ này nghĩa là gì?',
  'vi-en': 'Tiếng Anh là từ nào?',
  listen: 'Bạn nghe thấy từ nào?',
  picture: 'Chọn hình đúng với từ',
  type: 'Gõ từ tiếng Anh có nghĩa là',
}

/** Gợi ý chữ đầu để phân biệt các từ gần nghĩa: wake up → w___ u_ */
const mask = (en: string) => en.replace(/\S+/g, (w) => w[0] + '_'.repeat(w.length - 1))

/** Phiên hỏi đáp dùng chung cho Luyện tập, Tự luyện và Ôn tập. Câu sai được hỏi lại ở cuối phiên. */
export const QuizSession: React.FC<Props> = ({ questions, onFinish, onExit }) => {
  const { recordAnswer } = useProgress()
  const [queue, setQueue] = useState(questions)
  const [index, setIndex] = useState(0)
  const [firstTry, setFirstTry] = useState(0)
  const [combo, setCombo] = useState(0)
  const [typed, setTyped] = useState('')
  /** Kết quả câu hiện tại; null = chưa trả lời */
  const [result, setResult] = useState<{ ok: boolean; chosen?: string } | null>(null)

  const { word, kind, options } = queue[index]

  useEffect(() => {
    if (kind === 'listen' || kind === 'picture') speak(word.en)
  }, [index, kind, word])

  const answer = (ok: boolean, chosen?: string) => {
    if (result) return
    setResult({ ok, chosen })
    recordAnswer(word.id, ok)
    if (ok) {
      sfx.correct(combo + 1)
      setCombo(combo + 1)
      if (index < questions.length) setFirstTry((n) => n + 1)
    } else {
      sfx.wrong()
      setCombo(0)
      setQueue((q) => [...q, q[index]])
    }
    if (kind === 'en-vi' || kind === 'vi-en' || kind === 'type') speak(word.en)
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

  // Người học chọn hoặc gõ nhầm sang một từ khác có trong app thì nói rõ từ đó nghĩa là gì
  const mixedUp = result && !result.ok
    ? WORDS.find((w) => (kind === 'type' ? isSameEn(typed, w.en) : w.id === result.chosen))
    : undefined

  return (
    <Focus
      value={index + (result ? 1 : 0)}
      max={queue.length}
      label={`${index + 1}/${queue.length}`}
      onExit={onExit}
      footer={
        result && (
          <Feedback key={index} ok={result.ok} title={result.ok ? (combo > 2 ? `${combo} câu đúng liền!` : 'Chính xác!') : 'Chưa đúng'} onNext={next}>
            <p>
              {mixedUp && <><b lang="en">{mixedUp.en}</b> là {mixedUp.vi}. </>}
              <b lang="en">{word.en}</b> <span className="ipa">/{word.ipa}/</span> là <b>{word.vi}</b>.
              {result.ok ? ` +${XP_ANSWER} XP` : ' Lát nữa mình hỏi lại nhé.'}
            </p>
            {word.example && <p className="verdict-ex"><span lang="en">{word.example.en}</span> {word.example.vi}</p>}
          </Feedback>
        )
      }
    >
      <p className="ask">{index >= questions.length ? `Hỏi lại câu đã sai · ${ASK[kind]}` : ASK[kind]}</p>

      {kind === 'listen' ? (
        <button type="button" className="listen-big" onClick={() => speak(word.en)} aria-label="Nghe lại">
          <Volume2 size={40} />
        </button>
      ) : kind === 'type' ? (
        <div className="type-prompt">
          {wordImage(word.id) && <WordPicture word={word} eager />}
          <div>
            <h1 className="prompt">{word.vi}</h1>
            <p className="muted">{word.pos} · <span className="mask">{mask(word.en)}</span></p>
          </div>
        </div>
      ) : (
        <div className="row">
          <h1 className="prompt" lang={kind === 'vi-en' ? undefined : 'en'}>{kind === 'vi-en' ? word.vi : word.en}</h1>
          {kind !== 'vi-en' && <><span className="ipa big">/{word.ipa}/</span><SpeakButton text={word.en} solid /></>}
        </div>
      )}

      {kind === 'type' ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (typed.trim()) answer(isSameEn(typed, word.en))
          }}
        >
          <label className="label" htmlFor="typed">Câu trả lời của bạn</label>
          <input
            key={index}
            id="typed"
            className={`field ${result ? (result.ok ? 'ok' : 'bad') : ''}`}
            autoFocus
            value={typed}
            readOnly={!!result}
            onChange={(e) => setTyped(e.target.value)}
            lang="en"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          {!result && (
            <div className="row spread">
              <Button variant="outline" onClick={() => answer(false)}>Không nhớ</Button>
              <Button type="submit" big disabled={!typed.trim()}>Kiểm tra</Button>
            </div>
          )}
        </form>
      ) : (
        <div className={kind === 'picture' ? 'pictures' : 'options'}>
          {options.map((o, i) => {
            const state = !result ? '' : o.id === word.id ? 'right' : o.id === result.chosen ? 'wrong' : 'dim'
            return (
              <button
                key={o.id}
                type="button"
                className={`option ${state}`}
                disabled={!!result}
                onClick={() => answer(o.id === word.id, o.id)}
                aria-label={kind === 'picture' ? `Hình ${i + 1}: ${o.vi}` : undefined}
              >
                <kbd>{i + 1}</kbd>
                {kind === 'picture' ? <WordPicture word={o} eager /> : kind === 'en-vi' ? o.vi : <span lang="en">{o.en}</span>}
              </button>
            )
          })}
        </div>
      )}
    </Focus>
  )
}
