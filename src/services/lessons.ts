import { isLearned } from '@/services/srs'
import type { Lesson, Word, WordProgress } from '@/types'

// Mỗi bài một file. Thêm bài mới = thêm file JSON vào thư mục này (quy cách: docs/CONTENT.md).
const files = import.meta.glob<Lesson>('../data/courses/a1/*.json', { eager: true, import: 'default' })

export const LESSONS: Lesson[] = Object.keys(files)
  .sort()
  .map((k) => files[k])

export const WORDS: Word[] = LESSONS.flatMap((l) => l.words)

const BY_ID = new Map(WORDS.map((w) => [w.id, w]))
export const wordById = (id: string) => BY_ID.get(id)

/** Các chương theo đúng thứ tự xuất hiện */
export const UNITS = [...new Set(LESSONS.map((l) => l.unit))].map((unit) => ({
  unit,
  lessons: LESSONS.filter((l) => l.unit === unit),
}))

/** Hoàn thành bài khi đã học ≥ 80% số từ */
export const LESSON_PASS = 0.8

export function lessonStats(lesson: Lesson, get: (id: string) => WordProgress) {
  const learned = lesson.words.filter((w) => isLearned(get(w.id))).length
  const total = lesson.words.length
  return { learned, total, done: learned / total >= LESSON_PASS }
}
