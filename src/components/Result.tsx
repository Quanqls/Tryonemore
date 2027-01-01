import React from 'react'
import { ArrowRight, BookOpen, Flame, Target, Zap } from 'lucide-react'
import { Biscuit } from '@/components/Biscuit'
import { Button, LinkButton } from '@/components/Button'
import { KillCard } from '@/components/KillCard'
import { Bar, IconTile } from '@/components/ui'
import { useProgress } from '@/hooks/useProgress'
import { levelFromXp } from '@/services/stats'

interface Props {
  title: string
  text: React.ReactNode
  /** Tỉ lệ đúng 0..1; bỏ trống với lượt không chấm điểm */
  score?: number
  /** XP lúc bắt đầu lượt, để biết vừa được thêm bao nhiêu */
  xpBefore: number
  words?: { learned: number; total: number }
  confetti?: boolean
  next?: { href: string; label: string } | { onClick: () => void; label: string }
  onAgain?: () => void
  onBack?: { onClick: () => void; label: string }
}

/** Kết quả sau một lượt luyện, một bước hoặc cả bài */
export const Result: React.FC<Props> = ({ title, text, score, xpBefore, words, confetti, next, onAgain, onBack }) => {
  const { xp, streak } = useProgress()
  const level = levelFromXp(xp)
  const up = level.level > levelFromXp(xpBefore).level
  const good = score === undefined || score >= 0.6
  return (
    <section className="result">
      <div className="result-top">
        {confetti && <span className="confetti" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} />)}</span>}
        {streak > 0 && good
          ? <KillCard streak={streak} />
          : <Biscuit mood={good ? 'happy' : 'oops'} size={confetti ? 210 : 150} />}
        <h2 role="status">{title}</h2>
        <p className="muted">{text}</p>
      </div>
      <ul className="stats">
        {words && <li><IconTile size={46}><BookOpen size={24} /></IconTile><b>{words.learned}/{words.total}</b><span>từ đã nhớ</span></li>}
        {score !== undefined && <li><IconTile tone="green" size={46}><Target size={24} /></IconTile><b>{Math.round(score * 100)}%</b><span>trả lời đúng</span></li>}
        <li><IconTile tone="yellow" size={46}><Zap size={24} /></IconTile><b>+{Math.max(0, xp - xpBefore)}</b><span>XP</span></li>
        <li><IconTile tone="coral" size={46}><Flame size={24} /></IconTile><b>{streak}</b><span>ngày liên tiếp</span></li>
      </ul>
      <div className="card level-line">
        <p><b>{up ? `Lên cấp ${level.level}!` : `Cấp ${level.level}`}</b><span className="muted">{level.into}/{level.need} XP</span></p>
        <Bar value={level.into} max={level.need} tone="yellow" label="XP tới cấp sau" />
      </div>
      <div className="row center">
        {onBack && <Button variant="outline" big onClick={onBack.onClick}>{onBack.label}</Button>}
        {onAgain && <Button variant="outline" big onClick={onAgain}>Làm lại</Button>}
        {next && ('href' in next
          ? <LinkButton big href={next.href}>{next.label} <ArrowRight size={18} aria-hidden /></LinkButton>
          : <Button big onClick={next.onClick}>{next.label} <ArrowRight size={18} aria-hidden /></Button>)}
      </div>
    </section>
  )
}
