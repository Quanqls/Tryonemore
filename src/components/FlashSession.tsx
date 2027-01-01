import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import { Button } from '@/components/Button'
import { FlipButton } from '@/components/FlipButton'
import { deck, reveal } from '@/components/reveal'
import { SpeakButton } from '@/components/SpeakButton'
import { Focus, WordPicture } from '@/components/ui'
import { useProgress } from '@/hooks/useProgress'
import { wordImage } from '@/services/images'
import { sfx } from '@/services/sound'
import { speak } from '@/services/speech'
import type { Word } from '@/types'

/**
 * Lật thẻ: xem từ, đoán nghĩa, lật ra kiểm tra. Người học tự chấm nên không tính vào lịch ôn;
 * từ chưa nhớ quay lại ở cuối lượt. onFinish nhận tỉ lệ từ nhớ ngay lần đầu.
 */
export const FlashSession: React.FC<{ words: Word[]; onFinish: (score: number) => void; onExit: () => void }> = ({ words, onFinish, onExit }) => {
  const { touch } = useProgress()
  const [queue, setQueue] = useState(words)
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [firstTry, setFirstTry] = useState(0)
  const word = queue[index]

  useEffect(() => speak(word.en), [index, word])

  const card = useRef<HTMLButtonElement>(null)
  const opening = useRef<(() => void) | null>(null)
  const pressing = useRef(0)
  const [down, setDown] = useState(false)

  const frame = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => deck(frame.current!, card.current!), [index])

  // Sang thẻ khác hay thoát thì hiệu ứng dọn ngay
  useLayoutEffect(() => () => {
    window.clearTimeout(pressing.current)
    opening.current?.()
  }, [index])

  const flip = () => {
    opening.current?.()
    opening.current = null
    // Bấm thẳng vào thẻ trong lúc nút đang lún thì không lật hai lần
    window.clearTimeout(pressing.current)
    setDown(false)
    if (card.current) opening.current = reveal(card.current, open ? -1 : 1)
    if (!open && opening.current) sfx.reveal()
    else sfx.flip()
    setOpen(!open)
  }
  // Lá bài lật sang át bích, cả khi lật bằng phím cách, rồi mới đổi mặt thẻ từ
  const launch = () => {
    if (down) return
    setDown(true)
    sfx.flip()
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    pressing.current = window.setTimeout(() => {
      setDown(false)
      flip()
    }, calm ? 110 : 420)
  }
  const rate = (known: boolean) => {
    touch()
    const right = firstTry + (known && index < words.length ? 1 : 0)
    const list = known ? queue : [...queue, word]
    if (index + 1 >= list.length) {
      sfx.complete()
      onFinish(right / words.length)
      return
    }
    setFirstTry(right)
    setQueue(list)
    setIndex(index + 1)
    setOpen(false)
  }

  // Phím cách lật thẻ, 1 = chưa nhớ, 2 = nhớ rồi
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
      if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        if (open) flip()
        else launch()
      } else if (open && e.key === '1') rate(false)
      else if (open && e.key === '2') rate(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <Focus value={index} max={queue.length} label={`${index + 1}/${queue.length}`} onExit={onExit}>
      <p className="ask">{open ? 'Bạn có nhớ đúng không?' : 'Đoán nghĩa rồi bấm vào thẻ để lật'}</p>
      <div ref={frame} className="flash">
        <i className="peek-up" aria-hidden="true" />
        <i className="peek-down" aria-hidden="true" />
        <button ref={card} type="button" className="flash-card" onClick={flip} aria-label={open ? 'Lật về mặt trước' : 'Lật thẻ xem nghĩa'}>
          {open && wordImage(word.id) && <WordPicture word={word} eager />}
          <b className="prompt" lang="en">{word.en}</b>
          <span className="ipa big">/{word.ipa}/</span>
          {open && (
            <>
              <b className="flash-vi">{word.vi}</b>
              {word.example && (
                <>
                  <span lang="en">{word.example.en}</span>
                  <span className="muted">{word.example.vi}</span>
                </>
              )}
            </>
          )}
        </button>
        <SpeakButton text={word.en} solid />
      </div>
      <div className="row center">
        {open ? (
          <>
            <Button variant="outline" big onClick={() => rate(false)}><RotateCcw size={18} aria-hidden /> Chưa nhớ</Button>
            <Button variant="green" big onClick={() => rate(true)}><Check size={18} aria-hidden /> Nhớ rồi</Button>
          </>
        ) : (
          <FlipButton label="Lật thẻ" down={down} onClick={launch} />
        )}
      </div>
    </Focus>
  )
}
