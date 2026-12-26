import React, { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Tip } from '@/components/Biscuit'
import { Button } from '@/components/Button'
import { SpeakButton } from '@/components/SpeakButton'
import { WordPicture } from '@/components/ui'
import { hasClearImage } from '@/services/images'
import { WORDS } from '@/services/lessons'
import type { GrammarPoint, Word } from '@/types'

const PICTURED = WORDS.filter((w) => hasClearImage(w.id)).map((w) => ({ w, re: new RegExp(`\\b${w.en.replace('-', '.')}(s|es)?\\b`, 'i') }))
/** Đồ vật có trong câu, để minh hoạ ví dụ */
const inSentence = (en: string): Word | undefined => PICTURED.find(({ re }) => re.test(en))?.w

export const GrammarStep: React.FC<{ grammar: GrammarPoint[]; done: React.ReactNode }> = ({ grammar, done }) => {
  const [index, setIndex] = useState(0)
  const g = grammar[index]
  return (
    <>
      {grammar.length > 1 && (
        <div className="subtabs" role="group" aria-label="Các mẫu câu">
          {grammar.map((x, i) => (
            <button key={x.pattern} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
              <span className="num">{i + 1}</span>
              <span><b lang="en">{x.pattern}</b><small>{x.meaning}</small></span>
            </button>
          ))}
        </div>
      )}
      <div className="split">
        <section className="card grammar">
          <h2 lang="en">{g.pattern}</h2>
          <p className="grammar-vi">{g.meaning}</p>
          <p className="grammar-explain">{g.explain}</p>
          <h3>Ví dụ</h3>
          <ul>
            {g.examples.map((e) => {
              const w = inSentence(e.en)
              return (
                <li key={e.en}>
                  <SpeakButton text={e.en} />
                  <span className="grow"><b lang="en">{e.en}</b><span className="muted">{e.vi}</span></span>
                  {w && <WordPicture word={w} />}
                </li>
              )
            })}
          </ul>
        </section>
        <div className="stack">
          {g.note && <Tip>{g.note}</Tip>}
          <div className="row end">
            {index < grammar.length - 1 ? <Button big onClick={() => setIndex(index + 1)}>Mẫu câu tiếp theo <ArrowRight size={18} aria-hidden /></Button> : done}
          </div>
        </div>
      </div>
    </>
  )
}
