import React from 'react'
import { ArrowRight, CalendarDays, Check, ClipboardList, Layers, Lock, Mic, Target } from 'lucide-react'
import { Blast } from '@/components/Blast'
import { LinkButton } from '@/components/Button'
import { InstallCard } from '@/components/Install'
import { SideStreak } from '@/components/SideStreak'
import { Soldier } from '@/components/Soldier'
import { BADGE_ICONS, BADGE_TONES } from '@/components/badges'
import { Bar, IconTile, Pill, Ring } from '@/components/ui'
import { useBadges } from '@/hooks/useBadges'
import { useLevel } from '@/hooks/useLevel'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { useProgress } from '@/hooks/useProgress'
import { LEVELS, levelOf, lessonNumber, lessonStats, nextLesson, wordById } from '@/services/lessons'
import { dayKey, isLearned } from '@/services/srs'
import { SCENES } from '@/services/scenes'
import { TALK_PASS, recentDays } from '@/services/stats'

const GOALS = [10, 20, 30, 50]

const greeting = (h = new Date().getHours()) => (h < 11 ? 'Chào buổi sáng!' : h < 13 ? 'Chào buổi trưa!' : h < 18 ? 'Chào buổi chiều!' : 'Chào buổi tối!')

const todayName = () => new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' })

export const HomePage: React.FC = () => {
  return (
    <>
      <div>
        <p className="kicker cap">{todayName()}</p>
        <h1>{greeting()}</h1>
      </div>
      <InstallCard />
      <Hero />
      <SideStreak home />
      <TalkCard />
      <div className="grid-3">
        <Missions />
        <DueCard />
        <Heatmap />
      </div>
      <div className="split">
        <Path />
        <RecentBadges />
      </div>
    </>
  )
}

const Hero: React.FC = () => {
  const { get, streak } = useProgress()
  const [level] = useLevel()
  const current = nextLesson(level, get)
  const shown = LEVELS.find((v) => v.level === (current ? levelOf(current) : level))!
  const done = shown.lessons.filter((l) => lessonStats(l, get).done).length
  const left = current?.words.filter((w) => !isLearned(get(w.id))) ?? []
  const fresh = left.length === current?.words.length
  return (
    <section className="hero">
      <span className="hero-sky" aria-hidden="true">
        <svg viewBox="0 0 1000 300" preserveAspectRatio="none">
          <path d="M470 300C620 268 700 214 822 196s140 10 178 4" />
          <path d="M540 300c96-22 168-76 262-84s150 22 198 14" />
          <path d="M430 300c150-12 250-60 372-66s150 30 198 26v40z" />
        </svg>
      </span>
      <span className="hero-sky"><Blast streak={streak} /></span>
      <span className="hero-aa" aria-hidden="true">Wan</span>
      <Ring value={done} max={shown.lessons.length} big={`${Math.round((done / shown.lessons.length) * 100)}%`} small={`${done}/${shown.lessons.length} bài`} className="on-blue" />
      <div className="hero-text">
        <p>{current ? `${shown.level} · ${current.unit}` : `Bạn đã xong mọi bài hiện có`}</p>
        <h2>{current ? `Bài ${lessonNumber(current)}: ${current.title}` : 'Giỏi quá!'}</h2>
        <p>{current ? (fresh ? `${left.length} từ mới` : `Còn ${left.length} từ chưa nhớ`) : 'Ôn lại mỗi ngày để nhớ lâu.'}</p>
        <div className="row">
          <LinkButton variant="yellow" href={current ? `#/lessons/${current.id}` : '#/practice'}>
            {current ? (fresh ? 'Vào bài' : 'Học tiếp') : 'Tự luyện'} <ArrowRight size={18} aria-hidden />
          </LinkButton>
          <LinkButton variant="ghost" href="#/lessons">Đổi cấp</LinkButton>
        </div>
      </div>
      <div className="hero-dog">
        <p>{left[0] ? <>Mục tiêu tiếp theo: <b lang="en">{left[0].en}</b>. Chiến đấu thôi!</> : 'Xuất sắc! Mình tự hào về bạn.'}</p>
        <Soldier />
      </div>
    </section>
  )
}

/** Tình huống giao tiếp nên luyện tiếp: tình huống đầu tiên chưa nói được */
const TalkCard: React.FC = () => {
  const { progress } = useProgress()
  const scene = SCENES.find((s) => (progress.scores[s.id]?.real ?? 0) < TALK_PASS)
  return (
    <section className="card talk-card">
      <IconTile tone="coral" size={56}><Mic size={28} aria-hidden /></IconTile>
      <p className="grow"><b>{scene ? `Tập nói: ${scene.title}` : 'Bạn nói được mọi tình huống rồi'}</b><span className="muted">{scene ? scene.scene : 'Thử Phản xạ nhanh để giữ nhịp nhé.'}</span></p>
      <LinkButton href={scene ? `#/talk/${scene.id}` : '#/talk'}>Nói ngay <ArrowRight size={18} aria-hidden /></LinkButton>
    </section>
  )
}

/** Sóng lượn ở đáy thẻ và đáy khung bài học, màu lấy từ CSS */
const Waves: React.FC = () => (
  <svg className="waves" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 34C60 8 112 8 176 30s124 30 224-10v50H0z" />
    <path d="M0 52c70-26 130-18 196-4s126 12 204-20v42H0z" />
  </svg>
)

const Missions: React.FC = () => {
  const { progress, streak, todayCount, dueIds } = useProgress()
  const [goal, setGoal] = useLocalStorage('tom_goal', 30)
  const studied = progress.studyDays.includes(dayKey())
  const list = [
    { done: studied, label: studied ? `Học ngày thứ ${streak} liên tiếp` : streak ? `Giữ chuỗi ${streak} ngày` : 'Bắt đầu chuỗi ngày học', right: '' },
    { done: todayCount >= goal, label: `Trả lời ${goal} lượt`, right: `${Math.min(todayCount, goal)}/${goal}`, bar: true },
    // Người mới chưa có từ nào để ôn thì không giao việc này
    ...(Object.values(progress.words).some((w) => w.srs)
      ? [{ done: !dueIds.length, label: 'Ôn hết từ đến hạn', right: dueIds.length ? `còn ${dueIds.length}` : '' }]
      : []),
  ]
  return (
    <section className="card missions">
      <div className="card-head"><h2><ClipboardList size={22} aria-hidden /> Nhiệm vụ hôm nay</h2><b>{list.filter((x) => x.done).length}/{list.length}</b></div>
      <ul className="tasks">
        {list.map((x) => (
          <li key={x.label} className={x.done ? 'done' : ''}>
            <span className="tick">{x.done && <Check size={18} aria-label="Xong" />}</span>
            <span className="grow">{x.label}{x.bar && !x.done && <Bar value={todayCount} max={goal} label="Lượt trả lời hôm nay" />}</span>
            <b>{x.right}</b>
          </li>
        ))}
      </ul>
      <div className="goal" role="group" aria-label="Mục tiêu mỗi ngày">
        <span><Target size={18} aria-hidden /> Mục tiêu</span>
        {GOALS.map((n) => (
          <button key={n} type="button" aria-pressed={n === goal} aria-label={`${n} lượt mỗi ngày`} onClick={() => setGoal(n)}>{n}</button>
        ))}
      </div>
      <Waves />
    </section>
  )
}

const DueCard: React.FC = () => {
  const { dueIds } = useProgress()
  const n = dueIds.length
  return (
    <section className="card due">
      <h2><Layers size={22} aria-hidden /> Cần ôn</h2>
      <div>
        <b className="huge-number">{n} từ</b>
        <p>{n ? `sắp quên, ôn khoảng ${Math.ceil(n / 4)} phút` : 'Cam đang nghỉ, hôm nay chưa cần ôn'}</p>
      </div>
      {n > 0 && (
        <p className="chips">
          {dueIds.slice(0, 4).map((id) => <Pill key={id} tone="plain"><span lang="en">{wordById(id)!.en}</span></Pill>)}
          {n > 4 && <Pill tone="plain">+{n - 4}</Pill>}
        </p>
      )}
      <LinkButton variant={n ? 'yellow' : 'outline'} full href={n ? '#/review' : '#/practice'}>{n ? 'Ôn ngay' : 'Tự luyện thêm'}</LinkButton>
    </section>
  )
}

const DAYS = 91
/** Cả thẻ là lối vào bảng tiến trình học */
const Heatmap: React.FC = () => {
  const { progress } = useProgress()
  const set = new Set(progress.studyDays)
  const days = recentDays(DAYS)
  const count = days.filter((d) => set.has(d)).length
  return (
    <a className="card heat-card" href="#/progress">
      <div className="card-head"><h2><CalendarDays size={22} aria-hidden /> {DAYS} ngày qua</h2><b>{count} ngày học</b></div>
      <div className="heat" role="img" aria-label={`${count} ngày có học trong ${DAYS} ngày qua`}>
        {days.map((d) => <span key={d} className={set.has(d) ? 'on' : ''} title={d.split('-').reverse().join('/')} />)}
      </div>
      <p className="legend right"><span>Chưa học</span><span className="now-day">Có học</span></p>
      <p className="heat-go">Xem tiến trình học <ArrowRight size={18} aria-hidden /></p>
    </a>
  )
}

const Path: React.FC = () => {
  const { get } = useProgress()
  const [level] = useLevel()
  const current = nextLesson(level, get)
  const { lessons, level: name } = LEVELS.find((v) => v.level === (current ? levelOf(current) : level))!
  const at = current ? lessons.indexOf(current) : lessons.length - 1
  const start = Math.max(0, Math.min(at - 1, lessons.length - 5))
  return (
    <section className="card">
      <div className="card-head"><h2>Lộ trình {name}</h2><a className="link" href="#/lessons">Tất cả bài</a></div>
      <ol className="path">
        {lessons.slice(start, start + 5).map((l) => {
          const done = lessonStats(l, get).done
          return (
            <li key={l.id} className={done ? 'done' : l === current ? 'now' : ''}>
              <a href={`#/lessons/${l.id}`}>
                <span>{done ? <Check size={28} aria-label="Đã xong" /> : lessonNumber(l)}</span>
                {l.title}
              </a>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

const RecentBadges: React.FC = () => {
  const badges = useBadges()
  const got = badges.filter((b) => b.value >= b.goal)
  // Hai huy hiệu mới nhất đã đạt, còn lại là những cái gần đạt nhất
  const near = badges.filter((b) => b.value < b.goal).sort((a, b) => b.value / b.goal - a.value / a.goal)
  const list = [...got.slice(-2), ...near].slice(0, 3)
  return (
    <section className="card">
      <div className="card-head"><h2>Huy hiệu</h2><a className="link" href="#/badges">Xem tất cả</a></div>
      <ul className="mini-badges">
        {list.map((b) => {
          const Icon = BADGE_ICONS[b.icon]
          const on = b.value >= b.goal
          return (
            <li key={b.id}>
              <IconTile tone={on ? BADGE_TONES[b.icon] : 'plain'} size={62}>{on ? <Icon size={28} /> : <Lock size={26} />}</IconTile>
              <b>{b.title}</b>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
