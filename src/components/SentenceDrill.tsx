import React, { useEffect, useRef, useState } from 'react'
import { Turtle, Volume2 } from 'lucide-react'
import { Button } from '@/components/Button'
import { SpeakButton } from '@/components/SpeakButton'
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
  /** translate: nhìn câu Việt viết câu Anh · dictate: nghe rồi chép lại */
  mode: 'translate' | 'dictate'
  onFinish: (score: number) => void
}

export const SentenceDrill: React.FC<Props> = ({ items, mode, onFinish }) => {
  const [index, setIndex] = useState(0)
  const [text, setText] = useState('')
  const [checked, setChecked] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [right, setRight] = useState(0)
  /** Người học tự nhận đúng khi viết cách khác mà máy chưa biết */
  const [override, setOverride] = useState(false)
  const nextRef = useRef<HTMLButtonElement>(null)

  const item = items[index]
  const matched = isSameEn(text, item.en, item.accept)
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
    if (mode === 'translate') speak(item.en)
  }

  const next = () => {
    const total = right + (ok ? 1 : 0)
    if (index + 1 >= items.length) {
      sfx.complete()
      onFinish(total / items.length)
      return
    }
    setRight(total)
    setIndex(index + 1)
    setText('')
    setChecked(false)
    setShowHint(false)
    setOverride(false)
  }

  return (
    <section className="drill">
      <progress value={index + (checked ? 1 : 0)} max={items.length} aria-label="Tiến độ" />
      <p className="muted">
        {mode === 'translate' ? 'Viết câu này bằng tiếng Anh' : 'Nghe và chép lại câu'} · {index + 1}/{items.length}
      </p>
      {mode === 'translate' ? (
        <h2 className="prompt">{item.vi}</h2>
      ) : (
        <div className="row">
          <Button variant="outline" onClick={() => speak(item.en)}><Volume2 size={20} /> Nghe lại</Button>
          <Button variant="outline" onClick={() => speak(item.en, 0.6)}><Turtle size={20} /> Nghe chậm</Button>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim() && !checked) check()
        }}
      >
        <input
          key={index}
          className="field"
          autoFocus
          value={text}
          readOnly={checked}
          onChange={(e) => setText(e.target.value)}
          aria-label="Câu tiếng Anh"
          autoComplete="off"
          autoCapitalize="sentences"
          spellCheck={false}
        />
        {!checked && (
          <div className="row">
            <Button type="submit" disabled={!text.trim()}>Kiểm tra</Button>
            <Button variant="outline" onClick={check}>Xem đáp án</Button>
            {item.hint && !showHint && <button type="button" className="link" onClick={() => setShowHint(true)}>Gợi ý</button>}
          </div>
        )}
        {showHint && !checked && <p className="hint">{item.hint}</p>}
      </form>
      {checked && (
        <div className={`feedback ${ok ? 'ok' : 'bad'}`} role="status">
          <strong>{ok ? 'Chính xác' : 'Chưa khớp đáp án'}</strong>
          <p className="answer">
            <span>
              {matched || !text.trim()
                ? item.en
                : diffWords(item.en, text).map((w, i) => (
                    <React.Fragment key={i}>{w.ok ? w.text : <mark>{w.text}</mark>} </React.Fragment>
                  ))}
            </span>{' '}
            <SpeakButton text={item.en} />
          </p>
          {mode === 'dictate' && <p className="muted">{item.vi}</p>}
          <div className="row">
            <Button ref={nextRef} onClick={next}>Tiếp</Button>
            {mode === 'translate' && !ok && text.trim() && (
              <button type="button" className="link" onClick={() => setOverride(true)}>Câu của tôi cũng đúng</button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
