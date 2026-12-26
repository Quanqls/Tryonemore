import React, { useState } from 'react'
import { WordRow } from '@/components/WordRow'
import { useProgress } from '@/hooks/useProgress'
import { WORDS } from '@/services/lessons'

/** Bỏ dấu tiếng Việt để gõ "gia dinh" cũng ra "gia đình" */
const fold = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')

export const VocabularyPage: React.FC = () => {
  const { get } = useProgress()
  const [query, setQuery] = useState('')
  const [starred, setStarred] = useState(false)
  const q = fold(query.trim())
  const list = WORDS.filter((w) => (!starred || get(w.id).starred) && (fold(w.en).includes(q) || fold(w.vi).includes(q)))

  return (
    <>
      <h1>Từ vựng</h1>
      <div className="row search">
        <input
          className="field"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm tiếng Anh hoặc tiếng Việt"
          aria-label="Tìm từ"
        />
        <label className="check">
          <input type="checkbox" checked={starred} onChange={(e) => setStarred(e.target.checked)} /> Chỉ từ gắn sao
        </label>
      </div>
      {list.length ? (
        <ul className="words">{list.map((w) => <WordRow key={w.id} word={w} />)}</ul>
      ) : (
        <p className="lead">{starred && !q ? 'Chưa có từ nào gắn sao. Bấm ngôi sao cạnh một từ để lưu vào đây.' : 'Không tìm thấy từ nào khớp.'}</p>
      )}
    </>
  )
}
