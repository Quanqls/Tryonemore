import React, { useState } from 'react'
import { BedDouble, BriefcaseBusiness, CalendarDays, Check, Coffee, Hand, HeartPulse, House, LifeBuoy, MapPin, MessagesSquare, Mic, Plane, Play, Shirt, Sun, Utensils, type LucideIcon } from 'lucide-react'
import { Tip } from '@/components/Biscuit'
import { Button } from '@/components/Button'
import { Result } from '@/components/Result'
import { RoleSession } from '@/components/TalkSession'
import { Bar, Chips, Focus, IconTile, PageTitle } from '@/components/ui'
import { useProgress } from '@/hooks/useProgress'
import { LEVELS, levelOf, lessonNumber } from '@/services/lessons'
import { LESSON_TALKS, QUICK_ID, SCENES, quickLines, type TalkLine } from '@/services/scenes'
import { TALK_PASS } from '@/services/stats'
import type { TalkId } from '@/types'

// eslint-disable-next-line react/only-export-components
export const SCENE_ICONS: Record<string, LucideIcon> = {
  life: LifeBuoy, wave: Hand, coffee: Coffee, map: MapPin, shirt: Shirt, home: House, calendar: CalendarDays, food: Utensils,
  bed: BedDouble, plane: Plane, health: HeartPulse, sun: Sun, work: BriefcaseBusiness, chat: MessagesSquare,
}
const TONES = ['sky', 'yellow', 'coral', 'green', 'purple'] as const
const STAGES: TalkId[] = ['say', 'read', 'recall', 'real']
const QUICK_COUNT = 6

export const TalkPage: React.FC = () => {
  const { progress, xp, setScore } = useProgress()
  const [level, setLevel] = useState('all')
  const [more, setMore] = useState(false)
  const [run, setRun] = useState<{ lines: TalkLine[]; before: number; score?: number } | null>(null)
  const scores = (id: string) => progress.scores[id] ?? {}

  const start = () => setRun({ lines: quickLines(QUICK_COUNT), before: xp })
  if (run) {
    const exit = () => setRun(null)
    if (run.score === undefined)
      return (
        <RoleSession
          lines={run.lines}
          them="Cam"
          mode="real"
          onExit={exit}
          onFinish={(score) => {
            setScore(QUICK_ID, 'real', score)
            setRun({ ...run, score })
          }}
        />
      )
    return (
      <Focus value={1} max={1} label="Xong" onExit={exit}>
        <Result title={run.score >= 0.8 ? 'Phản xạ tốt lắm!' : 'Nói nhiều sẽ nhanh thôi'} text={`Bạn vừa trả lời ${QUICK_COUNT} câu mà không nhìn chữ.`} score={run.score} xpBefore={run.before} onBack={{ onClick: exit, label: 'Về Giao tiếp' }} next={{ onClick: start, label: 'Lượt nữa' }} />
      </Focus>
    )
  }

  const inLevel = (v: string) => level === 'all' || v === level
  const talks = LESSON_TALKS.filter((l) => inLevel(levelOf(l)))
  const spoken = SCENES.filter((s) => (scores(s.id).real ?? 0) >= TALK_PASS).length
  return (
    <>
      <PageTitle kicker="Giao tiếp">Nói được ngay khi cần</PageTitle>
      <section className="talk-hero">
        <div className="grow">
          <h2>Phản xạ nhanh</h2>
          <p>Cam hỏi {QUICK_COUNT} câu, bạn nghe và trả lời theo ý mình. Khoảng 3 phút.</p>
          <Button variant="yellow" big onClick={start}><Mic size={20} aria-hidden /> Bắt đầu nói</Button>
        </div>
        <div className="talk-demo" aria-hidden="true">
          <p lang="en">What do you do on weekends?</p>
          <span className="voice">{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ '--i': i, '--h': 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)) } as React.CSSProperties} />)}</span>
          <p lang="en">I usually play football.</p>
        </div>
      </section>
      <div className="card-head"><h2>Tình huống thật</h2><b>Nói được {spoken}/{SCENES.length}</b></div>
      <Chips label="Cấp" value={level} onChange={setLevel} items={[{ id: 'all', label: 'Tất cả' }, ...LEVELS.map((v) => ({ id: v.level, label: v.level }))]} />
      <ul className="scenes">
        {SCENES.map((s, i) => {
          if (!inLevel(s.level)) return null
          const Icon = SCENE_ICONS[s.icon]
          const done = STAGES.filter((x) => scores(s.id)[x] !== undefined).length
          const ok = (scores(s.id).real ?? 0) >= TALK_PASS
          return (
            <li key={s.id}>
              <a className="card" href={`#/talk/${s.id}`}>
                <IconTile tone={ok ? 'green' : TONES[i % TONES.length]} size={56}>{ok ? <Check size={28} aria-label="Đã nói được" /> : <Icon size={28} aria-hidden />}</IconTile>
                <span className="grow"><b>{s.title}</b><span className="muted" lang="en">{s.titleEn}</span></span>
                <span className="scene-foot"><small>{s.level}</small><Bar value={done} max={STAGES.length} label={`Đã làm ${done}/${STAGES.length} chặng`} tone="green" /></span>
              </a>
            </li>
          )
        })}
      </ul>
      <Tip>Nói sai vẫn hơn không nói. Nghe chưa kịp thì cứ nói “Can you say that again?”, đối phương sẽ nói lại chậm hơn.</Tip>
      {talks.length > 0 && (
        <>
          <div className="card-head"><h2>Đóng vai hội thoại trong bài học</h2><b>{talks.length} hội thoại</b></div>
          <ul className="talks">
            {(more ? talks : talks.slice(0, 6)).map((l) => (
              <li key={l.id}>
                <a href={`#/talk/${l.id}`}>
                  <span className="grow"><b lang="en">{l.reading.title}</b><span className="muted">{levelOf(l)} · Bài {lessonNumber(l)}: {l.title}</span></span>
                  <span className={`lesson-go ${scores(l.id).real !== undefined ? 'got-it' : ''}`}>{scores(l.id).real !== undefined ? <Check size={18} aria-label="Đã nói" /> : <Play size={16} aria-hidden />}</span>
                </a>
              </li>
            ))}
          </ul>
          {talks.length > 6 && !more && <Button variant="outline" full onClick={() => setMore(true)}>Xem cả {talks.length} hội thoại</Button>}
        </>
      )}
      <p className="muted small">Khi bạn bấm mic, trình duyệt gửi giọng nói tới dịch vụ nhận giọng của hãng (Google, Apple hoặc Microsoft) để đổi thành chữ. TryOneMore không lưu giọng nói của bạn.</p>
    </>
  )
}
