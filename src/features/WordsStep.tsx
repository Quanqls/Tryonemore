import React, { useState } from 'react'
import { ArrowLeft, ArrowRight, Turtle } from 'lucide-react'
import { Tip } from '@/components/Biscuit'
import { Button } from '@/components/Button'
import { SpeakButton } from '@/components/SpeakButton'
import { Pill, StarButton, WordPicture } from '@/components/ui'
import { canSpeak, speak } from '@/services/speech'
import type { Lesson, Word } from '@/types'

/** Tô đậm từ đang học trong câu ví dụ (kể cả dạng thêm s, ed, ing) */
const Example: React.FC<{ word: Word }> = ({ word }) => {
  if (!word.example) return null
  const at = word.example.en.toLowerCase().search(new RegExp(`\\b${word.en.toLowerCase().replace(/[^a-z ]/g, '.')}`))
  if (at < 0) return word.example.en
  const end = at + word.en.length + (/^[a-z]*/.exec(word.example.en.slice(at + word.en.length))?.[0].length ?? 0)
  return <>{word.example.en.slice(0, at)}<mark>{word.example.en.slice(at, end)}</mark>{word.example.en.slice(end)}</>
}

export const WordsStep: React.FC<{ lesson: Lesson; done: React.ReactNode }> = ({ lesson, done }) => {
  const { words } = lesson
  const [index, setIndex] = useState(0)
  const [seen, setSeen] = useState(() => new Set([0]))
  const word = words[index]
  const [dir, setDir] = useState(0)
  const go = (i: number) => {
    setDir(Math.sign(i - index))
    setIndex(i)
    setSeen(new Set(seen).add(i))
    speak(words[i].en)
  }
  return (
    <>
      <div className="split">
        <section className="card word-card" aria-live="polite">
          <div className="word-main" key={word.id} data-dir={dir || undefined} style={{ '--dir': dir } as React.CSSProperties}>
            <WordPicture word={word} eager />
            <div>
              <p className="row"><Pill>{index + 1} / {words.length}</Pill><Pill tone="plain">{word.pos}</Pill></p>
              <h2 className="word-en" lang="en" style={{ '--en-size': `clamp(30px, ${Math.min(72, 520 / word.en.length)}px, 72px)` } as React.CSSProperties}>{word.en}</h2>
              <div className="row"><span className="ipa big">/{word.ipa}/</span><SpeakButton text={word.en} solid /><StarButton word={word} /></div>
              <p className="word-vi">{word.vi}</p>
              {word.example && (
  <div className="example">
                  <p lang="en"><Example word={word} /></p>
                  <p className="muted">{word.example.vi}</p>
                  <SpeakButton text={word.example.en} />
                </div>

              )}
            </div>
          </div>
          <div className="row spread word-nav">
            <Button variant="outline" disabled={!index} onClick={() => go(index - 1)}><ArrowLeft size={18} aria-hidden /> Từ trước</Button>
            {index < words.length - 1 ? <Button onClick={() => go(index + 1)}>Từ tiếp <ArrowRight size={18} aria-hidden /></Button> : done}
          </div>
        </section>
        <div className="stack">
          {word.tip && <Tip>{word.tip}</Tip>}
          {canSpeak && (
            <section className="card">
              <h3>Đọc thử theo máy</h3>
              <p className="muted">Bấm nghe rồi đọc to từ này 3 lần, chú ý âm cuối.</p>
              <Button variant="outline" full onClick={() => speak(word.en, 0.5)}><Turtle size={20} aria-hidden /> Nghe chậm</Button>
            </section>
          )}
        </div>
      </div>
      <div className="card-head"><h2>{words.length} từ trong bài</h2><b>Đã xem {seen.size}/{words.length}</b></div>
      <ul className="word-grid">
        {words.map((w, i) => (
          <li key={w.id}>
            <button type="button" aria-current={i === index || undefined} onClick={() => go(i)}>
              <WordPicture word={w} />
              <b lang="en">{w.en}</b>
              <span className="muted">{w.vi}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
