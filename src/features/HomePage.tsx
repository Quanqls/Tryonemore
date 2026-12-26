import React from 'react'
import { Flame } from 'lucide-react'
import { LinkButton } from '@/components/Button'
import { useLevel } from '@/hooks/useLevel'
import { useProgress } from '@/hooks/useProgress'
import { WORDS, levelOf, nextLesson } from '@/services/lessons'
import { isLearned } from '@/services/srs'

const DAILY_GOAL = 30

export const HomePage: React.FC = () => {
  const { get, streak, todayCount, dueIds } = useProgress()
  const [level] = useLevel()
  const current = nextLesson(level, get)
  const learned = WORDS.filter((w) => isLearned(get(w.id))).length
  const started = learned > 0 || dueIds.length > 0

  return (
    <>
      <section className="hero">
        <div>
          <p className="muted">
            {current ? `${started ? 'Học tiếp' : 'Bắt đầu từ đây'} · ${levelOf(current)}` : 'Bạn đã học hết các bài hiện có'}
          </p>
          <h1 lang="en">{current?.titleEn ?? 'Well done!'}</h1>
          <p className="lead">
            {current
              ? `${current.title}: ${current.words.length} từ mới, ngữ pháp, viết câu, bài đọc và nghe chép.`
              : 'Ôn lại mỗi ngày để nhớ lâu.'}
          </p>
          <div className="row">
            {current && <LinkButton href={`#/lessons/${current.id}`}>Vào bài</LinkButton>}
            {dueIds.length > 0 && (
              <LinkButton variant={current ? 'outline' : 'primary'} href="#/review">Ôn {dueIds.length} từ đến hạn</LinkButton>
            )}
          </div>
        </div>
        {current && (
          <ul className="hero-words" lang="en" aria-hidden>
            {current.words.slice(0, 4).map((w) => (
              <li key={w.id}>
                <b>{w.en}</b> <span className="ipa">/{w.ipa}/</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="today" aria-label="Hôm nay">
        <div>
          <h2>{Math.min(todayCount, DAILY_GOAL)}/{DAILY_GOAL} lượt trả lời hôm nay</h2>
          <progress value={Math.min(todayCount, DAILY_GOAL)} max={DAILY_GOAL} aria-label="Mục tiêu hôm nay" />
        </div>
        <p>
          <Flame size={22} aria-hidden /> {streak > 0 ? `${streak} ngày liên tiếp` : 'Học hôm nay để bắt đầu chuỗi ngày'}
        </p>
        <p>Đã học {learned}/{WORDS.length} từ</p>
      </section>
    </>
  )
}
