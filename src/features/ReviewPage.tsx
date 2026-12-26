import React, { useState } from 'react'
import { Button, LinkButton } from '@/components/Button'
import { QuizSession } from '@/components/QuizSession'
import { useProgress } from '@/hooks/useProgress'
import { WORDS, wordById } from '@/services/lessons'
import { reviewQuestions, type Question } from '@/services/quiz'
import { canSpeak } from '@/services/speech'
import type { Word } from '@/types'

/** Mỗi lượt ôn tối đa 20 từ cho vừa sức */
const BATCH = 20

export const ReviewPage: React.FC = () => {
  const { dueIds, get } = useProgress()
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [score, setScore] = useState<number | null>(null)

  if (questions)
    return (
      <QuizSession
        questions={questions}
        onFinish={(s) => {
          setScore(s)
          setQuestions(null)
        }}
      />
    )

  const start = () => {
    const words = dueIds.slice(0, BATCH).map(wordById).filter((w): w is Word => !!w)
    setQuestions(reviewQuestions(words, (id) => get(id).srs?.box ?? 0, WORDS, canSpeak))
  }

  return (
    <>
      <h1>Ôn tập</h1>
      {score !== null && <p className="lead" role="status">Lượt vừa rồi: nhớ ngay {Math.round(score * 100)}% số từ.</p>}
      {dueIds.length ? (
        <>
          <p className="lead">{dueIds.length} từ đã đến lúc ôn. Từ nào nhớ đúng sẽ được hẹn lại xa hơn.</p>
          <Button onClick={start}>Ôn {Math.min(BATCH, dueIds.length)} từ</Button>
        </>
      ) : (
        <>
          <p className="lead">Không còn từ nào đến hạn. Từ bạn học hôm nay sẽ quay lại đây vào ngày mai.</p>
          <LinkButton href="#/lessons">Học bài mới</LinkButton>
        </>
      )}
    </>
  )
}
