import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, Keyboard, Lightbulb, Mic, Play, RotateCcw, Square, Volume2 } from 'lucide-react'
import { Button } from '@/components/Button'
import { canRecognize, useMic } from '@/hooks/useMic'
import { sfx } from '@/services/sound'
import { speak } from '@/services/speech'
import { asksToRepeat, gradeSpeech, plainEn, type Grade } from '@/services/talk'

interface Props {
  en: string
  accept?: string[]
  key_?: string[]
  /** Câu mẫu đang hiện sẵn trên màn hình thì không cần nút Gợi ý */
  shown: boolean
  /** Người học nhờ nói lại */
  onRepeat?: () => void
  /** 1 = đúng ngay, 0.7 = phải thử lại hoặc xem gợi ý, 0 = bỏ qua */
  onDone: (score: number) => void
}

/** Một lượt nói: bấm mic, nói, xem máy nghe ra gì, nói lại hoặc đi tiếp. Lúc không nói được thì gõ. */
export const SpeakTurn: React.FC<Props> = ({ en, accept = [], key_, shown, onRepeat, onDone }) => {
  const [grade, setGrade] = useState<Grade | null>(null)
  const [tries, setTries] = useState(0)
  const [hint, setHint] = useState(false)
  const [typing, setTyping] = useState(false)
  const [text, setText] = useState('')
  const [asked, setAsked] = useState(false)
  const next = useRef<HTMLButtonElement>(null)
  const model = plainEn(en)

  const judge = (heard: string[]) => {
    const g = gradeSpeech(heard, [en, ...accept], key_)
    if (!g.ok && onRepeat && asksToRepeat(heard)) {
      setGrade(null)
      setAsked(true)
      onRepeat()
      return
    }
    setAsked(false)
    setGrade(g)
    if (g.ok) sfx.correct()
    else {
      sfx.wrong()
      setTries((n) => n + 1)
    }
  }
  const mic = useMic(judge)
  const ok = grade?.ok
  useEffect(() => {
    if (ok) next.current?.focus()
  }, [ok])

  const again = () => {
    setGrade(null)
    setText('')
    if (!typing) void mic.start()
  }
  const finish = () => onDone(tries || hint ? 0.7 : 1)
  const playMine = () => {
    if (mic.audio) void new Audio(mic.audio).play()
  }
  // Trình duyệt không nhận được giọng: nghe lại rồi tự chấm
  const selfJudge = !canRecognize && !typing && !!mic.audio && !mic.listening

  return (
    <section className="turn">
      {hint && !shown && <p className="note" lang="en">{model}</p>}
      {grade && (
        <div className={`answer ${grade.ok ? 'ok' : 'bad'}`} role="status">
          <strong>{grade.ownWay ? 'Người nghe hiểu bạn rồi!' : grade.ok ? (grade.ratio === 1 ? 'Rất chuẩn!' : 'Được rồi, nghe hiểu được!') : 'Gần được rồi, thử lại nhé'}</strong>
          {grade.ownWay ? (
            <p>Cách nói mẫu: <b lang="en">{model}</b></p>
          ) : (
            <p className="answer-words" lang="en">{grade.words.map((w, i) => <span key={i} className={w.ok ? 'ok' : 'bad'}>{w.text}</span>)}</p>
          )}
          <p className="muted">{typing ? 'Bạn gõ' : 'Máy nghe được'}: <span lang="en">{grade.heard || '…'}</span></p>
        </div>
      )}
      {mic.error && !grade && <p className="error-text" role="alert">{mic.error}</p>}
      {asked && <p className="note">Hỏi lại rất đúng lúc! Nghe lại nhé.</p>}

      {typing && !grade ? (
        <form
          className="row nowrap"
          onSubmit={(e) => {
            e.preventDefault()
            if (text.trim()) judge([text])
          }}
        >
          <input className="field" autoFocus value={text} onChange={(e) => setText(e.target.value)} lang="en" aria-label="Câu trả lời của bạn" autoComplete="off" autoCapitalize="sentences" spellCheck={false} />
          <Button type="submit" disabled={!text.trim()}>Gửi</Button>
        </form>
      ) : grade || selfJudge ? null : (
        <div className="mic-area">
          <button type="button" className={`mic ${mic.listening ? 'on' : ''}`} onClick={() => (mic.listening ? mic.stop() : void mic.start())} aria-label={mic.listening ? 'Nói xong' : 'Bấm để nói'}>
            {mic.listening ? <Square size={30} fill="currentColor" /> : <Mic size={36} />}
          </button>
          <p aria-live="polite" lang={mic.interim ? 'en' : undefined}>{mic.listening ? mic.interim || 'Mình đang nghe…' : 'Bấm mic rồi nói'}</p>
        </div>
      )}

      <div className="row center turn-actions">
        {(shown || hint || grade) && <Button variant="outline" onClick={() => speak(model)}><Volume2 size={18} aria-hidden /> Nghe mẫu</Button>}
        {mic.audio && !mic.listening && <Button variant="outline" onClick={playMine}><Play size={18} aria-hidden /> Nghe giọng mình</Button>}
        {selfJudge && (
          <>
            <Button variant="outline" onClick={() => { setTries((n) => n + 1); void mic.start() }}><RotateCcw size={18} aria-hidden /> Nói lại</Button>
            <Button variant="green" onClick={finish}>Giống mẫu rồi</Button>
          </>
        )}
        {grade && (
          <>
            <Button variant={grade.ok ? 'outline' : 'primary'} onClick={again}><RotateCcw size={18} aria-hidden /> {typing ? 'Gõ lại' : 'Nói lại'}</Button>
            {grade.ok && <Button ref={next} variant="green" onClick={finish}>Tiếp <ArrowRight size={18} aria-hidden /></Button>}
          </>
        )}
      </div>
      {!grade?.ok && !mic.listening && (
        <div className="row center turn-links">
          {!shown && !hint && <button type="button" className="link" onClick={() => setHint(true)}><Lightbulb size={18} aria-hidden /> Gợi ý</button>}
          {!grade && <button type="button" className="link" onClick={() => setTyping(!typing)}>{typing ? <Mic size={18} aria-hidden /> : <Keyboard size={18} aria-hidden />} {typing ? 'Nói bằng mic' : 'Gõ thay vì nói'}</button>}
          <button type="button" className="link" onClick={() => onDone(0)}>Bỏ qua câu này</button>
        </div>
      )}
    </section>
  )
}
