import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Eye, Turtle, UserRound, Volume2 } from 'lucide-react'
import { Button } from '@/components/Button'
import { SpeakTurn } from '@/components/SpeakTurn'
import { Focus, Pill } from '@/components/ui'
import { useProgress } from '@/hooks/useProgress'
import type { TalkLine, TalkPhrase } from '@/services/scenes'
import { sfx } from '@/services/sound'
import { say, speak } from '@/services/speech'
import { hasSlot, plainEn } from '@/services/talk'
import type { TalkId } from '@/types'

interface Common {
  onFinish: (score: number) => void
  onExit: () => void
}

const average = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length

/** Nói theo mẫu: nghe từng câu rồi nói lại */
export const SaySession: React.FC<Common & { phrases: TalkPhrase[] }> = ({ phrases, onFinish, onExit }) => {
  const { touch } = useProgress()
  const [marks, setMarks] = useState<number[]>([])
  const p = phrases[marks.length]
  useEffect(() => speak(plainEn(p.en)), [p])
  const done = (score: number) => {
    touch()
    const list = [...marks, score]
    if (list.length < phrases.length) return setMarks(list)
    sfx.complete()
    onFinish(average(list))
  }
  return (
    <Focus value={marks.length} max={phrases.length} label={`${marks.length + 1}/${phrases.length}`} onExit={onExit}>
      <p className="ask">Nghe rồi nói lại{hasSlot(p.en) && '. Phần gạch chân thay bằng thông tin của bạn'}</p>
      <div className="card say-card">
        <h1 className="sentence" lang="en"><Slots en={p.en} /></h1>
        <p className="muted">{p.vi}</p>
        <div className="row center">
          <Button variant="outline" onClick={() => speak(plainEn(p.en))}><Volume2 size={18} aria-hidden /> Nghe</Button>
          <Button variant="outline" onClick={() => speak(plainEn(p.en), 0.6)}><Turtle size={20} aria-hidden /> Nghe chậm</Button>
        </div>
        {p.tip && <p className="note">{p.tip}</p>}
      </div>
      <SpeakTurn key={marks.length} en={p.en} shown onDone={done} />
    </Focus>
  )
}

const Slots: React.FC<{ en: string }> = ({ en }) => <>{en.split(/(\[[^\]]+\])/).map((x, i) => (x.startsWith('[') ? <u key={i}>{plainEn(x)}</u> : x))}</>

const ASK: Record<Exclude<TalkId, 'say'>, string> = {
  read: 'Tới lượt bạn. Đọc to câu này',
  recall: 'Tới lượt bạn. Nói câu này bằng tiếng Anh',
  real: 'Tới lượt bạn',
}

/** Đóng vai: đối phương nói bằng giọng máy, tới lượt người học thì bấm mic trả lời */
export const RoleSession: React.FC<Common & { lines: TalkLine[]; them: string; mode: Exclude<TalkId, 'say'> }> = ({ lines, them, mode, onFinish, onExit }) => {
  const { touch } = useProgress()
  const [at, setAt] = useState(0)
  const [marks, setMarks] = useState<number[]>([])
  /** Các câu của đối phương đã bấm xem chữ (khi nói như thật thì chữ bị ẩn) */
  const [seen, setSeen] = useState<number[]>([])
  const end = useRef<HTMLDivElement>(null)
  const line = lines[at]
  const total = lines.filter((l) => l.me).length

  const go = useCallback(
    (list: number[]) => {
      if (at + 1 < lines.length) return setAt(at + 1)
      sfx.complete()
      onFinish(average(list))
    },
    [at, lines, onFinish],
  )

  // Lượt của đối phương: đọc xong thì sang lượt kế
  const advance = useRef(go)
  useEffect(() => {
    advance.current = go
  })
  const marksRef = useRef(marks)
  useEffect(() => {
    marksRef.current = marks
  }, [marks])
  useEffect(() => {
    if (line.me) return
    let live = true
    void say(line.en).then(() => {
      if (!live) return
      // Câu cuối cùng của hội thoại: nán lại một chút cho đọc kịp
      window.setTimeout(() => live && advance.current(marksRef.current), at + 1 < lines.length ? 250 : 1200)
    })
    return () => {
      live = false
    }
  }, [at, line, lines.length])
  // Phải có ngoặc nhọn: Chrome mới cho scrollIntoView trả về Promise, React sẽ tưởng là hàm dọn dẹp
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [at])

  const lastTheirs = lines.slice(0, at).findLast((l) => !l.me)
  const repeat = (rate = 0.7) => lastTheirs && speak(lastTheirs.en, rate)
  const done = (score: number) => {
    touch()
    const list = [...marks, score]
    setMarks(list)
    go(list)
  }

  return (
    <Focus value={marks.length} max={total} label={`${Math.min(marks.length + 1, total)}/${total}`} onExit={onExit}>
      <ul className="chat" aria-label="Hội thoại">
        {lines.slice(0, line.me ? at : at + 1).map((l, i) => {
          const hidden = mode === 'real' && !l.me && !seen.includes(i)
          return (
            <li key={i} className={l.me ? 'me' : ''}>
              <span className="face" aria-hidden="true">{l.me ? <UserRound size={22} /> : them[0]}</span>
              <button
                type="button"
                aria-label={hidden ? `Hiện chữ câu ${i + 1}` : undefined}
                onClick={() => {
                  if (hidden) setSeen([...seen, i])
                  else speak(plainEn(l.en))
                }}
              >
                <small>{l.me ? 'Bạn' : them}</small>
                {hidden ? (
                  <span className="hidden-line"><Eye size={18} aria-hidden /> Bấm để xem chữ</span>
                ) : (
                  <><span lang="en">{plainEn(l.en)}</span>{!l.vi.includes('…') && <span className="vi">{l.vi}</span>}</>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      {line.me ? (
        <div className="my-turn">
          <div className="card-head">
            <p className="ask">{ASK[mode]}</p>
            {lastTheirs && (
              <div className="row nowrap">
                <button type="button" className="link" onClick={() => repeat(0.95)}><Volume2 size={18} aria-hidden /> Nghe lại</button>
                <button type="button" className="link" onClick={() => repeat()}><Turtle size={20} aria-hidden /> Chậm</button>
              </div>
            )}
          </div>
          {mode === 'read' ? (
            <><h2 className="sentence" lang="en"><Slots en={line.en} /></h2><p className="muted">{line.vi}</p></>
          ) : (
            <h2 className="sentence">{mode === 'real' ? line.goal ?? line.vi : line.vi}</h2>
          )}
          <SpeakTurn key={at} en={line.en} accept={line.accept} key_={mode === 'read' ? undefined : line.key} shown={mode === 'read'} onRepeat={lastTheirs && (() => repeat())} onDone={done} />
        </div>
      ) : (
        <p className="row center"><Pill><Volume2 size={16} aria-hidden /> {them} đang nói…</Pill></p>
      )}
      <div ref={end} />
    </Focus>
  )
}
