import React, { useState } from 'react'
import { Check, Headphones, Keyboard, Layers, ListChecks } from 'lucide-react'
import { Tip } from '@/components/Biscuit'
import { Button, LinkButton } from '@/components/Button'
import { FlashSession } from '@/components/FlashSession'
import { QuizSession } from '@/components/QuizSession'
import { Result } from '@/components/Result'
import { SpeakButton } from '@/components/SpeakButton'
import { Focus, IconTile, Pill, Ring } from '@/components/ui'
import type { NextLink } from '@/features/LessonPage'
import { useProgress } from '@/hooks/useProgress'
import { hasClearImage } from '@/services/images'
import { LESSON_PASS, WORDS, lessonStats } from '@/services/lessons'
import { shuffle, wayQuestions, type Question } from '@/services/quiz'
import { canSpeak } from '@/services/speech'
import type { Lesson, Word } from '@/types'

type Mode = 'flash' | 'pick' | 'listen' | 'type'
const MODES: { id: Mode; label: string; text: string; Icon: typeof Layers }[] = [
  { id: 'flash', label: 'Lật thẻ', text: 'Xem từ, đoán nghĩa rồi lật kiểm tra', Icon: Layers },
  { id: 'pick', label: 'Chọn đáp án', text: 'Nhìn từ, chọn hình hoặc nghĩa đúng', Icon: ListChecks },
  ...(canSpeak ? [{ id: 'listen' as const, label: 'Nghe và chọn', text: 'Không nhìn chữ, chỉ nghe', Icon: Headphones }] : []),
  { id: 'type', label: 'Gõ từ', text: 'Nhìn nghĩa, tự gõ tiếng Anh', Icon: Keyboard },
]

type Run = { mode: Mode; words: Word[]; questions: Question[]; before: number; score?: number }

export const DrillStep: React.FC<{ lesson: Lesson; next: NextLink }> = ({ lesson, next }) => {
  const { progress, get, xp, setScore } = useProgress()
  const [run, setRun] = useState<Run | null>(null)
  const scores = progress.scores[lesson.id] ?? {}
  const { learned, total, done } = lessonStats(lesson, get)
  const need = Math.ceil(total * LESSON_PASS)

  const start = (mode: Mode) =>
    setRun({ mode, before: xp, words: shuffle(lesson.words), questions: mode === 'flash' ? [] : wayQuestions(mode, lesson.words, WORDS, hasClearImage, canSpeak) })
  const finish = (score: number) => {
    if (!run) return
    setScore(lesson.id, run.mode, score)
    // Lật thẻ là tự chấm nên không tính điểm cho bước này
    if (run.mode !== 'flash') setScore(lesson.id, 'practice', score)
    setRun({ ...run, score })
  }
  const exit = () => setRun(null)
  const suggested = MODES.find((m) => scores[m.id] === undefined)?.id

  if (run) {
    const following = MODES[MODES.findIndex((m) => m.id === run.mode) + 1]
    return run.score !== undefined ? (
      <Focus value={1} max={1} label="Xong" onExit={exit}>
        <Result
          title={run.score >= 0.8 ? 'Làm tốt lắm!' : 'Cố thêm chút nữa nhé'}
          text={run.mode === 'flash' ? 'Lật thẻ để làm quen. Làm các cách sau để máy ghi nhận từ đã nhớ.' : done ? 'Bạn đã nhớ đủ từ của bài này.' : `Nhớ thêm ${need - learned} từ nữa là xong bài.`}
          score={run.mode === 'flash' ? undefined : run.score}
          words={{ learned, total }}
          xpBefore={run.before}
          onBack={{ onClick: exit, label: 'Về bài' }}
          next={following ? { onClick: () => start(following.id), label: following.label } : next}
        />
      </Focus>
    ) : run.mode === 'flash' ? (
      <FlashSession words={run.words} onFinish={finish} onExit={exit} />
    ) : (
      <QuizSession key={run.mode} questions={run.questions} onFinish={finish} onExit={exit} />
    )
  }

  const hard = lesson.words.filter((w) => (get(w.id).wrong ?? 0) >= 2)
  return (
    <>
      <section className="card remembered">
        <Ring value={learned} max={total} big={`${learned}`} small={`/${total} từ`} size={120} className="green" />
        <div className="grow">
          <div className="row spread">
            <h2>Đã nhớ {learned}/{total} từ</h2>
            <Pill tone={done ? 'green' : 'yellow'}>{done ? 'Đã đủ để xong bài' : `Còn ${need - learned} từ nữa là xong bài`}</Pill>
          </div>
          <div className="goal-bar">
            <div style={{ width: `${(learned / total) * 100}%` }} />
            <span style={{ left: `${(need / total) * 100}%` }}><b>{need} từ</b></span>
          </div>
        </div>
      </section>
      <div className="split">
        <ol className="modes">
          {MODES.map(({ id, label, text, Icon }, i) => {
            const s = scores[id]
            const on = id === suggested
            return (
              <li key={id} className={`card ${on ? 'on' : ''}`}>
                <IconTile tone={s !== undefined ? 'green' : on ? 'sky' : 'plain'} size={56}><Icon size={26} /></IconTile>
                <span className="grow"><b>{i + 1}. {label}</b><span className="muted">{text}</span></span>
                {s !== undefined && <Pill tone="green"><Check size={16} aria-hidden /> {id === 'flash' ? 'Đã làm' : `Tốt nhất ${Math.round(s * 100)}%`}</Pill>}
                <Button variant={on ? 'primary' : 'outline'} onClick={() => start(id)} aria-label={`${s !== undefined ? 'Làm lại' : 'Bắt đầu'} ${label}`}>{s !== undefined ? 'Làm lại' : 'Bắt đầu'}</Button>
              </li>
            )
          })}
        </ol>
        <div className="stack">
          <section className="card">
            <h2>Từ hay sai</h2>
            <p className="muted">Sai từ 2 lần trở lên sẽ hiện ở đây.</p>
            <ul className="hard-words">
              {hard.map((w) => (
                <li key={w.id}><SpeakButton text={w.en} /><span className="grow"><b lang="en">{w.en}</b><span className="muted">{w.vi}</span></span><Pill tone="coral">sai {get(w.id).wrong} lần</Pill></li>
              ))}
            </ul>
          </section>
          <Tip mood="hello">Mỗi cách khó hơn một chút. Làm lần lượt từ trên xuống là nhớ lâu nhất.</Tip>
          {scores.practice !== undefined && <LinkButton big full href={next.href}>{next.label}</LinkButton>}
        </div>
      </div>
    </>
  )
}
