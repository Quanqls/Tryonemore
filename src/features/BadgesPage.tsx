import React from 'react'
import { Check } from 'lucide-react'
import { BADGE_ICONS } from '@/components/badges'
import { Dots, Panel, Pulse } from '@/components/Panel'
import { Sky, SunNumber } from '@/components/Sky'
import { Bar, IconTile } from '@/components/ui'
import { useBadges } from '@/hooks/useBadges'
import { useProgress } from '@/hooks/useProgress'
import { dayKey } from '@/services/srs'
import { XP_ANSWER, XP_STEP, levelFromXp, longestStreak } from '@/services/stats'

export const BadgesPage: React.FC = () => {
  const { xp, progress, streak, todayCount } = useProgress()
  const badges = useBadges()
  const near = badges.filter((b) => b.value < b.goal).sort((a, b) => b.value / b.goal - a.value / a.goal || a.goal - b.goal).slice(0, 3)
  const got = badges.filter((b) => b.value >= b.goal).length
  const { level, into, need } = levelFromXp(xp)
  return (
    <>
      <Sky
        planet="neptune"
        title="Huy hiệu của bạn"
        ring={{ value: into, max: need, label: `XP tới cấp ${level + 1}` }}
        sun={<SunNumber top="Cấp" bottom={`${into.toLocaleString('vi-VN')}/${need.toLocaleString('vi-VN')} XP`}>{level}</SunNumber>}
        aside={
          <Panel
            title="Thành tích"
            go={{ href: '#/progress', label: 'Xem tiến trình học' }}
            tiles={[
              { label: 'Huy hiệu đã đạt', value: got, unit: `/${badges.length}`, chart: <Dots on={badges.map((b) => b.value >= b.goal)} /> },
              { label: 'Chuỗi hiện tại', tone: 'ember', value: streak, unit: 'ngày', note: progress.studyDays.includes(dayKey()) ? 'Đã giữ hôm nay' : streak ? 'Học hôm nay để giữ' : 'Học hôm nay để bắt đầu', href: '#/' },
              { label: 'Hôm nay', value: todayCount.toLocaleString('vi-VN'), unit: 'lượt', chart: <Pulse live={todayCount > 0} />, href: '#/practice' },
              { label: 'Chuỗi dài nhất', tone: 'nebula', value: longestStreak(progress.studyDays), unit: 'ngày', note: `${progress.studyDays.length} ngày có học` },
            ]}
          />
        }
        foot={near.length > 0 && (
          <ul className="sky-strip near" aria-label="Huy hiệu gần đạt nhất">
            {near.map((b) => {
              const Icon = BADGE_ICONS[b.icon]
              return <li key={b.id}><Icon size={26} aria-hidden /><span><b>{b.title}</b>{b.goal - b.value === 1 && b.goal === 1 ? b.how : `Còn ${b.goal - b.value} ${b.unit}`}</span></li>
            })}
          </ul>
        )}
      >
        <p className="lead">Còn {(need - into).toLocaleString('vi-VN')} XP nữa là lên cấp {level + 1}.</p>
        <p>Mỗi câu trả lời đúng được {XP_ANSWER} XP, mỗi bước của bài được tới {XP_STEP} XP.</p>
      </Sky>
      <div className="card-head"><h2>Huy hiệu</h2><b>{got}/{badges.length}</b></div>
      <ul className="badges">
        {badges.map((b) => {
          const Icon = BADGE_ICONS[b.icon]
          const on = b.value >= b.goal
          return (
            <li key={b.id} className="card">
              <IconTile tone={on ? 'night' : 'plain'} size={76}><Icon size={34} /></IconTile>
              <b>{b.title}</b>
              <span className="muted">{on || b.goal === 1 ? b.how : `${b.value}/${b.goal} ${b.unit}`}</span>
              {on ? <span className="got"><Check size={16} aria-hidden /> Đã đạt</span> : <Bar value={b.value} max={b.goal} label={b.title} />}
            </li>
          )
        })}
      </ul>
    </>
  )
}
