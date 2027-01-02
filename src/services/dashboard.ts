import { MASTER_BOX, SRS_LABELS, addDays, dayKey, isDue, isLearned, isMastered } from './srs.ts'
import { daysUntil, longestStreak, recentDays } from './stats.ts'
import type { ProgressState, ScoreId } from '@/types'

/** Các kỹ năng trên bảng tiến trình, lấy từ điểm cao nhất của từng bài */
const SKILLS = [
  { id: 'practice', title: 'Luyện từ', unit: 'bài', href: '#/practice' },
  { id: 'writing', title: 'Viết câu', unit: 'bài', href: '#/lessons' },
  { id: 'reading', title: 'Đọc hiểu', unit: 'bài', href: '#/lessons' },
  { id: 'dictation', title: 'Nghe chép', unit: 'bài', href: '#/dictation' },
  { id: 'real', title: 'Giao tiếp', unit: 'tình huống', href: '#/talk' },
  { id: 'translation', title: 'Dịch câu', unit: 'ngày', href: '#/dich' },
] as const satisfies readonly { id: ScoreId; title: string; unit: string; href: string }[]

export const DUE_DAYS = 14
export const SKY_WEEKS = 26

/** Gom mọi con số cho bảng tiến trình. `levels`: id các từ của từng cấp, theo thứ tự cấp */
export function computeDashboard(progress: ProgressState, levels: { level: string; ids: string[] }[], now = new Date()) {
  const { words, scores, studyDays } = progress
  const today = dayKey(now)
  const known = new Set(levels.flatMap((l) => l.ids))
  const entries = Object.entries(words).filter(([id]) => known.has(id))

  const byLevel = levels.map(({ level, ids }) => {
    const learned = ids.filter((id) => words[id] && isLearned(words[id])).length
    return { level, learned, total: ids.length, share: ids.length ? learned / ids.length : 0 }
  })
  const learned = byLevel.reduce((n, l) => n + l.learned, 0)

  const boxes = SRS_LABELS.map((label, box) => ({ label, count: entries.filter(([, w]) => w.srs?.box === box).length }))

  const due = Array.from({ length: DUE_DAYS }, (_, i) => ({ day: addDays(i, now), count: 0 }))
  for (const [, w] of entries) {
    if (!w.srs) continue
    // Từ quá hạn dồn hết vào hôm nay
    const day = isDue(w, today) ? 0 : daysUntil(w.srs.due, today)
    if (day < DUE_DAYS) due[day].count++
  }

  let right = 0
  let wrong = 0
  for (const w of Object.values(words)) {
    right += w.correct ?? 0
    wrong += w.wrong ?? 0
  }

  const skills = SKILLS.map((s) => {
    const list = Object.values(scores).map((x) => x[s.id]).filter((x) => x !== undefined)
    return { ...s, done: list.length, average: list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0 }
  })

  // Từ sai nhiều mà vẫn chưa nhớ chắc
  const weak = entries
    .filter(([, w]) => (w.wrong ?? 0) >= 2 && (w.srs?.box ?? 0) < MASTER_BOX)
    .sort(([, a], [, b]) => b.wrong! - a.wrong! || (a.correct ?? 0) - (b.correct ?? 0))
    .slice(0, 5)
    .map(([id, w]) => ({ id, wrong: w.wrong! }))

  // Cột cuối là tuần này, mỗi cột từ thứ hai tới chủ nhật
  const weekday = (now.getDay() + 6) % 7
  const studied = new Set(studyDays)
  const days = recentDays((SKY_WEEKS - 1) * 7 + weekday + 1, now)
  const sky = days.map((day, i) => ({ day, on: studied.has(day), linked: studied.has(day) && studied.has(days[i + 1]) && i % 7 !== 6 }))

  return {
    learned,
    mastered: entries.filter(([, w]) => isMastered(w)).length,
    byLevel,
    boxes,
    due,
    accuracy: right + wrong ? right / (right + wrong) : null,
    answers: right + wrong,
    skills,
    weak,
    sky,
    days: studyDays.length,
    longest: longestStreak(studyDays),
    /** Số từ nhớ thêm trong mỗi ngày có học; chưa đủ dữ liệu thì bỏ trống */
    pace: studyDays.length >= 3 && learned >= 10 ? learned / studyDays.length : null,
  }
}
