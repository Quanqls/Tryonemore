import React, { useState } from 'react'
import { Check, Ear, Eye, Mic, PencilLine } from 'lucide-react'
import { Tip } from '@/components/Biscuit'
import { Button } from '@/components/Button'
import { Result } from '@/components/Result'
import { RoleSession, SaySession } from '@/components/TalkSession'
import { SpeakButton } from '@/components/SpeakButton'
import { Sky, SunNumber } from '@/components/Sky'
import { Chips, Focus, IconTile, Pill } from '@/components/ui'
import { useProgress } from '@/hooks/useProgress'
import { canRecognize } from '@/hooks/useMic'
import { LESSONS } from '@/services/lessons'
import { SCENES, canRolePlay, lessonScene } from '@/services/scenes'
import { TALK_PASS } from '@/services/stats'
import { plainEn } from '@/services/talk'
import type { TalkId } from '@/types'

const MODES: { id: TalkId; label: string; text: string; Icon: typeof Mic }[] = [
  { id: 'say', label: 'Nói theo mẫu', text: 'Nghe từng câu rồi nói lại cho quen miệng', Icon: Mic },
  { id: 'read', label: 'Đóng vai nhìn chữ', text: 'Đối đáp, câu của bạn hiện sẵn để đọc', Icon: Eye },
  { id: 'recall', label: 'Đóng vai tự nhớ', text: 'Chỉ thấy nghĩa tiếng Việt, tự nói tiếng Anh', Icon: PencilLine },
  { id: 'real', label: 'Nói như thật', text: 'Không thấy chữ, nghe rồi trả lời theo ý mình', Icon: Ear },
]

export const ScenePage: React.FC<{ id: string }> = ({ id }) => {
  const { progress, xp, setScore } = useProgress()
  const [role, setRole] = useState<string>()
  const [run, setRun] = useState<{ mode: TalkId; before: number; score?: number } | null>(null)
  const lesson = LESSONS.find((l) => l.id === id && canRolePlay(l))
  const own = lesson ? lessonScene(lesson, role) : undefined
  const scene = own?.scene ?? SCENES.find((s) => s.id === id)
  if (!scene) return <p>Không có tình huống này. <a className="link" href="#/talk">Về Giao tiếp</a></p>

  const scores = progress.scores[scene.id] ?? {}
  const start = (mode: TalkId) => setRun({ mode, before: xp })
  const exit = () => setRun(null)
  if (run) {
    const finish = (score: number) => {
      setScore(scene.id, run.mode, score)
      setRun({ ...run, score })
    }
    if (run.score === undefined)
      return run.mode === 'say' ? (
        <SaySession phrases={scene.phrases} onFinish={finish} onExit={exit} />
      ) : (
        <RoleSession key={run.mode} lines={scene.lines} them={scene.them} mode={run.mode} onFinish={finish} onExit={exit} />
      )
    const following = MODES[MODES.findIndex((m) => m.id === run.mode) + 1]
    const good = run.score >= TALK_PASS
    const mastered = run.mode === 'real' && good
    return (
      <Focus value={1} max={1} label="Xong" onExit={exit}>
        <Result
          confetti={mastered}
          title={mastered ? 'Bạn nói được rồi!' : good ? 'Nói tốt lắm!' : 'Nói thêm lượt nữa nhé'}
          text={mastered ? <>Gặp tình huống <b>{scene.title}</b> ngoài đời, bạn cứ thế mà nói.</> : following ? `Chặng sau: ${following.label.toLowerCase()}.` : 'Làm lại chặng này sẽ trôi chảy hơn.'}
          score={run.score}
          xpBefore={run.before}
          onAgain={() => start(run.mode)}
          onBack={{ onClick: exit, label: 'Về tình huống' }}
          next={following ? { onClick: () => start(following.id), label: following.label } : { href: '#/talk', label: 'Tình huống khác' }}
        />
      </Focus>
    )
  }

  const finished = MODES.filter((m) => scores[m.id] !== undefined).length
  const suggested = MODES.find((m) => scores[m.id] === undefined)?.id
  return (
    <>
      <Sky
        planet="venus"
        slim
        back={{ href: '#/talk', label: 'Về Giao tiếp' }}
        note={<>{scene.level}, <span lang="en">{scene.titleEn}</span></>}
        title={scene.title}
        ring={{ value: finished, max: MODES.length, label: 'Số chặng đã làm' }}
        sun={<SunNumber top="Chặng">{finished}/{MODES.length}</SunNumber>}
      >
        <p className="lead">{scene.scene}</p>
      </Sky>
      {own && (
        <div className="row"><span className="label">Bạn đóng vai</span><Chips label="Vai của bạn" value={own.role} onChange={setRole} items={own.roles.map((r) => ({ id: r, label: r }))} /></div>
      )}
      {!canRecognize && <p className="note">Trình duyệt này chưa nhận được giọng nói, nên bạn thu âm rồi tự so với mẫu. Muốn máy chấm thì mở bằng Chrome, Edge hoặc Safari.</p>}
      <div className="split">
        <ol className="modes">
          {MODES.map(({ id: m, label, text, Icon }, i) => {
            const s = scores[m]
            const on = m === suggested
            return (
              <li key={m} className={`card ${on ? 'on' : ''}`}>
                <IconTile tone={s !== undefined ? 'done' : on ? 'night' : 'plain'} size={56}><Icon size={26} /></IconTile>
                <span className="grow"><b>{i + 1}. {label}</b><span className="muted">{text}</span></span>
                {s !== undefined && <Pill tone="gold"><Check size={16} aria-hidden /> Tốt nhất {Math.round(s * 100)}%</Pill>}
                <Button variant={on ? 'primary' : 'outline'} onClick={() => start(m)} aria-label={`${s !== undefined ? 'Làm lại' : 'Bắt đầu'} ${label}`}>{s !== undefined ? 'Làm lại' : 'Bắt đầu'}</Button>
              </li>
            )
          })}
        </ol>
        <div className="stack">
          <section className="card">
            <h2>Câu cần nhớ</h2>
            <ul className="hard-words">
              {scene.phrases.map((p) => (
                <li key={p.en}><SpeakButton text={plainEn(p.en)} /><span className="grow"><b lang="en">{plainEn(p.en)}</b><span className="muted">{p.vi}</span></span></li>
              ))}
            </ul>
          </section>
          <Tip>Không cần đúng từng chữ. Người nghe hiểu là được, sai đâu mình tô chỗ đó để bạn sửa.</Tip>
        </div>
      </div>
    </>
  )
}
