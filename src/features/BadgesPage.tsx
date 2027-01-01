import React from 'react'
import { Check } from 'lucide-react'
import { BADGE_ICONS, BADGE_TONES } from '@/components/badges'
import { Biscuit } from '@/components/Biscuit'
import { Bar, IconTile, PageTitle } from '@/components/ui'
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
      <PageTitle kicker="Thành tích">Huy hiệu của bạn</PageTitle>
      <section className="band">
        <Biscuit mood="happy" size={130} />
        <div className="grow">
          <h2>Cấp {level}</h2>
          <p>Còn {need - into} XP nữa là lên cấp {level + 1}</p>
        </div>
        <div className="band-bar">
          <p><b>{into} XP</b><b>{need} XP</b></p>
          <Bar value={into} max={need} tone="yellow" label="XP tới cấp sau" />
          {near.length > 0 && (
            <ul className="near">
              {near.map((b) => {
                const Icon = BADGE_ICONS[b.icon]
                return <li key={b.id}><Icon size={22} aria-hidden /><span><b>{b.title}</b>{b.goal - b.value === 1 && b.goal === 1 ? b.how : `Còn ${b.goal - b.value} ${b.unit}`}</span></li>
              })}
            </ul>
          )}
        </div>
      </section>
      <p className="muted">Mỗi câu trả lời đúng được {XP_ANSWER} XP, mỗi bước của bài được tới {XP_STEP} XP.</p>
      <div className="card-head"><h2>Huy hiệu</h2><b>{badges.filter((b) => b.value >= b.goal).length}/{badges.length}</b></div>
      <ul className="badges">
        {badges.map((b) => {
          const Icon = BADGE_ICONS[b.icon]
          const on = b.value >= b.goal
          return (
            <li key={b.id} className="card">
              <IconTile tone={on ? BADGE_TONES[b.icon] : 'plain'} size={76}><Icon size={34} /></IconTile>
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
