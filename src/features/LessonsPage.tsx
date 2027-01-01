import React from 'react'
import { Check, ChevronRight, Play } from 'lucide-react'
import { Bar, PageTitle, WordPicture } from '@/components/ui'
import { useLevel } from '@/hooks/useLevel'
import { useProgress } from '@/hooks/useProgress'
import { hasClearImage, wordImage } from '@/services/images'
import { LEVELS, lessonNumber, lessonStats, levelWordCount, nextLesson } from '@/services/lessons'
import type { Lesson } from '@/types'
import a1 from '@/assets/weapons/a1.webp'
import a2 from '@/assets/weapons/a2.webp'
import b1 from '@/assets/weapons/b1.webp'
import b2 from '@/assets/weapons/b2.webp'
import c1 from '@/assets/weapons/c1.webp'
import c2 from '@/assets/weapons/c2.webp'

const WEAPONS: Record<string, { src: string; name: string }> = {
  A1: { src: a1, name: 'Karambit' }, A2: { src: a2, name: 'USP-S' }, B1: { src: b1, name: 'Desert Eagle' },
  B2: { src: b2, name: 'M4A4' }, C1: { src: c1, name: 'AK-47' }, C2: { src: c2, name: 'AWP' },
}
const NAMES: Record<string, string> = { A1: 'Bắt đầu', A2: 'Sơ cấp', B1: 'Trung cấp', B2: 'Trung cao cấp', C1: 'Cao cấp', C2: 'Thành thạo' }

/** Hình đại diện của bài: ưu tiên hình rõ nghĩa */
const cover = (l: Lesson) => l.words.find((w) => hasClearImage(w.id)) ?? l.words.find((w) => wordImage(w.id)) ?? l.words[0]

export const LessonsPage: React.FC = () => {
  const { get } = useProgress()
  const [level, setLevel] = useLevel()
  const { units } = LEVELS.find((v) => v.level === level)!
  const current = nextLesson(level, get)
  const openUnit = units.find((u) => u.unit === current?.unit) ?? units[0]
  const doneIn = (list: Lesson[]) => list.filter((l) => lessonStats(l, get).done).length
  return (
    <>
      <PageTitle kicker="Giáo trình">Học theo lộ trình</PageTitle>
      <div className="levels" role="group" aria-label="Chọn cấp">
        {LEVELS.map((v) => (
          <button key={v.level} type="button" aria-pressed={v.level === level} onClick={() => setLevel(v.level)}>
            {WEAPONS[v.level] && <img className="weapon" src={WEAPONS[v.level].src} alt={WEAPONS[v.level].name} />}
            <b className="level-name">{v.level}</b>
            <span className="grow">
              <b>{NAMES[v.level] ?? v.level}</b>
              <span>{doneIn(v.lessons)}/{v.lessons.length} bài · {levelWordCount(v.level)} từ</span>
              <Bar value={doneIn(v.lessons)} max={v.lessons.length} tone="yellow" label={`Tiến độ ${v.level}`} />
            </span>
          </button>
        ))}
      </div>
      <div className="says">
        <p>Học lần lượt từ trên xuống nhé. Nhớ được <b>80% số từ trong bài</b> là xong bài. Từ mới còn lại của cấp nằm trong <a className="link" href={`#/words/${level}`}>kho từ vựng {level} ({levelWordCount(level)} từ)</a>.</p>
      </div>
      {units.map(({ unit, lessons }, i) => {
        const done = doneIn(lessons)
        return (
          // Chỉ mở sẵn chương đang học để danh sách không quá dài
          <details key={`${level}-${unit}`} className="unit" open={unit === openUnit.unit}>
            <summary>
              <span className={`unit-no ${done === lessons.length ? 'done' : ''}`}>{i + 1}</span>
              <h2>{unit}</h2>
              <b>{done}/{lessons.length} bài</b>
              <ChevronRight size={20} aria-hidden />
            </summary>
            <ul className="lesson-list">
              {lessons.map((l) => {
                const s = lessonStats(l, get)
                const now = l === current
                return (
                  <li key={l.id}>
                    <a href={`#/lessons/${l.id}`} className={s.done ? 'done' : now ? 'now' : ''}>
                      <WordPicture word={cover(l)} />
                      <span className="grow">
                        <span className="lesson-state">Bài {lessonNumber(l)}{s.done ? ' · Đã xong' : now && s.learned ? ' · Đang học' : now ? ' · Học tiếp' : ''}</span>
                        <b>{l.title}</b>
                        <span className="muted" lang="en">{l.titleEn}</span>
                        {!s.done && s.learned > 0 && <Bar value={s.learned} max={s.total} label={`Đã nhớ ${s.learned}/${s.total} từ`} />}
                      </span>
                      <span className="lesson-go">{s.done ? <Check size={18} aria-hidden /> : now ? <Play size={18} aria-hidden /> : <ChevronRight size={18} aria-hidden />}</span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </details>
        )
      })}
    </>
  )
}
