import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Delete, Headphones, Turtle, Volume2 } from 'lucide-react'
import { Tip } from '@/components/Biscuit'
import { Button } from '@/components/Button'
import { SpeakButton } from '@/components/SpeakButton'
import { Pill } from '@/components/ui'
import { sentenceTiles } from '@/services/quiz'
import { sfx } from '@/services/sound'
import { speak } from '@/services/speech'
import { diffWords, isSameEn } from '@/services/textCheck'

export interface SentenceItem {
  en: string
  vi: string
  accept?: string[]
  hint?: string
}

interface Props {
  items: SentenceItem[]
  /** build: ghép các thẻ từ thành câu · translate: nhìn câu Việt viết câu Anh · dictate: nghe rồi chép lại */
  mode: 'build' | 'translate' | 'dictate'
  onFinish: (score: number) => void
}

const WAVE = [14, 26, 40, 30, 52, 66, 44, 58, 72, 50, 34, 60, 46, 28, 54, 68, 40, 24, 36, 18]
const TIP = {
  build: 'Tìm người hoặc vật làm việc đó trước, rồi tới động từ. Có vài thẻ thừa để thử bạn đấy.',
  translate: 'Viết cách khác mà vẫn đúng thì bấm “Câu của tôi cũng đúng” nhé.',
  dictate: 'Nghe hết câu một lần để hiểu ý, rồi mới chép. Khó quá thì bấm Nghe chậm.',
}

export const SentenceDrill: React.FC<Props> = ({ items, mode, onFinish }) => {
  const [index, setIndex] = useState(0)
  const [text, setText] = useState('')
  const [checked, setChecked] = useState(false)
  const [showHint, setShowHint] = useState(false)
  /** Kết quả các câu đã làm */
  const [marks, setMarks] = useState<boolean[]>([])
  /** Người học tự nhận đúng khi viết cách khác mà máy chưa biết */
  const [override, setOverride] = useState(false)
  const [tiles] = useState(() =>
    mode === 'build' ? items.map((x, i) => sentenceTiles(x.en, items.filter((_, j) => j !== i).map((y) => y.en))) : [],
  )
  /** Vị trí các thẻ đã đặt vào câu */
  const [placed, setPlaced] = useState<number[]>([])
  const nextRef = useRef<HTMLButtonElement>(null)

  const item = items[index]
  const input = mode === 'build' ? placed.map((i) => tiles[index][i]).join(' ') : text
  const matched = isSameEn(input, item.en, item.accept)
  const ok = matched || override

  useEffect(() => {
    if (mode === 'dictate') speak(items[index].en)
  }, [index, items, mode])
  useEffect(() => {
    if (checked) nextRef.current?.focus()
  }, [checked])

  const check = () => {
    setChecked(true)
    if (matched) sfx.correct()
    else sfx.wrong()
    if (mode !== 'dictate') speak(item.en)
  }

  const next = () => {
    const done = [...marks, ok]
    if (index + 1 >= items.length) {
      sfx.complete()
      onFinish(done.filter(Boolean).length / items.length)
      return
    }
    setMarks(done)
    setIndex(index + 1)
    setText('')
    setPlaced([])
    setChecked(false)
    setShowHint(false)
    setOverride(false)
  }

  const shown = checked ? [...marks, ok] : marks
  const wrongWords = checked && !matched && input.trim() ? diffWords(item.en, input) : null
  const missed = wrongWords?.filter((w) => !w.ok).length ?? 0

  return (
    <div className="split">
      <section className="card drill">
        <div className="row spread">
          <Pill>{mode === 'dictate' ? <><Headphones size={16} aria-hidden /> Nghe và chép lại</> : 'Việt → Anh'}</Pill>
          <b className="muted">Câu {index + 1}/{items.length}</b>
        </div>

        {mode === 'dictate' ? (
          <div className="player">
            <button type="button" className="round solid huge" onClick={() => speak(item.en)} aria-label="Nghe lại câu">
              <Volume2 size={36} />
            </button>
            <span className="wave" aria-hidden="true">{WAVE.map((h, i) => <i key={i} style={{ height: h }} />)}</span>
            <Button variant="outline" onClick={() => speak(item.en, 0.6)}><Turtle size={20} aria-hidden /> Nghe chậm</Button>
          </div>
        ) : (
          <h2 className="sentence">{item.vi}</h2>
        )}

        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (input.trim() && !checked) check()
          }}
        >
          {mode === 'build' ? (
            <>
              <div className="tray" role="group" aria-label="Câu đang ghép">
                {placed.map((i, k) => (
                  <button key={i} type="button" className="tile" lang="en" disabled={checked} aria-label={`Bỏ ${tiles[index][i]}`} onClick={() => setPlaced(placed.filter((_, j) => j !== k))}>
                    {tiles[index][i]}
                  </button>
                ))}
                {!checked && <span className="caret" aria-hidden="true" />}
              </div>
              {!checked && (
                <div className="tiles" role="group" aria-label="Các thẻ từ">
                  {tiles[index].map((w, i) => (
                    <button
                      key={i}
                      type="button"
                      className="tile"
                      lang="en"
                      disabled={placed.includes(i)}
                      onClick={() => {
                        sfx.tap()
                        setPlaced([...placed, i])
                      }}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <label className="label" htmlFor="sentence">{mode === 'dictate' ? 'Bạn nghe được gì?' : 'Viết câu này bằng tiếng Anh'}</label>
              <input
                key={index}
                id="sentence"
                className={`field ${checked ? (ok ? 'ok' : 'bad') : ''}`}
                autoFocus
                value={text}
                readOnly={checked}
                onChange={(e) => setText(e.target.value)}
                lang="en"
                autoComplete="off"
                autoCapitalize="sentences"
                spellCheck={false}
              />
            </>
          )}
          {showHint && !checked && <p className="note">{item.hint}</p>}
          {!checked && (
            <div className="row spread">
              <div className="row">
                {mode === 'build' && (
                  <Button variant="outline" disabled={!placed.length} onClick={() => setPlaced(placed.slice(0, -1))}><Delete size={18} aria-hidden /> Xoá từ cuối</Button>
                )}
                <button type="button" className="link" onClick={check}>Xem đáp án</button>
                {item.hint && !showHint && <button type="button" className="link" onClick={() => setShowHint(true)}>Gợi ý</button>}
              </div>
              <Button type="submit" big disabled={!input.trim()}>Kiểm tra</Button>
            </div>
          )}
        </form>

        {checked && (
          <>
            <div className={`answer ${ok ? 'ok' : 'bad'}`} role="status">
              <strong>{ok ? 'Chính xác!' : !wrongWords ? 'Đáp án là' : missed === 1 ? 'Sai 1 từ thôi!' : 'Chưa khớp đáp án'}</strong>
              <p className="answer-words" lang="en">
                {wrongWords ? wrongWords.map((w, i) => <span key={i} className={w.ok ? 'ok' : 'bad'}>{w.text}</span>) : <span className={ok ? 'ok' : 'plain'}>{item.en}</span>}
                <SpeakButton text={item.en} />
              </p>
              {mode === 'dictate' && <p className="muted">{item.vi}</p>}
            </div>
            <div className="row spread">
              {mode === 'translate' && !ok && text.trim() ? (
                <button type="button" className="link" onClick={() => setOverride(true)}>Câu của tôi cũng đúng</button>
              ) : <span />}
              <Button ref={nextRef} big onClick={next}>{index + 1 < items.length ? 'Câu tiếp' : 'Xem kết quả'} <ArrowRight size={18} aria-hidden /></Button>
            </div>
          </>
        )}
      </section>

      <div className="stack">
        <section className="card">
          <h2>Tiến độ</h2>
          <div className="squares" role="img" aria-label={`Đã làm ${shown.length}/${items.length} câu, đúng ${shown.filter(Boolean).length}`}>
            {items.map((_, i) => <span key={i} className={i < shown.length ? (shown[i] ? 'ok' : 'bad') : i === index ? 'now' : ''} />)}
          </div>
          <p className="legend"><span className="ok">Đúng</span><span className="bad">Sai</span><span className="now">Đang làm</span></p>
          {mode === 'dictate' && marks.length > 0 && (
            <ul className="lines-done">
              {items.slice(0, marks.length).map((x, i) => (
                <li key={x.en}>{marks[i] ? <Check size={18} aria-label="Đúng" /> : <span className="cross" aria-label="Sai">×</span>}<span lang="en">{x.en}</span></li>
              ))}
            </ul>
          )}
        </section>
        <Tip>{TIP[mode]}</Tip>
      </div>
    </div>
  )
}
