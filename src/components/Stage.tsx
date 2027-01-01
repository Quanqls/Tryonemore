// Trang chủ trên máy tính: người lính đứng giữa, các ô kính vây quanh hiện lần lượt.
// Mọi con số đều là của người học.
import React from 'react'
import { ArrowRight, ArrowUpRight, Headphones, Mic, Play, RotateCcw } from 'lucide-react'
import { useLevel } from '@/hooks/useLevel'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { useProgress } from '@/hooks/useProgress'
import { LEVELS, lessonStats, nextLesson } from '@/services/lessons'
import { SCENES } from '@/services/scenes'
import { dayKey, isLearned } from '@/services/srs'
import { TALK_PASS, recentDays } from '@/services/stats'

const num = (n: number) => n.toLocaleString('vi-VN')

const Gauge: React.FC<{ done: number; goal: number }> = ({ done, goal }) => {
  const share = Math.min(1, done / goal)
  const a = Math.PI * (1 - share)
  return (
    <section className="card gauge">
      <p className="cap-line"><span>Mục tiêu hôm nay</span><span>{goal} lượt</span></p>
      <svg viewBox="0 0 240 112" aria-hidden="true">
        <path className="track" d="M52 104a68 68 0 0 1 136 0" />
        <path className="ticks" d="M42 104a78 78 0 0 1 156 0" />
        <path className="arc" d="M52 104a68 68 0 0 1 136 0" pathLength="100" style={{ '--to': share * 100 } as React.CSSProperties} />
        <circle cx={120 + 68 * Math.cos(a)} cy={104 - 68 * Math.sin(a)} r="4.5" />
      </svg>
      <p className="gauge-value"><b>{done}</b> lượt</p>
      <p className="muted">{done >= goal ? 'Đạt mục tiêu rồi, giỏi lắm' : `Còn ${goal - done} lượt là đạt mục tiêu`}</p>
    </section>
  )
}

export const StageLeft: React.FC = () => {
  const { get, todayCount, dueIds } = useProgress()
  const [goal] = useLocalStorage('tom_goal', 30)
  const [level] = useLevel()
  const current = nextLesson(level, get)
  const modes = [
    { href: current ? `#/lessons/${current.id}` : '#/lessons', label: 'Học', Icon: Play },
    { href: '#/review', label: dueIds.length ? `Ôn ${dueIds.length}` : 'Ôn', Icon: RotateCcw },
    { href: '#/talk', label: 'Nói', Icon: Mic },
    { href: '#/dictation', label: 'Nghe', Icon: Headphones },
  ]
  return (
    <div className="stage-left">
      <Gauge done={todayCount} goal={goal} />
      <nav className="modes-round" aria-label="Vào học nhanh">
        {modes.map(({ href, label, Icon }) => <a key={href} href={href}><Icon size={18} aria-hidden /><span>{label}</span></a>)}
      </nav>
      <section className="card level-bars">
        <h2>Sáu cấp <a className="link" href="#/lessons">Giáo trình</a></h2>
        {LEVELS.map((v) => {
          const done = v.lessons.filter((l) => lessonStats(l, get).done).length
          return (
            <p key={v.level}>
              <span>{v.level}</span>
              <span className="bar" role="progressbar" aria-label={`Cấp ${v.level}`} aria-valuemin={0} aria-valuemax={v.lessons.length} aria-valuenow={done}><div style={{ width: `${(done / v.lessons.length) * 100}%` }} /></span>
              <b>{done}/{v.lessons.length}</b>
            </p>
          )
        })}
      </section>
    </div>
  )
}

const WAVE = 'M0 20q10-14 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0'

export const StageRight: React.FC = () => {
  const { progress, dueIds, todayCount } = useProgress()
  const days = recentDays(91)
  const set = new Set(progress.studyDays)
  const words = Object.values(progress.words)
  const right = words.reduce((n, w) => n + (w.correct ?? 0), 0)
  const all = right + words.reduce((n, w) => n + (w.wrong ?? 0), 0)
  const scene = SCENES.find((s) => (progress.scores[s.id]?.real ?? 0) < TALK_PASS)
  return (
    <div className="stage-right">
      <section className="card panel">
        <h2>Tiến độ học <a className="go" href="#/progress" aria-label="Xem tiến trình học"><ArrowUpRight size={16} /></a></h2>
        <div>
          <a className="stat-tile" href="#/progress">
            <span>91 ngày qua</span>
            <span className="stat-heat" aria-hidden="true">{days.map((d) => <i key={d} className={set.has(d) ? 'on' : ''} />)}</span>
            <b>{days.filter((d) => set.has(d)).length}<small>ngày</small></b>
          </a>
          <a className="stat-tile sun" href="#/review">
            <span>Cần ôn</span>
            <b>{dueIds.length}<small>từ</small></b>
            <em>{dueIds.length ? `Khoảng ${Math.ceil(dueIds.length / 4)} phút` : 'Hôm nay chưa cần'}</em>
          </a>
          <a className="stat-tile" href="#/practice">
            <span>Hôm nay</span>
            <svg viewBox="0 0 120 40" aria-hidden="true"><path className="pulse" pathLength="1" d={todayCount ? 'M0 26h26l5-7 5 7h8l5-22 6 32 4-10h18l5-9 5 9h33' : 'M0 26h120'} /></svg>
            <b>{num(todayCount)}<small>lượt</small></b>
          </a>
          <a className="stat-tile sea" href="#/badges">
            <span>Trả lời đúng</span>
            <b>{all ? Math.round((right / all) * 100) : '–'}<small>%</small></b>
            <em>{all ? `${num(right)}/${num(all)} lượt` : 'Chưa trả lời lượt nào'}</em>
          </a>
        </div>
      </section>
      <a className="card talk-dark" href={scene ? `#/talk/${scene.id}` : '#/talk'}>
        <b>{scene ? `Tập nói: ${scene.title}` : 'Bạn nói được mọi tình huống rồi'}</b>
        <svg viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true"><path className="wave-line" d={WAVE} /></svg>
        <span>{scene ? scene.scene : 'Thử Phản xạ nhanh để giữ nhịp nhé.'}</span>
        <em>Nói ngay <ArrowRight size={14} aria-hidden /></em>
      </a>
    </div>
  )
}

export const StageBottom: React.FC = () => {
  const { progress, streak, get } = useProgress()
  const studied = progress.studyDays.includes(dayKey())
  const learned = Object.values(progress.words).filter(isLearned).length
  const done = LEVELS.flatMap((v) => v.lessons).filter((l) => lessonStats(l, get).done).length
  return (
    <div className="stage-bottom">
      <a className="mini rose" href="#/progress"><span>Chuỗi ngày</span><b>{streak}</b><em>{studied ? 'Đã giữ hôm nay' : 'Chưa học hôm nay'}</em></a>
      <a className="mini blue" href="#/words"><span>Từ đã nhớ</span><b>{num(learned)}</b><em>trong kho từ</em></a>
      <a className="mini teal" href="#/lessons"><span>Bài đã xong</span><b>{num(done)}</b><em>từ A1 đến C2</em></a>
    </div>
  )
}
