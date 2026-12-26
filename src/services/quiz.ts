import type { Word } from '@/types'

/** en-vi, vi-en, listen: chọn 1 trong 4 · picture: chọn 1 trong 4 hình · type: nhìn nghĩa gõ từ */
export type QuestionKind = 'en-vi' | 'vi-en' | 'listen' | 'picture' | 'type'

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

/** Câu chọn hình; từ không có hình đủ rõ thì chuyển sang chọn nghĩa */
export function pictureQuestion(word: Word, pool: Word[], clear: (id: string) => boolean): Question {
  if (!clear(word.id)) return makeQuestion(word, 'en-vi', pool)
  return makeQuestion(word, 'picture', pool.filter((w) => clear(w.id)))
}

export type Way = 'pick' | 'listen' | 'type' | 'mix'

/** Một lượt luyện theo cách đã chọn. `audio`: trình duyệt đọc được tiếng Anh. */
export function wayQuestions(way: Way, words: Word[], pool: Word[], clear: (id: string) => boolean, audio: boolean): Question[] {
  const mix: QuestionKind[] = ['en-vi', 'vi-en', 'type', 'picture', ...(audio ? (['listen'] as const) : [])]
  return shuffle(words).map((w) => {
    const kind = way === 'mix' ? pick(mix) : way === 'pick' ? 'picture' : way
    return kind === 'picture' ? pictureQuestion(w, pool, clear) : makeQuestion(w, kind, pool)
  })
}

/** Ôn tập: từ còn mới thì chọn đáp án, từ đã khá nhớ thì phải tự gõ */
export function reviewQuestions(words: Word[], boxOf: (id: string) => number, pool: Word[], audio: boolean): Question[] {
  const easy: QuestionKind[] = audio ? ['en-vi', 'vi-en', 'listen'] : ['en-vi', 'vi-en']
  return shuffle(words).map((w) => makeQuestion(w, boxOf(w.id) >= 2 ? 'type' : pick(easy), pool))
}

/** Thẻ từ để ghép câu: các từ của câu cộng vài từ gây nhiễu lấy từ câu khác, đã xáo */
export function sentenceTiles(en: string, others: string[], extra = 2): string[] {
  const split = (s: string) => s.split(/\s+/).map((w) => w.replace(/[.?!,]+$/, '')).filter(Boolean)
  const own = split(en)
  const has = new Set(own.map((w) => w.toLowerCase()))
  const noise: string[] = []
  for (const w of shuffle(others.flatMap(split))) {
    // Bỏ tên riêng và chữ đầu câu cho khỏi lộ
    if (noise.length >= extra) break
    if (/^[a-z]/.test(w) && !has.has(w)) {
      has.add(w)
      noise.push(w)
    }
  }
  return shuffle([...own, ...noise])
}
