import React, { useLayoutEffect, useRef, useState } from 'react'
import { BookOpen, Check, FileText, GraduationCap, Headphones, PencilLine, Puzzle } from 'lucide-react'
import { LinkButton } from '@/components/Button'
import { Result } from '@/components/Result'
import { SentenceDrill } from '@/components/SentenceDrill'
import { Sky, SunNumber } from '@/components/Sky'
import { Focus } from '@/components/ui'
import { DrillStep } from '@/features/DrillStep'
import { GrammarStep } from '@/features/GrammarStep'
import { ReadingStep } from '@/features/ReadingStep'
import { WordsStep } from '@/features/WordsStep'
import { useProgress } from '@/hooks/useProgress'
import { LEVELS, LESSON_PASS, lessonNumber, lessonStats, levelOf } from '@/services/lessons'
import { canRolePlay } from '@/services/scenes'
import { canSpeak } from '@/services/speech'
import type { Lesson, ScoreId, StepId } from '@/types'

const STEPS: { id: StepId; label: string; Icon: typeof BookOpen }[] = [
  { id: 'words', label: 'Học từ', Icon: BookOpen },
  { id: 'grammar', label: 'Ngữ pháp', Icon: GraduationCap },
  { id: 'practice', label: 'Luyện tập', Icon: Puzzle },
  { id: 'writing', label: 'Viết câu', Icon: PencilLine },
  { id: 'reading', label: 'Bài đọc', Icon: FileText },
  // Nghe chép cần giọng đọc của trình duyệt
  ...(canSpeak ? [{ id: 'dictation' as const, label: 'Nghe chép', Icon: Headphones }] : []),
]

export interface NextLink {
  href: string
  label: string
}

export const LessonPage: React.FC<{ lesson: Lesson; step?: string }> = ({ lesson, step }) => {
  const { progress, get, setScore } = useProgress()
  const index = Math.max(0, STEPS.findIndex((s) => s.id === step))
  const current = STEPS[index].id
  const scores = progress.scores[lesson.id] ?? {}
  const stats = lessonStats(lesson, get)

  // Điện thoại: hàng bước dài hơn màn hình thì kéo bước đang học vào giữa
  const steps = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const row = steps.current!
    const on = row.querySelector('[aria-current]')!.getBoundingClientRect()
    const box = row.getBoundingClientRect()
    row.scrollLeft += on.left + on.width / 2 - box.left - box.width / 2
  }, [current])

  const level = levelOf(lesson)
  const siblings = LEVELS.find((v) => v.level === level)!.lessons
  const follow = siblings[siblings.indexOf(lesson) + 1]
  const after = STEPS[index + 1]
  const nextLesson: NextLink = follow
    ? { href: `#/lessons/${follow.id}`, label: `Bài ${lessonNumber(follow)}: ${follow.title}` }
    : { href: '#/', label: 'Về Tổng quan' }
  const next: NextLink = after ? { href: `#/lessons/${lesson.id}/${after.id}`, label: `Sang ${after.label}` } : nextLesson

  const save = (id: ScoreId) => (score: number) => setScore(lesson.id, id, score)
  const doneButton = (
    <LinkButton big href={next.href} onClick={() => setScore(lesson.id, current, 1)}>{next.label}</LinkButton>
  )
  // Bước cuối: nói rõ cả bài đã xong chưa
  const last = !after
  const missing = Math.ceil(stats.total * LESSON_PASS) - stats.learned

  return (
    <>
      <Sky
        planet="mercury"
        slim
        back={{ href: '#/lessons', label: 'Về Giáo trình' }}
        note={`${level}, ${lesson.unit}`}
        title={`Bài ${lessonNumber(lesson)}: ${lesson.title}`}
        ring={{ value: STEPS.filter((s) => scores[s.id] !== undefined).length, max: STEPS.length, label: 'Số bước đã làm' }}
        sun={<SunNumber top="Bước">{index + 1}/{STEPS.length}</SunNumber>}
        foot={
          <nav ref={steps} className="steps" aria-label="Các bước của bài">
            {STEPS.map(({ id, label, Icon }) => {
              const done = scores[id] !== undefined
              return (
                <a key={id} className={done ? 'done' : ''} href={`#/lessons/${lesson.id}/${id}`} aria-current={id === current ? 'step' : undefined}>
                  {done ? <Check size={18} aria-label="Đã làm" /> : <Icon size={18} aria-hidden />}
                  {label}
                </a>
              )
            })}
          </nav>
        }
      />

      {current === 'words' && <WordsStep lesson={lesson} done={doneButton} />}
      {current === 'grammar' && <GrammarStep grammar={lesson.grammar} done={doneButton} />}
      {current === 'practice' && <DrillStep lesson={lesson} next={next} />}
      {current === 'writing' && <WritingStep lesson={lesson} next={next} />}
      {current === 'reading' && (
        <Repeatable key={current} onFinish={save('reading')} next={next} lesson={last ? lesson : undefined} missing={missing}>
          {(done) => <ReadingStep reading={lesson.reading} talkHref={canRolePlay(lesson) ? `#/talk/${lesson.id}` : undefined} onFinish={done} />}
        </Repeatable>
      )}
      {current === 'dictation' && (
        <Repeatable key={current} onFinish={save('dictation')} next={next} lesson={last ? lesson : undefined} missing={missing}>
          {(done) => <SentenceDrill mode="dictate" items={lesson.reading.lines} onFinish={done} />}
        </Repeatable>
      )}
    </>
  )
}

/** Viết câu gồm hai phần: ghép câu cho quen rồi tự dịch. Phần dịch xong thì tính là xong bước. */
const WritingStep: React.FC<{ lesson: Lesson; next: NextLink }> = ({ lesson, next }) => {
  const { progress, setScore } = useProgress()
  const scores = progress.scores[lesson.id] ?? {}
  const [part, setPart] = useState<'build' | 'writing'>(scores.build === undefined ? 'build' : 'writing')
  const parts = [
    { id: 'build' as const, label: 'Ghép câu' },
    { id: 'writing' as const, label: 'Dịch câu' },
  ]
  return (
    <>
      <div className="subtabs" role="group" aria-label="Phần của bước Viết câu">
        {parts.map(({ id, label }, i) => (
          <button key={id} type="button" aria-pressed={id === part} onClick={() => setPart(id)}>
            <span className="num">{i + 1}</span>
            <span><b>{label}</b><small>{scores[id] !== undefined ? `Tốt nhất ${Math.round(scores[id] * 100)}%` : id === part ? 'Đang làm' : 'Chưa làm'}</small></span>
          </button>
        ))}
      </div>
      <Repeatable
        key={part}
        onFinish={(s) => setScore(lesson.id, part, s)}
        next={part === 'build' ? { onClick: () => setPart('writing'), label: 'Sang Dịch câu' } : next}
      >
        {(done) => <SentenceDrill mode={part === 'build' ? 'build' : 'translate'} items={lesson.writing} onFinish={done} />}
      </Repeatable>
    </>
  )
}

/** Bài làm có điểm: làm xong hiện kết quả, cho làm lại hoặc đi tiếp. Có `lesson` = đây là bước cuối của bài. */
const Repeatable: React.FC<{
  children: (done: (score: number) => void) => React.ReactNode
  onFinish: (score: number) => void
  next: NextLink | { onClick: () => void; label: string }
  lesson?: Lesson
  missing?: number
}> = ({ children, onFinish, next, lesson, missing = 0 }) => {
  const { xp, get } = useProgress()
  const [before, setBefore] = useState(xp)
  const [score, setScore] = useState<number | null>(null)
  if (score === null)
    return children((s) => {
      onFinish(s)
      setScore(s)
    })
  const again = () => {
    setBefore(xp)
    setScore(null)
  }
  if (lesson && missing <= 0) {
    const s = lessonStats(lesson, get)
    return (
      <Focus value={1} max={1} label="Xong" onExit={() => { window.location.hash = '#/lessons' }}>
        <Result confetti title={`Xong bài ${lessonNumber(lesson)} rồi!`} text={<>Bạn đã nhớ {s.learned} trong {s.total} từ của bài <b>{lesson.title}</b>.</>} score={score} xpBefore={before} words={s} next={next} onAgain={again} />
      </Focus>
    )
  }
  return (
    <Result
      title={score >= 0.8 ? 'Làm tốt lắm!' : 'Cố thêm chút nữa nhé'}
      text={lesson ? `Nhớ thêm ${missing} từ nữa là xong bài.` : score >= 0.8 ? 'Sang phần tiếp theo thôi.' : 'Làm lại một lượt nữa sẽ nhớ chắc hơn.'}
      score={score}
      xpBefore={before}
      next={lesson ? { href: `#/lessons/${lesson.id}/practice`, label: 'Luyện thêm từ' } : next}
      onAgain={again}
    />
  )
}
