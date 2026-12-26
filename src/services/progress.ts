import { dayKey, nextSrs } from './srs.ts'
import type { ProgressState, ScoreId } from '@/types'

export const EMPTY_PROGRESS: ProgressState = { words: {}, studyDays: [], scores: {} }

const markToday = (days: string[]) => {
  const t = dayKey()
  return days.includes(t) ? days : [...days, t].slice(-400)
}

export function answerWord(p: ProgressState, id: string, correct: boolean): ProgressState {
  const t = dayKey()
  const w = p.words[id] ?? {}
  return {
    ...p,
    words: {
      ...p.words,
      [id]: {
        ...w,
        ...(correct ? { correct: (w.correct ?? 0) + 1 } : { wrong: (w.wrong ?? 0) + 1 }),
        srs: nextSrs(w.srs, correct),
      },
    },
    studyDays: markToday(p.studyDays),
    daily: { date: t, count: (p.daily?.date === t ? p.daily.count : 0) + 1 },
  }
}

/** Có học hôm nay nhưng không chấm điểm (lật thẻ tự kiểm tra): không đổi lịch ôn */
export const touchToday = (p: ProgressState): ProgressState => ({
  ...p,
  studyDays: markToday(p.studyDays),
  daily: { date: dayKey(), count: (p.daily?.date === dayKey() ? p.daily.count : 0) + 1 },
})

export function saveScore(p: ProgressState, lessonId: string, step: ScoreId, score: number): ProgressState {
  const best = Math.max(p.scores[lessonId]?.[step] ?? 0, score)
  return {
    ...p,
    scores: { ...p.scores, [lessonId]: { ...p.scores[lessonId], [step]: best } },
    studyDays: markToday(p.studyDays),
  }
}

/** Số ngày học liên tiếp. Hôm nay chưa học thì vẫn giữ chuỗi tính tới hôm qua. */
export function computeStreak(days: string[], now = new Date()): number {
  const set = new Set(days)
  const d = new Date(now)
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (set.has(dayKey(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** Đọc tiến độ dạng JSON (file sao lưu, bản trên tài khoản); trả về null nếu không đúng dạng */
export function readProgress(text: string): ProgressState | null {
  try {
    const x: unknown = JSON.parse(text)
    if (!isObj(x) || !isObj(x.words) || !isObj(x.scores) || !Array.isArray(x.studyDays)) return null
    if (!x.studyDays.every((d) => typeof d === 'string')) return null
    if (!Object.values(x.scores).every(isObj)) return null
    const srsOk = (s: unknown) =>
      s === undefined || (isObj(s) && Number.isInteger(s.box) && (s.box as number) >= 0 && (s.box as number) <= 6 && typeof s.due === 'string')
    if (!Object.values(x.words).every((w) => isObj(w) && srsOk(w.srs))) return null
    return x as unknown as ProgressState
  } catch {
    return null
  }
}
