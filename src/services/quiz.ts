import type { Word } from '@/types'

/** en-vi, vi-en, listen: chọn 1 trong 4 · type: nhìn nghĩa gõ từ */
export type QuestionKind = 'en-vi' | 'vi-en' | 'listen' | 'type'

export interface Question {
  word: Word
  kind: QuestionKind
  options: Word[]
}

export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]

/** "tốt, giỏi" → ["tốt", "giỏi"]; phần trong ngoặc chỉ là chú thích */
const meanings = (vi: string) =>
  vi
    .replace(/\(.*?\)/g, '')
    .split(',')
    .map((s) => s.trim())

/** Hai từ có chung một nghĩa thì không được cùng nằm trong một câu trắc nghiệm */
export const shareMeaning = (a: Word, b: Word) => {
  const m = meanings(a.vi)
  return meanings(b.vi).some((x) => m.includes(x))
}

/** Phương án nhiễu ưu tiên cùng từ loại để không đoán được nhờ loại trừ */
export function makeQuestion(word: Word, kind: QuestionKind, pool: Word[]): Question {
  if (kind === 'type') return { word, kind, options: [] }
  const others = shuffle(pool.filter((w) => w.id !== word.id && !shareMeaning(w, word)))
  const same = others.filter((w) => w.pos === word.pos)
  const rest = others.filter((w) => w.pos !== word.pos)
  return { word, kind, options: shuffle([word, ...[...same, ...rest].slice(0, 3)]) }
}

/** Bài mới: lượt đầu nhận mặt từ, lượt sau tự nhớ ra từ */
export function lessonQuestions(words: Word[], pool: Word[], audio: boolean): Question[] {
  const easy: QuestionKind[] = audio ? ['en-vi', 'listen'] : ['en-vi']
  return [
    ...shuffle(words).map((w) => makeQuestion(w, pick(easy), pool)),
    ...shuffle(words).map((w) => makeQuestion(w, pick(['vi-en', 'type']), pool)),
  ]
}

/** Ôn tập: từ còn mới thì chọn đáp án, từ đã khá nhớ thì phải tự gõ */
export function reviewQuestions(words: Word[], boxOf: (id: string) => number, pool: Word[], audio: boolean): Question[] {
  const easy: QuestionKind[] = audio ? ['en-vi', 'vi-en', 'listen'] : ['en-vi', 'vi-en']
  return shuffle(words).map((w) => makeQuestion(w, boxOf(w.id) >= 2 ? 'type' : pick(easy), pool))
}
