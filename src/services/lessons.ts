import { isLearned } from '@/services/srs'
import type { Lesson, Word, WordProgress } from '@/types'

// Mỗi bài một file. Mỗi cấp một thư mục (a1, a2). Thêm bài mới = thêm file JSON (quy cách: docs/CONTENT.md).
const files = import.meta.glob<Lesson>('../data/courses/*/*.json', { eager: true, import: 'default' })

export const LESSONS: Lesson[] = Object.keys(files)
  .sort()
  .map((k) => files[k])

export const WORDS: Word[] = LESSONS.flatMap((l) => l.words)

const BY_ID = new Map(WORDS.map((w) => [w.id, w]))
export const wordById = (id: string) => BY_ID.get(id)

const levelOfKey = (k: string) => k.split('/').at(-2)!.toUpperCase()

/** Các cấp A1, A2…, mỗi cấp gồm các chương theo đúng thứ tự xuất hiện */
export const LEVELS = [...new Set(Object.keys(files).sort().map(levelOfKey))].map((level) => {
  const lessons = Object.keys(files).filter((k) => levelOfKey(k) === level).sort().map((k) => files[k])
  const units = [...new Set(lessons.map((l) => l.unit))].map((unit) => ({ unit, lessons: lessons.filter((l) => l.unit === unit) }))
  return { level, lessons, units }
})

export const levelOf = (lesson: Lesson) => LEVELS.find((v) => v.lessons.includes(lesson))!.level

/** Bài nên học tiếp: bài chưa xong đầu tiên của cấp đang chọn, hết cấp đó thì tới các cấp còn lại */
export function nextLesson(level: string, get: (id: string) => WordProgress): Lesson | undefined {
  const undone = (l: Lesson) => !lessonStats(l, get).done
  return LEVELS.find((v) => v.level === level)?.lessons.find(undone) ?? LESSONS.find(undone)
}

/** Hoàn thành bài khi đã học ≥ 80% số từ */
export const LESSON_PASS = 0.8

export function lessonStats(lesson: Lesson, get: (id: string) => WordProgress) {
  const learned = lesson.words.filter((w) => isLearned(get(w.id))).length
  const total = lesson.words.length
  return { learned, total, done: learned / total >= LESSON_PASS }
}

/** Từ thuộc bài nào: cấp và số thứ tự bài trong cấp */
const PLACE = new Map(LEVELS.flatMap((v) => v.lessons.flatMap((l, i) => l.words.map((w) => [w.id, { level: v.level, number: i + 1 }] as const))))
export const placeOf = (wordId: string) => PLACE.get(wordId)!

export function lessonNumber(lesson: Lesson) {
  const v = LEVELS.find((x) => x.lessons.includes(lesson))!
  return v.lessons.indexOf(lesson) + 1
}
