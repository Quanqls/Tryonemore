import React, { useState } from 'react'
import { Headphones, Mic, Play } from 'lucide-react'
import { Tip } from '@/components/Biscuit'
import { Button, LinkButton } from '@/components/Button'
import { MemoryGems } from '@/components/MemoryGems'
import { Bars, Panel, Share } from '@/components/Panel'
import { QuizSession } from '@/components/QuizSession'
import { Result } from '@/components/Result'
import { Sky, SunNumber } from '@/components/Sky'
import { Focus, IconTile, Pill, WordPicture } from '@/components/ui'
import { useLevel } from '@/hooks/useLevel'
import { useProgress } from '@/hooks/useProgress'
import { WORDS, levelOf, lessonNumber, nextLesson, wordById } from '@/services/lessons'
import { wordImage } from '@/services/images'
import { reviewQuestions, type Question } from '@/services/quiz'
import { SCENES } from '@/services/scenes'
import { canSpeak } from '@/services/speech'
import { MASTER_BOX, SRS_MAX_BOX } from '@/services/srs'
import { TALK_PASS, daysUntil } from '@/services/stats'
import type { Word } from '@/types'

/** Mỗi lượt ôn tối đa 20 từ cho vừa sức */
const BATCH = 20
const PREVIEW = 6

const BUCKETS: { label: string; max: number }[] = [
  { label: 'Nay', max: 0 },
  { label: '1–3', max: 3 },
  { label: '4–7', max: 7 },
  { label: '8–14', max: 14 },
  { label: '15+', max: Infinity },
]

/** Không có gì để ôn thì gợi ý việc làm được ngay, thay vì để trang trống */
const Meanwhile: React.FC = () => {
  const { get, progress } = useProgress()
  const [level] = useLevel()
  const lesson = nextLesson(level, get)
  const scene = SCENES.find((s) => (progress.scores[s.id]?.real ?? 0) < TALK_PASS) ?? SCENES[0]
  return (
    <>
      <h2>Trong lúc chờ</h2>
      <div className="meanwhile">
        {lesson && (
          <a className="card next-lesson" href={`#/lessons/${lesson.id}`}>
            <span className="fan" aria-hidden="true">{lesson.words.filter((w) => wordImage(w.id)).slice(0, 3).map((w) => <WordPicture key={w.id} word={w} />)}</span>
            <span>
              <span className="muted">Cấp {levelOf(lesson)}, {lesson.words.length} từ mới</span>
              <b>Bài {lessonNumber(lesson)}: {lesson.title}</b>
            </span>
          </a>
        )}
        <a className="card" href={`#/talk/${scene.id}`}>
          <IconTile size={56}><Mic size={28} aria-hidden /></IconTile>
          <span><b>Tập nói: {scene.title}</b><span className="muted">{scene.scene}</span></span>
        </a>
        <a className="card" href="#/dictation">
          <IconTile size={56}><Headphones size={28} aria-hidden /></IconTile>
          <span><b>Nghe và chép chính tả</b><span className="muted">Nghe từng câu rồi gõ lại, sai chỗ nào tô chỗ đó.</span></span>
        </a>
      </div>
    </>
  )
}

export const ReviewPage: React.FC = () => {
  const { dueIds, get, xp } = useProgress()
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [before, setBefore] = useState(xp)
  const [score, setScore] = useState<number | null>(null)
  const [all, setAll] = useState(false)

  const start = () => {
    const words = dueIds.slice(0, BATCH).map(wordById).filter((w): w is Word => !!w)
    setBefore(xp)
    setScore(null)
    setQuestions(reviewQuestions(words, (id) => get(id).srs?.box ?? 0, WORDS, canSpeak))
  }
  const close = () => {
    setQuestions(null)
    setScore(null)
  }

  if (questions && score === null) return <QuizSession questions={questions} onFinish={setScore} onExit={close} />
  if (score !== null)
    return (
      <Focus value={1} max={1} label="Xong" onExit={close}>
        <Result
          title={dueIds.length ? 'Xong một lượt ôn!' : 'Hết từ cần ôn rồi!'}
          text={dueIds.length ? `Còn ${dueIds.length} từ nữa đến hạn.` : 'Từ nào nhớ đúng sẽ được hẹn lại xa hơn.'}
          score={score}
          xpBefore={before}
          onBack={{ onClick: close, label: 'Về Ôn tập' }}
          next={dueIds.length ? { onClick: start, label: 'Ôn tiếp' } : { href: '#/', label: 'Về Tổng quan' }}
        />
      </Focus>
    )

  const due = dueIds.map(wordById).filter((w): w is Word => !!w)
  const waits = WORDS.flatMap((w) => get(w.id).srs ?? []).map((s) => daysUntil(s.due))
  const stages: Word[][] = Array.from({ length: SRS_MAX_BOX }, () => [])
  for (const w of WORDS) {
    const box = get(w.id).srs?.box
    if (box) stages[box - 1].push(w)
  }
  for (const s of stages) s.sort((a, b) => get(a.id).srs!.due.localeCompare(get(b.id).srs!.due))
  const counts = BUCKETS.map((b, i) => waits.filter((d) => d <= b.max && (i === 0 || d > BUCKETS[i - 1].max)).length)
  const top = Math.max(...counts, 1)
  const week = Array.from({ length: 7 }, (_, i) => waits.filter((d) => d === i + 1).length)
  const late = waits.filter((d) => d < 0).length
  const mastered = stages.slice(MASTER_BOX - 1).reduce((n, s) => n + s.length, 0)

  return (
    <>
      <Sky
        planet="jupiter"
        title="Ôn đúng lúc sắp quên"
        sun={<SunNumber bottom="từ đến hạn">{due.length}</SunNumber>}
        foot={<MemoryGems stages={stages} />}
        aside={
          <Panel
            title="Lịch ôn"
            tiles={[
              { label: '7 ngày tới', value: week.reduce((a, b) => a + b, 0), unit: 'từ', chart: <Bars values={week} /> },
              { label: 'Trễ hẹn', tone: 'ember', value: late, unit: 'từ', note: late ? 'Ôn trước kẻo quên' : 'Bạn ôn đúng hẹn', onClick: due.length ? start : undefined },
              { label: 'Đang theo dõi', value: waits.length.toLocaleString('vi-VN'), unit: 'từ', chart: <Share value={waits.length} max={WORDS.length} />, href: '#/words' },
              { label: 'Đã thuộc', tone: 'aurora', value: mastered.toLocaleString('vi-VN'), unit: 'từ', note: `đúng ${MASTER_BOX} lần liền trở lên` },
            ]}
          />
        }
      >
        <p className="lead">{due.length ? `${due.length} từ đến hạn hôm nay${due.length > BATCH ? `, mỗi lượt ${BATCH} từ.` : `, khoảng ${Math.ceil(due.length / 4)} phút.`}` : waits.length ? 'Hôm nay chưa cần ôn. Từ bạn đã học sẽ quay lại đây khi sắp quên.' : 'Học bài đầu tiên, hôm sau từ sẽ quay lại đây.'}</p>
        <p>Từ mới là viên đá thô. Mỗi lần nhớ đúng là một lần mài, và mình hẹn xa hơn.</p>
        <div className="row">{due.length ? <Button variant="yellow" onClick={start}><Play size={18} aria-hidden /> Bắt đầu ôn</Button> : <LinkButton variant="yellow" href="#/lessons">Học bài mới</LinkButton>}</div>
      </Sky>
      {!due.length && <Meanwhile />}
      {waits.length > 0 && (
        <div className="split">
          <div className="stack">
            <div className="card-head"><h2>Từ cần ôn</h2><b>{due.length} từ</b></div>
            {due.length ? (
              <ul className="due-list">
                {(all ? due : due.slice(0, PREVIEW)).map((w) => {
                  const late = -daysUntil(get(w.id).srs!.due)
                  return (
                    <li key={w.id}>
                      <WordPicture word={w} />
                      <span className="grow"><b lang="en">{w.en}</b><span className="muted">{w.vi}</span></span>
                      <Pill tone={late ? 'coral' : 'gold'}>{late ? `Trễ ${late} ngày` : 'Hôm nay'}</Pill>
                    </li>
                  )
                })}
              </ul>
            ) : <p className="muted">Không còn từ nào đến hạn.</p>}
            {due.length > PREVIEW && !all && <Button variant="outline" full onClick={() => setAll(true)}>Xem thêm</Button>}
          </div>
          <div className="stack">
            <section className="card">
              <h2>Trí nhớ của bạn</h2>
              <p className="muted">{waits.length} từ, theo số ngày tới lần ôn sau</p>
              <ol className="columns">
                {BUCKETS.map((b, i) => (
                  <li key={b.label}><b>{counts[i]}</b><span style={{ height: `${(counts[i] / top) * 100}px` }} />{b.label}</li>
                ))}
              </ol>
            </section>
            <Tip>Trả lời đúng thì lần sau mình hỏi thưa hơn: 1, 3, 7, 14, 30 rồi 60 ngày.</Tip>
          </div>
        </div>
      )}
    </>
  )
}
