import React, { useState } from 'react'
import { Headphones, Keyboard, Layers, ListChecks, Play, Puzzle, Shuffle } from 'lucide-react'
import { Button } from '@/components/Button'
import { FlashSession } from '@/components/FlashSession'
import { MatchSession } from '@/components/MatchSession'
import { Panel, Share } from '@/components/Panel'
import { QuizSession } from '@/components/QuizSession'
import { Result } from '@/components/Result'
import { Sky } from '@/components/Sky'
import { Chips, Focus, IconTile } from '@/components/ui'
import { useProgress } from '@/hooks/useProgress'
import { hasClearImage } from '@/services/images'
import { LEVELS, WORDS, placeOf } from '@/services/lessons'
import { shuffle, wayQuestions, type Question } from '@/services/quiz'
import { MASTER_BOX, isLearned } from '@/services/srs'
import { canSpeak } from '@/services/speech'
import type { Word } from '@/types'

type WayId = 'flash' | 'pick' | 'listen' | 'type' | 'match' | 'mix'
const WAYS: { id: WayId; label: string; text: string; Icon: typeof Layers }[] = [
  { id: 'flash', label: 'Lật thẻ', text: 'Tự kiểm tra nhớ hay chưa', Icon: Layers },
  { id: 'pick', label: 'Trắc nghiệm', text: 'Chọn 1 trong 4 đáp án', Icon: ListChecks },
  ...(canSpeak ? [{ id: 'listen' as const, label: 'Nghe', text: 'Nghe rồi chọn từ', Icon: Headphones }] : []),
  { id: 'type', label: 'Gõ từ', text: 'Nhìn nghĩa, gõ tiếng Anh', Icon: Keyboard },
  { id: 'match', label: 'Ghép cặp', text: 'Nối từ với nghĩa và hình', Icon: Puzzle },
  { id: 'mix', label: 'Trộn lẫn', text: 'Mỗi câu một kiểu', Icon: Shuffle },
]

type Group = 'learned' | 'hard' | 'starred' | 'new'
type Run = { way: WayId; words: Word[]; questions: Question[]; before: number; score?: number }

export const PracticePage: React.FC = () => {
  const { get, xp } = useProgress()
  const [level, setLevel] = useState('all')
  const [count, setCount] = useState(20)
  const [way, setWay] = useState<WayId>('flash')
  const [run, setRun] = useState<Run | null>(null)

  const inLevel = WORDS.filter((w) => level === 'all' || placeOf(w.id).level === level)
  const groups: Record<Group, Word[]> = {
    learned: inLevel.filter((w) => isLearned(get(w.id))),
    hard: inLevel.filter((w) => (get(w.id).wrong ?? 0) >= 2 && (get(w.id).srs?.box ?? 0) < MASTER_BOX),
    starred: inLevel.filter((w) => get(w.id).starred),
    new: inLevel.filter((w) => !isLearned(get(w.id))),
  }
  const [group, setGroup] = useState<Group>(groups.learned.length ? 'learned' : 'new')
  const pool = groups[group]
  const size = Math.min(count, pool.length)

  const start = () => {
    // Từ mới thì theo thứ tự bài học, còn lại thì trộn
    const words = (group === 'new' ? pool : shuffle(pool)).slice(0, size)
    setRun({ way, words, before: xp, questions: way === 'flash' || way === 'match' ? [] : wayQuestions(way, words, WORDS, hasClearImage, canSpeak) })
  }

  if (run) {
    const finish = (score: number) => setRun({ ...run, score })
    const exit = () => setRun(null)
    if (run.score !== undefined)
      return (
        <Focus value={1} max={1} label="Xong" onExit={exit}>
          <Result
            title={run.score >= 0.8 ? 'Làm tốt lắm!' : 'Luyện thêm sẽ nhớ thôi'}
            text={run.way === 'flash' ? `Bạn nhớ ngay ${Math.round(run.score * run.words.length)}/${run.words.length} từ. Lật thẻ là tự chấm nên không tính XP.` : `Bạn vừa luyện ${run.words.length} từ.`}
            score={run.score}
            xpBefore={run.before}
            onBack={{ onClick: exit, label: 'Chọn cách khác' }}
            next={size ? { onClick: start, label: 'Lượt nữa' } : undefined}
          />
        </Focus>
      )
    if (run.way === 'flash') return <FlashSession words={run.words} onFinish={finish} onExit={exit} />
    if (run.way === 'match') return <MatchSession words={run.words} onFinish={finish} onExit={exit} />
    return <QuizSession questions={run.questions} onFinish={finish} onExit={exit} />
  }

  const Way = WAYS.find((w) => w.id === way)!
  const NAMES: Record<Group, string> = { learned: 'Đã học', hard: 'Hay sai', starred: 'Gắn sao', new: 'Chưa học' }
  const pick = (id: Group) => ({ value: groups[id].length.toLocaleString('vi-VN'), unit: 'từ', onClick: () => setGroup(id), pressed: group === id })
  return (
    <>
      <Sky
        planet="saturn"
        title="Luyện theo ý bạn"
        sun={<span key={way} className="sun-icon"><Way.Icon size={92} strokeWidth={1.25} aria-hidden /></span>}
        aside={
          <Panel
            title={level === 'all' ? 'Chọn nhóm từ' : `Chọn nhóm từ ${level}`}
            tiles={[
              { label: NAMES.learned, chart: <Share value={groups.learned.length} max={inLevel.length} />, ...pick('learned') },
              { label: NAMES.hard, tone: 'ember', note: 'Sai từ 2 lần trở lên', ...pick('hard') },
              { label: NAMES.new, chart: <Share value={groups.new.length} max={inLevel.length} />, ...pick('new') },
              { label: NAMES.starred, tone: 'nebula', note: 'Từ bạn tự đánh dấu', ...pick('starred') },
            ]}
          />
        }
      >
        <p className="lead">Chọn nhóm từ, chọn cách luyện, rồi bắt đầu.</p>
        <p>Bạn đã học {WORDS.filter((w) => isLearned(get(w.id))).length.toLocaleString('vi-VN')} từ. Từ hay sai và từ gắn sao có nhóm riêng để luyện lại.</p>
      </Sky>
      <div className="split">
        <div className="stack">
          <section className="card stack">
            <h2>1. Chọn từ</h2>
            <p className="label muted">Cấp</p>
            <Chips label="Cấp" value={level} onChange={setLevel} items={[{ id: 'all', label: 'Tất cả' }, ...LEVELS.map((v) => ({ id: v.level, label: v.level }))]} />
            <p className="label muted">Nhóm từ</p>
            <Chips label="Nhóm từ" value={group} onChange={setGroup} items={(Object.keys(NAMES) as Group[]).map((id) => ({ id, label: NAMES[id], count: groups[id].length }))} />
          </section>
          <h2>2. Chọn cách luyện</h2>
          <div className="ways" role="group" aria-label="Cách luyện">
            {WAYS.map(({ id, label, text, Icon }) => (
              <button key={id} type="button" className="card" aria-pressed={id === way} onClick={() => setWay(id)}>
                <IconTile><Icon size={26} /></IconTile>
                <b>{label}</b>
                <span className="muted">{text}</span>
              </button>
            ))}
          </div>
        </div>
        <section className="card stack start-card">
          <h2>3. Bắt đầu</h2>
          <p className="say">
            {size ? <>Mình sẽ lấy <b>{size} trong {pool.length.toLocaleString('vi-VN')} từ</b> thuộc nhóm {NAMES[group].toLowerCase()}.</> : <>Chưa có từ nào trong nhóm {NAMES[group].toLowerCase()}. Chọn nhóm khác nhé.</>}
          </p>
          <p className="label muted">Số từ</p>
          <Chips label="Số từ" value={count} onChange={setCount} items={[10, 20, 50].map((n) => ({ id: n, label: `${n}` }))} />
          <Button variant="yellow" big full disabled={!size} onClick={start}><Play size={18} aria-hidden /> Bắt đầu {Way.label.toLowerCase()}</Button>
        </section>
      </div>
    </>
  )
}
