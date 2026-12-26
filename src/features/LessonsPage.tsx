import React from 'react'
import { Check, ChevronRight } from 'lucide-react'
import { useLevel } from '@/hooks/useLevel'
import { useProgress } from '@/hooks/useProgress'
import { LEVELS, lessonStats, nextLesson } from '@/services/lessons'

export const LessonsPage: React.FC = () => {
  const { get } = useProgress()
  const [level, setLevel] = useLevel()
  const { lessons: all, units } = LEVELS.find((v) => v.level === level)!
  const current = nextLesson(level, get)
  const openUnit = units.find((u) => u.unit === current?.unit) ?? units[0]
  return (
    <>
      <h1>Tiếng Anh {level}</h1>
      <div className="levels" role="group" aria-label="Chọn cấp">
        {LEVELS.map((v) => (
          <button key={v.level} type="button" aria-pressed={v.level === level} onClick={() => setLevel(v.level)}>
            {v.level} <span>{v.lessons.filter((l) => lessonStats(l, get).done).length}/{v.lessons.length} bài</span>
          </button>
        ))}
      </div>
      <p className="lead">Học lần lượt từ trên xuống. Một bài hoàn thành khi bạn đã học ít nhất 80% số từ.</p>
      {units.map(({ unit, lessons }) => (
        // Chỉ mở sẵn chương đang học để danh sách không quá dài
        <details key={`${level}-${unit}`} className="unit" open={unit === openUnit.unit}>
          <summary>
            <h2>{unit}</h2>
            <span className="muted">
              {lessons.filter((l) => lessonStats(l, get).done).length}/{lessons.length} bài
            </span>
          </summary>
          <ul className="lesson-list">
            {lessons.map((l) => {
              const s = lessonStats(l, get)
              return (
                <li key={l.id}>
                  <a href={`#/lessons/${l.id}`}>
                    <span className={`num ${s.done ? 'done' : ''}`}>
                      {s.done ? <Check size={20} aria-label="Đã hoàn thành" /> : all.indexOf(l) + 1}
                    </span>
                    <span className="grow">
                      <b>{l.title}</b>
                      <span className="muted" lang="en">{l.titleEn}</span>
                    </span>
                    <span className="muted">{s.learned}/{s.total} từ</span>
                    <ChevronRight size={20} aria-hidden />
                  </a>
                </li>
              )
            })}
          </ul>
        </details>
      ))}
    </>
  )
}
