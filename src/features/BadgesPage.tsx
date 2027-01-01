import React from 'react'
import { Check } from 'lucide-react'
import { BADGE_ICONS } from '@/components/badges'
import { Sky, SunNumber } from '@/components/Sky'
import { Bar, IconTile } from '@/components/ui'
import { useBadges } from '@/hooks/useBadges'
import { useProgress } from '@/hooks/useProgress'
import { XP_ANSWER, XP_STEP, levelFromXp } from '@/services/stats'

export const BadgesPage: React.FC = () => {
  const { xp } = useProgress()
  const badges = useBadges()
  const near = badges.filter((b) => b.value < b.goal).sort((a, b) => b.value / b.goal - a.value / a.goal || a.goal - b.goal).slice(0, 3)
  const { level, into, need } = levelFromXp(xp)
  return (
    <>
      <Sky
        planet="neptune"
        title="Huy hiệu của bạn"
        ring={{ value: into, max: need, label: `XP tới cấp ${level + 1}` }}
        sun={<SunNumber top="Cấp" bottom={`${into.toLocaleString('vi-VN')}/${need.toLocaleString('vi-VN')} XP`}>{level}</SunNumber>}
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
      <div className="card-head"><h2>Huy hiệu</h2><b>{badges.filter((b) => b.value >= b.goal).length}/{badges.length}</b></div>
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
