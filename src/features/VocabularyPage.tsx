import React, { useState } from 'react'
import { Search } from 'lucide-react'
import { Button } from '@/components/Button'
import { Bars, Panel, Share } from '@/components/Panel'
import { SpeakButton } from '@/components/SpeakButton'
import { Sky, SunNumber } from '@/components/Sky'
import { Chips, StarButton, WordPicture } from '@/components/ui'
import { useLevel } from '@/hooks/useLevel'
import { useProgress } from '@/hooks/useProgress'
import { wordImage } from '@/services/images'
import { LEVELS, WORDS, levelWordCount, placeOf } from '@/services/lessons'
import { MASTER_BOX, isLearned, srsLabel } from '@/services/srs'

/** Bỏ dấu tiếng Việt để gõ "gia dinh" cũng ra "gia đình" */
const fold = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')

const PAGE = 24

export const VocabularyPage: React.FC<{ level?: string }> = ({ level }) => {
  const { get } = useProgress()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(level && LEVELS.some((v) => v.level === level) ? level : 'all')
  const [shown, setShown] = useState(PAGE)
  const q = fold(query.trim())
  const learned = WORDS.filter((w) => isLearned(get(w.id))).length
  const starred = WORDS.filter((w) => get(w.id).starred).length
  const byLevel = LEVELS.map((v) => WORDS.filter((w) => placeOf(w.id).level === v.level && isLearned(get(w.id))).length)
  const mastered = WORDS.filter((w) => (get(w.id).srs?.box ?? 0) >= MASTER_BOX).length
  const [mine] = useLevel()
  const pick = (id: string) => ({ onClick: () => { setFilter(id); setShown(PAGE) }, pressed: filter === id })
  const inFilter = (id: string) => {
    if (filter === 'all') return true
    if (filter === 'learned') return isLearned(get(id))
    if (filter === 'starred') return !!get(id).starred
    return placeOf(id).level === filter
  }
  const list = WORDS.filter((w) => inFilter(w.id) && (fold(w.en).includes(q) || fold(w.vi).includes(q)))
    // Từ khớp ngay đầu lên trước: gõ "egg" thì egg đứng đầu
    .sort((a, b) => (q ? Number(fold(b.en).startsWith(q)) - Number(fold(a.en).startsWith(q)) : 0))

  return (
    <>
      <Sky
        planet="uranus"
        className="sky-words"
        title="Kho từ vựng"
        ring={{ value: learned, max: WORDS.length, label: 'Số từ đã học' }}
        sun={<SunNumber top="Đã học" bottom={`trong ${WORDS.length.toLocaleString('vi-VN')} từ`}>{learned.toLocaleString('vi-VN')}</SunNumber>}
        aside={
          <Panel
            title="Từ của bạn"
            tiles={[
              { label: 'Đã học mọi cấp', value: learned.toLocaleString('vi-VN'), unit: 'từ', chart: <Bars values={byLevel} />, ...pick('learned') },
              { label: 'Gắn sao', tone: 'ember', value: starred, unit: 'từ', note: starred ? 'Bấm để xem lại' : 'Bấm sao ở góc hình', ...pick('starred') },
              { label: `Cấp ${mine} của bạn`, value: levelWordCount(mine).toLocaleString('vi-VN'), unit: 'từ', chart: <Share value={byLevel[LEVELS.findIndex((v) => v.level === mine)]} max={levelWordCount(mine)} />, ...pick(mine) },
              { label: 'Đã thuộc', tone: 'aurora', value: mastered.toLocaleString('vi-VN'), unit: 'từ', note: `đúng ${MASTER_BOX} lần liền trở lên` },
            ]}
          />
        }
      >
        <label className="search">
          <Search size={22} aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setShown(PAGE)
            }}
            placeholder="Tìm tiếng Anh hoặc tiếng Việt"
            aria-label="Tìm từ"
          />
        </label>
      </Sky>
      <Chips
        label="Lọc từ"
        value={filter}
        onChange={(f) => {
          setFilter(f)
          setShown(PAGE)
        }}
        items={[
          { id: 'all', label: 'Tất cả', count: WORDS.length },
          ...LEVELS.map((v) => ({ id: v.level, label: v.level, count: levelWordCount(v.level) })),
          { id: 'learned', label: 'Đã học', count: learned },
          { id: 'starred', label: 'Gắn sao', count: starred },
        ]}
      />
      {list.length ? (
        <ul className="vocab">
          {list.slice(0, shown).map((w) => {
            const { level: lv, number } = placeOf(w.id)
            return (
              <li key={w.id}>
                <WordPicture word={w} />
                <StarButton word={w} />
                <div className="row nowrap">
                  <span className="grow"><b lang="en">{w.en}</b><span className="ipa">/{w.ipa}/</span></span>
                  <SpeakButton text={w.en} />
                </div>
                <p>{w.vi}</p>
                <small className="muted">{lv} · {number ? `Bài ${number}` : 'Kho từ vựng'} · {srsLabel(get(w.id))}</small>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="empty">
          <span className="fan" aria-hidden="true">{WORDS.filter((w) => wordImage(w.id)).slice(4, 7).map((w) => <WordPicture key={w.id} word={w} />)}</span>
          <p>{filter === 'starred' && !q ? 'Chưa có từ nào gắn sao. Bấm ngôi sao ở góc hình để lưu từ vào đây.' : filter === 'learned' && !q ? 'Chưa có từ nào đã học. Vào Giáo trình học bài đầu tiên nhé.' : `Không có từ nào khớp với “${query.trim()}”. Thử gõ ngắn hơn hoặc tìm bằng tiếng Việt.`}</p>
          <Button variant="outline" onClick={() => { setQuery(''); setFilter('all') }}>Xem tất cả từ</Button>
        </div>
      )}
      {list.length > shown && <div className="row center"><Button variant="outline" onClick={() => setShown(shown + PAGE)}>Xem thêm từ</Button></div>}
    </>
  )
}
