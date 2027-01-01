import { isLearned } from '@/services/srs'
import type { Lesson, Word, WordProgress } from '@/types'

// Mỗi bài một file. Mỗi cấp một thư mục (a1, a2). Thêm bài mới = thêm file JSON (quy cách: docs/CONTENT.md).
const files = import.meta.glob<Lesson>('../data/courses/*/*.json', { eager: true, import: 'default' })

export const LESSONS: Lesson[] = Object.keys(files)
  .sort()
  .map((k) => files[k])

// Kho từ vựng bổ sung cho các cấp A1–C2 (src/data/banks): từ chọn theo CEFR-J, Octanove C1/C2 và bộ Oxford 5000 (venglish.org).
const bankFiles = import.meta.glob<{ level: string; words: Word[] }>('../data/banks/*.json', { eager: true, import: 'default' })
export const BANKS: { level: string; words: Word[] }[] = Object.keys(bankFiles).sort().map((k) => bankFiles[k])
export const bankWordsOf = (level: string) => BANKS.find((b) => b.level === level)?.words ?? []

export const WORDS: Word[] = [...LESSONS.flatMap((l) => l.words), ...BANKS.flatMap((b) => b.words)]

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

/** Tổng số từ của một cấp: từ trong bài học cộng kho từ vựng của cấp */
export const levelWordCount = (level: string) =>
  LESSONS.filter((l) => levelOf(l) === level).reduce((n, l) => n + l.words.length, 0) + bankWordsOf(level).length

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

/** Từ thuộc bài nào: cấp và số thứ tự bài trong cấp (number = 0: từ trong kho từ vựng, không thuộc bài nào) */
const PLACE = new Map<string, { level: string; number: number }>()
for (const v of LEVELS) v.lessons.forEach((l, i) => l.words.forEach((w) => PLACE.set(w.id, { level: v.level, number: i + 1 })))
for (const b of BANKS) for (const w of b.words) PLACE.set(w.id, { level: b.level, number: 0 })
export const placeOf = (wordId: string) => PLACE.get(wordId)!

export function lessonNumber(lesson: Lesson) {
  const v = LEVELS.find((x) => x.lessons.includes(lesson))!
  return v.lessons.indexOf(lesson) + 1
}
