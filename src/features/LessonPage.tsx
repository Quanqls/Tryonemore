import React, { useState } from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import { Button, LinkButton } from '@/components/Button'
import { QuizSession } from '@/components/QuizSession'
import { SentenceDrill } from '@/components/SentenceDrill'
import { SpeakButton } from '@/components/SpeakButton'
import { ReadingStep } from '@/features/ReadingStep'
import { WordRow } from '@/components/WordRow'
import { useProgress } from '@/hooks/useProgress'
import { LESSONS, WORDS } from '@/services/lessons'
import { lessonQuestions } from '@/services/quiz'
import { canSpeak } from '@/services/speech'
import type { Lesson, StepId } from '@/types'

const STEPS: { id: StepId; label: string }[] = [
  { id: 'words', label: 'Từ vựng' },
  { id: 'grammar', label: 'Ngữ pháp' },
  { id: 'practice', label: 'Luyện tập' },
  { id: 'writing', label: 'Viết câu' },
  { id: 'reading', label: 'Bài đọc' },
  // Nghe chép cần giọng đọc của trình duyệt
  ...(canSpeak ? [{ id: 'dictation' as const, label: 'Nghe chép' }] : []),
]

export const LessonPage: React.FC<{ lesson: Lesson; step?: string }> = ({ lesson, step }) => {
  const { progress, setScore } = useProgress()
  const index = Math.max(0, STEPS.findIndex((s) => s.id === step))
  const current = STEPS[index].id
  const scores = progress.scores[lesson.id] ?? {}

  const after = STEPS[index + 1]
  const nextLesson = LESSONS[LESSONS.indexOf(lesson) + 1]
  const nextLink = after
    ? { href: `#/lessons/${lesson.id}/${after.id}`, label: `Sang ${after.label}` }
    : nextLesson
      ? { href: `#/lessons/${nextLesson.id}`, label: `Bài tiếp: ${nextLesson.title}` }
      : { href: '#/', label: 'Về trang Hôm nay' }

  const finish = (score: number) => setScore(lesson.id, current, score)
  const readDone = (
    <LinkButton href={nextLink.href} onClick={() => finish(1)}>{nextLink.label}</LinkButton>
  )

  return (
    <>
      <a className="link back" href="#/lessons"><ArrowLeft size={18} aria-hidden /> Bài học</a>
      <h1>{lesson.title}</h1>
      <p className="lead" lang="en">{lesson.titleEn}</p>
      <nav className="steps" aria-label="Các bước của bài">
        {STEPS.map((s) => (
          <a key={s.id} href={`#/lessons/${lesson.id}/${s.id}`} aria-current={s.id === current ? 'step' : undefined}>
            {scores[s.id] !== undefined && <Check size={16} aria-label="Đã làm" />}
            {s.label}
          </a>
        ))}
      </nav>

      {current === 'words' && (
        <>
          <ul className="words">{lesson.words.map((w) => <WordRow key={w.id} word={w} detail />)}</ul>
          {readDone}
        </>
      )}
      {current === 'grammar' && (
        <>
          {lesson.grammar.map((g) => (
            <section key={g.pattern} className="grammar">
              <h2 lang="en">{g.pattern}</h2>
              <p className="meaning">{g.meaning}</p>
              <p>{g.explain}</p>
              <ul>
                {g.examples.map((e) => (
                  <li key={e.en}>
                    <SpeakButton text={e.en} />
                    <span><b lang="en">{e.en}</b><span className="muted">{e.vi}</span></span>
                  </li>
                ))}
              </ul>
              {g.note && <p className="tip">{g.note}</p>}
            </section>
          ))}
          {readDone}
        </>
      )}
      {current === 'practice' && (
        <Repeatable key={current} onFinish={finish} nextLink={nextLink}>
          {(done) => <Practice lesson={lesson} onFinish={done} />}
        </Repeatable>
      )}
      {current === 'writing' && (
        <Repeatable key={current} onFinish={finish} nextLink={nextLink}>
          {(done) => <SentenceDrill mode="translate" items={lesson.writing} onFinish={done} />}
        </Repeatable>
      )}
      {current === 'reading' && (
        <Repeatable key={current} onFinish={finish} nextLink={nextLink}>
          {(done) => <ReadingStep reading={lesson.reading} onFinish={done} />}
        </Repeatable>
      )}
      {current === 'dictation' && (
        <Repeatable key={current} onFinish={finish} nextLink={nextLink}>
          {(done) => <SentenceDrill mode="dictate" items={lesson.reading.lines} onFinish={done} />}
        </Repeatable>
      )}
    </>
  )
}

const Practice: React.FC<{ lesson: Lesson; onFinish: (score: number) => void }> = ({ lesson, onFinish }) => {
  const [questions] = useState(() => lessonQuestions(lesson.words, WORDS, canSpeak))
  return <QuizSession questions={questions} onFinish={onFinish} />
}

/** Bài làm có điểm: làm xong hiện kết quả, cho làm lại hoặc đi tiếp */
const Repeatable: React.FC<{
  children: (done: (score: number) => void) => React.ReactNode
  onFinish: (score: number) => void
  nextLink: { href: string; label: string }
}> = ({ children, onFinish, nextLink }) => {
  const [score, setScore] = useState<number | null>(null)
  if (score === null)
    return children((s) => {
      onFinish(s)
      setScore(s)
    })
  return (
    <section className="result" role="status">
      <p className="big">{Math.round(score * 100)}%</p>
      <p>{score >= 0.8 ? 'Làm tốt lắm.' : 'Làm lại một lượt nữa sẽ nhớ chắc hơn.'}</p>
      <div className="row">
        <LinkButton href={nextLink.href}>{nextLink.label}</LinkButton>
        <Button variant="outline" onClick={() => setScore(null)}>Làm lại</Button>
      </div>
    </section>
  )
}
