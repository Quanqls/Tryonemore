import React from 'react'
import { Check, ChevronRight } from 'lucide-react'
import { useProgress } from '@/hooks/useProgress'
import { LESSONS, UNITS, lessonStats } from '@/services/lessons'

export const LessonsPage: React.FC = () => {
  const { get } = useProgress()
  const current = LESSONS.find((l) => !lessonStats(l, get).done)
  return (
    <>
      <h1>Tiếng Anh A1</h1>
      <p className="lead">Học lần lượt từ trên xuống. Một bài hoàn thành khi bạn đã học ít nhất 80% số từ.</p>
      {UNITS.map(({ unit, lessons }) => (
        // Chỉ mở sẵn chương đang học để danh sách không quá dài
        <details key={unit} className="unit" open={unit === (current?.unit ?? UNITS[0].unit)}>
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
                      {s.done ? <Check size={20} aria-label="Đã hoàn thành" /> : LESSONS.indexOf(l) + 1}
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
