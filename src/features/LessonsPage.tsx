import React from 'react'
import { ArrowRight, Check, ChevronRight, Play } from 'lucide-react'
import { LinkButton } from '@/components/Button'
import { Dots, Panel, Share } from '@/components/Panel'
import { Sky } from '@/components/Sky'
import { Bar, WordPicture } from '@/components/ui'
import { LEVEL_NAMES, WEAPONS } from '@/components/weapons'
import { useLevel } from '@/hooks/useLevel'
import { useProgress } from '@/hooks/useProgress'
import { hasClearImage, wordImage } from '@/services/images'
import { LESSONS, LEVELS, WORDS, lessonNumber, lessonStats, levelWordCount, nextLesson, placeOf } from '@/services/lessons'
import { isLearned } from '@/services/srs'
import type { Lesson } from '@/types'

/** Hình đại diện của bài: ưu tiên hình rõ nghĩa */
const cover = (l: Lesson) => l.words.find((w) => hasClearImage(w.id)) ?? l.words.find((w) => wordImage(w.id)) ?? l.words[0]

export const LessonsPage: React.FC = () => {
  const { get } = useProgress()
  const [level, setLevel] = useLevel()
  const { units, lessons } = LEVELS.find((v) => v.level === level)!
  const current = nextLesson(level, get)
  const openUnit = units.find((u) => u.unit === current?.unit) ?? units[0]
  const doneIn = (list: Lesson[]) => list.filter((l) => lessonStats(l, get).done).length
  const known = WORDS.filter((w) => placeOf(w.id).level === level && isLearned(get(w.id))).length
  const all = doneIn(LESSONS)
  return (
    <>
      <Sky
        planet="hole"
        className="sky-levels"
        title="Học theo lộ trình"
        ring={{ value: doneIn(lessons), max: lessons.length, label: `Tiến độ ${level}` }}
        sun={WEAPONS[level] && <img key={level} className="sun-weapon" src={WEAPONS[level].src} alt={WEAPONS[level].name} />}
        aside={
          <Panel
            title={`Lộ trình ${level}`}
            go={{ href: '#/progress', label: 'Xem tiến trình học' }}
            tiles={[
              { label: 'Bài đã xong', value: doneIn(lessons), unit: `/${lessons.length} bài`, chart: <Dots on={lessons.map((l) => lessonStats(l, get).done)} /> },
              current
                ? { label: 'Bài kế tiếp', tone: 'ember', text: true, value: current.title, note: `Bài ${lessonNumber(current)}, ${current.words.length} từ`, href: `#/lessons/${current.id}` }
                : { label: 'Bài kế tiếp', tone: 'ember', text: true, value: 'Đã xong mọi bài', note: 'Ôn lại để nhớ lâu', href: '#/review' },
              { label: 'Từ đã nhớ', value: known.toLocaleString('vi-VN'), unit: 'từ', chart: <Share value={known} max={levelWordCount(level)} />, href: `#/words/${level}` },
              { label: 'Cả sáu cấp', tone: 'aurora', value: Math.round((all / LESSONS.length) * 100), unit: '%', note: `${all}/${LESSONS.length} bài`, href: '#/progress' },
            ]}
          />
        }
        foot={
          <div className="levels" role="group" aria-label="Chọn cấp">
            {LEVELS.map((v) => (
              <button key={v.level} type="button" aria-pressed={v.level === level} onClick={() => setLevel(v.level)}>
                {WEAPONS[v.level] && <img className="weapon" src={WEAPONS[v.level].src} alt="" />}
                <b>{v.level}</b>
                <span>{LEVEL_NAMES[v.level] ?? v.level}</span>
                <small>{doneIn(v.lessons)}/{v.lessons.length} bài</small>
                <Bar value={doneIn(v.lessons)} max={v.lessons.length} label={`Tiến độ ${v.level}`} />
              </button>
            ))}
          </div>
        }
      >
        <p className="lead">Cấp {level} {(LEVEL_NAMES[level] ?? '').toLowerCase()}: xong {doneIn(lessons)}/{lessons.length} bài.</p>
        <p>Học lần lượt từ trên xuống, nhớ được 80% số từ là xong một bài. Từ còn lại nằm trong <a href={`#/words/${level}`}>kho {levelWordCount(level)} từ {level}</a>.</p>
        {current && <div className="row"><LinkButton variant="yellow" href={`#/lessons/${current.id}`}>Vào bài {lessonNumber(current)} <ArrowRight size={18} aria-hidden /></LinkButton></div>}
      </Sky>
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
