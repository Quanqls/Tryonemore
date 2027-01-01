import { addDays, dayKey } from './srs.ts'
import type { Lesson, ProgressState, ScoreId, StepId, TalkId } from '@/types'

/**
 * XP, cấp và huy hiệu đều tính lại từ tiến độ, không lưu riêng:
 * không phải đồng bộ thêm gì và người đã học từ trước cũng có sẵn điểm.
 */
const STEP_IDS: StepId[] = ['words', 'grammar', 'practice', 'writing', 'reading', 'dictation']

const TALK_IDS: TalkId[] = ['say', 'read', 'recall', 'real']
/** "Dịch câu mỗi ngày": điểm lưu ở scores['dich-022'].translation */
const TRANSLATION_IDS: ScoreId[] = ['translation']
/** Nói như thật đạt từ mức này là coi như nói được tình huống đó */
export const TALK_PASS = 0.6

export const XP_ANSWER = 10
/** Điểm tối đa cho mỗi bước của bài, nhân với điểm cao nhất của bước đó */
export const XP_STEP = 20

export function computeXp(p: ProgressState): number {
  let xp = 0
  for (const w of Object.values(p.words)) xp += (w.correct ?? 0) * XP_ANSWER
  for (const s of Object.values(p.scores)) for (const id of [...STEP_IDS, ...TALK_IDS, ...TRANSLATION_IDS]) xp += Math.round((s[id] ?? 0) * XP_STEP)
  return xp
}

/** Lên cấp n + 1 cần n × 100 XP */
export function levelFromXp(xp: number) {
  let level = 1
  let into = xp
  while (into >= level * 100) into -= level++ * 100
  return { level, into, need: level * 100 }
}

export function longestStreak(days: string[]): number {
  const set = new Set(days)
  let best = 0
  for (const d of set) {
    const [y, m, day] = d.split('-').map(Number)
    if (set.has(addDays(-1, new Date(y, m - 1, day)))) continue
    let n = 1
    while (set.has(addDays(n, new Date(y, m - 1, day)))) n++
    best = Math.max(best, n)
  }
  return best
}

/** Các ngày gần đây, cũ nhất trước, hôm nay ở cuối */
export const recentDays = (count: number, now = new Date()) => Array.from({ length: count }, (_, i) => addDays(i - count + 1, now))

/** Còn bao nhiêu ngày tới ngày `due` (âm: đã trễ) */
export const daysUntil = (due: string, today = dayKey()) => Math.round((Date.parse(due) - Date.parse(today)) / 86_400_000)

export type BadgeIcon = 'book' | 'flame' | 'star' | 'target' | 'layers' | 'pencil' | 'headphones' | 'cap' | 'trophy' | 'mic'

export interface Badge {
  id: string
  icon: BadgeIcon
  title: string
  /** Cách đạt */
  how: string
  unit: string
  value: number
  goal: number
}

interface BadgeInput {
  progress: ProgressState
  learned: number
  /** Số bài đã xong và tổng số bài của từng cấp */
  levels: { level: string; done: number; total: number }[]
  lessons: Lesson[]
}

export function computeBadges({ progress, learned, levels, lessons }: BadgeInput): Badge[] {
  const streak = longestStreak(progress.studyDays)
  const starred = Object.values(progress.words).filter((w) => w.starred).length
  const score = (l: Lesson, step: StepId) => progress.scores[l.id]?.[step] ?? 0
  const sentences = (step: StepId, count: (l: Lesson) => number) =>
    lessons.reduce((n, l) => n + Math.round(score(l, step) * count(l)), 0)
  const talks = Object.entries(progress.scores).filter(([id, s]) => id.startsWith('talk-') && id !== 'talk-quick' && (s.real ?? 0) >= TALK_PASS).length
  const perfect = lessons.some((l) => score(l, 'practice') === 1)
  const b = (id: string, icon: BadgeIcon, title: string, how: string, value: number, goal: number, unit: string): Badge => ({
    id, icon, title, how, unit, goal, value: Math.min(value, goal),
  })
  return [
    b('first', 'book', 'Bài đầu tiên', 'Xong 1 bài', levels.reduce((n, l) => n + l.done, 0), 1, 'bài'),
    b('streak3', 'flame', 'Chuỗi 3', 'Học 3 ngày liền', streak, 3, 'ngày liền'),
    b('star5', 'star', 'Sưu tầm', 'Gắn sao 5 từ', starred, 5, 'từ gắn sao'),
    b('perfect', 'target', 'Trọn điểm', 'Đúng hết một lượt luyện tập', perfect ? 1 : 0, 1, 'lượt'),
    b('streak7', 'flame', 'Chuỗi 7', 'Học 7 ngày liền', streak, 7, 'ngày liền'),
    b('words100', 'layers', '100 từ', 'Nhớ 100 từ', learned, 100, 'từ'),
    b('write50', 'pencil', 'Cây viết', 'Viết đúng 50 câu', sentences('writing', (l) => l.writing.length), 50, 'câu đúng'),
    b('listen50', 'headphones', 'Tai thính', 'Nghe chép đúng 50 câu', sentences('dictation', (l) => l.reading.lines.length), 50, 'câu nghe chép'),
    b('talk5', 'mic', 'Dám nói', 'Nói như thật 5 tình huống', talks, 5, 'tình huống'),
    b('streak30', 'flame', 'Chuỗi 30', 'Học 30 ngày liền', streak, 30, 'ngày liền'),
    b('words500', 'layers', '500 từ', 'Nhớ 500 từ', learned, 500, 'từ'),
    ...levels.map((l, i) =>
      b(`level-${l.level}`, i === levels.length - 1 ? 'trophy' : 'cap', `Tốt nghiệp ${l.level}`, `Xong mọi bài ${l.level}`, l.done, l.total, 'bài'),
    ),
  ]
}
