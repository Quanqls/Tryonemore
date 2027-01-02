import React, { useLayoutEffect, useRef } from 'react'
import { turn, type Turn } from '@/components/flip'
import { SpeakButton } from '@/components/SpeakButton'
import { WordPicture } from '@/components/ui'
import { wordImage } from '@/services/images'
import type { Word } from '@/types'

/** Hoa văn đồng tâm kiểu khắc tiền, cùng họ với con dấu tròn sau lưng lá bài */
const rosette = (petals: number, outer: number, inner: number) =>
  Array.from({ length: 361 }, (_, i) => {
    const a = (i * Math.PI) / 180
    const r = (outer + inner) / 2 + ((outer - inner) / 2) * Math.cos(a * petals)
    return `${i ? 'L' : 'M'}${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`
  }).join('') + 'Z'
const ROSETTES = [rosette(36, 98, 86), rosette(36, 86, 98), rosette(24, 82, 62), rosette(24, 62, 82), rosette(12, 58, 30)]

const Seal = () => (
  <svg className="deck-seal" viewBox="-100 -100 200 200" aria-hidden="true">
    {ROSETTES.map((d, i) => <path key={i} d={d} />)}
    <circle r="99" />
    <circle r="27" />
  </svg>
)

/** Khung khắc: hai đường viền và bốn góc cuốn */
const Engraving = () => (
  <span className="deck-frame" aria-hidden="true">
    {[0, 1, 2, 3].map((i) => (
      <svg key={i} viewBox="0 0 48 48">
        <path pathLength="1" d="M2 46V14C2 7 7 2 14 2H46" />
        <path pathLength="1" d="M8 34V18c0-6 4-10 10-10h16M8 24c9 0 16-7 16-16" />
        <path className="gem" d="M14 10l4 4-4 4-4-4z" />
      </svg>
    ))}
  </span>
)

const Index: React.FC<{ word: Word }> = ({ word }) => (
  <>
    {['top', 'bottom'].map((at) => (
      <span key={at} className={`deck-index ${at}`} aria-hidden="true">
        <b>{word.en.charAt(0).toUpperCase()}</b>♠
      </span>
    ))}
  </>
)

/** Cỡ chữ của từ tiếng Anh (cqw): từ dài thì thu nhỏ vừa bề ngang lá bài, không để gãy giữa từ */
const wordSize = (en: string) => {
  const widest = Math.max(...(en.match(/[^\s-]+-?/g) ?? [en]).map((part) => [...part].reduce((w, c) => w + (/[mwMW]/.test(c) ? 0.76 : /[iljI.,'’!]/.test(c) ? 0.25 : /[tfr]/.test(c) ? 0.35 : /[A-Z]/.test(c) ? 0.53 : 0.48), 0)))
  return Math.min(19, 75 / widest)
}

/**
 * Lá bài từ vựng: mặt trước đen khắc vàng có từ tiếng Anh, mặt sau trắng ngà có nghĩa.
 * Cả hai mặt luôn nằm sẵn trên một lá có bề dày, nên lật là xoay thật, không đổi nội dung giữa chừng.
 */
export const FlipCard: React.FC<{ word: Word; open: boolean; left: number; onFlip: () => void }> = ({ word, open, left, onFlip }) => {
  const stage = useRef<HTMLDivElement>(null)
  const tilt = useRef<HTMLDivElement>(null)
  const turning = useRef<Turn | null>(null)
  const was = useRef(open)

  useLayoutEffect(() => {
    if (was.current === open) return
    was.current = open
    const now = turning.current?.angle()
    turning.current?.stop()
    turning.current = null
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    turning.current = turn(stage.current!, now ?? (open ? 0 : 180), open ? 180 : 0)
  }, [open])
  useLayoutEffect(() => () => turning.current?.stop(), [])

  // Lá bài nghiêng theo con trỏ hoặc ngón tay, ánh kim chạy theo
  const lean = (e: React.PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) - 0.5
    const y = Math.min(1, Math.max(0, (e.clientY - box.top) / box.height)) - 0.5
    tilt.current!.style.setProperty('--x', x.toFixed(3))
    tilt.current!.style.setProperty('--y', y.toFixed(3))
    tilt.current!.classList.add('held')
  }
  const drop = () => {
    tilt.current!.style.removeProperty('--x')
    tilt.current!.style.removeProperty('--y')
    tilt.current!.classList.remove('held')
  }

  return (
    <div ref={stage} className={open ? 'deck open' : 'deck'}>
      {/* Xấp bài còn lại lộ mép bên dưới */}
      {left > 1 && <i className="deck-under far" aria-hidden="true" />}
      {left > 0 && <i className="deck-under" aria-hidden="true" />}
      <i className="deck-shadow" aria-hidden="true" />
      <div ref={tilt} className="deck-tilt" onClick={onFlip} onPointerMove={lean} onPointerDown={lean} onPointerLeave={drop} onPointerUp={(e) => e.pointerType !== 'mouse' && drop()} onPointerCancel={drop}>
        <div className="deck-rotor">
          <div className="deck-face front" aria-hidden={open}>
            <Seal />
            <Engraving />
            <Index word={word} />
            <b className="deck-word" lang="en" style={{ fontSize: `${wordSize(word.en).toFixed(1)}cqw` }}>{word.en}</b>
            <span className="deck-ipa">/{word.ipa}/</span>
            <i className="deck-glare" aria-hidden="true" />
            <i className="deck-sweep" aria-hidden="true" />
          </div>
          <i className="deck-edge" aria-hidden="true" />
          <i className="deck-edge" aria-hidden="true" />
          <i className="deck-edge" aria-hidden="true" />
          <div className="deck-face back" aria-hidden={!open}>
            <Engraving />
            <Index word={word} />
            {wordImage(word.id) && <WordPicture word={word} eager />}
            <span className="deck-term"><b lang="en">{word.en}</b> /{word.ipa}/</span>
            <b className="deck-vi">{word.vi}</b>
            {word.example && (
              <span className="deck-example">
                <span lang="en">{word.example.en}</span>
                <span>{word.example.vi}</span>
              </span>
            )}
            <i className="deck-glare" aria-hidden="true" />
            <i className="deck-sweep" aria-hidden="true" />
          </div>
        </div>
        {/* Nút cho bàn phím và trình đọc màn hình; cú bấm vào đâu trên lá cũng nổi lên deck-tilt */}
        <button type="button" className="deck-hit" aria-label={open ? 'Lật về mặt trước' : 'Lật thẻ xem nghĩa'} />
      </div>
      <SpeakButton text={word.en} solid />
    </div>
  )
}
