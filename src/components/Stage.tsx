// Trang chủ trên máy tính: người lính đứng giữa, các ô kính vây quanh hiện lần lượt.
// Mọi con số đều là của người học.
import React from 'react'
import { ArrowRight, Headphones, Mic, Play, RotateCcw } from 'lucide-react'
import { Dots, Panel, Pulse } from '@/components/Panel'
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

/** Bốn lối vào học nhanh: nút tròn quanh người lính */
export const Modes: React.FC = () => {
  const { get, dueIds } = useProgress()
  const [level] = useLevel()
  const current = nextLesson(level, get)
  const modes = [
    { href: current ? `#/lessons/${current.id}` : '#/lessons', label: 'Học', Icon: Play },
    { href: '#/review', label: dueIds.length ? `Ôn ${dueIds.length}` : 'Ôn', Icon: RotateCcw },
    { href: '#/talk', label: 'Nói', Icon: Mic },
    { href: '#/dictation', label: 'Nghe', Icon: Headphones },
  ]
  return (
    <nav className="modes-round" aria-label="Vào học nhanh">
      {modes.map(({ href, label, Icon }) => <a key={href} href={href}><Icon size={18} aria-hidden /><span>{label}</span></a>)}
    </nav>
  )
}

export const StageLeft: React.FC = () => {
  const { get, todayCount } = useProgress()
  const [goal] = useLocalStorage('tom_goal', 30)
  return (
    <div className="stage-left">
      <Gauge done={todayCount} goal={goal} />
      <Modes />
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
      <Panel
        title="Tiến độ học"
        go={{ href: '#/progress', label: 'Xem tiến trình học' }}
        tiles={[
          { label: '91 ngày qua', value: days.filter((d) => set.has(d)).length, unit: 'ngày', chart: <Dots on={days.map((d) => set.has(d))} />, href: '#/progress' },
          { label: 'Cần ôn', tone: 'ember', value: num(dueIds.length), unit: 'từ', note: dueIds.length ? `Khoảng ${Math.ceil(dueIds.length / 4)} phút` : 'Hôm nay chưa cần', href: '#/review' },
          { label: 'Hôm nay', value: num(todayCount), unit: 'lượt', chart: <Pulse live={todayCount > 0} />, href: '#/practice' },
          { label: 'Trả lời đúng', tone: 'aurora', value: all ? Math.round((right / all) * 100) : '–', unit: '%', note: all ? `${num(right)}/${num(all)} lượt` : 'Chưa trả lời lượt nào', href: '#/badges' },
        ]}
      />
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
      <a className="mini nebula" href="#/progress"><span>Chuỗi ngày</span><b>{streak}</b><em>{studied ? 'Đã giữ hôm nay' : 'Chưa học hôm nay'}</em></a>
      <a className="mini ocean" href="#/words"><span>Từ đã nhớ</span><b>{num(learned)}</b><em>trong kho từ</em></a>
      <a className="mini aurora" href="#/lessons"><span>Bài đã xong</span><b>{num(done)}</b><em>từ A1 đến C2</em></a>
    </div>
  )
}
