import { EMPTY_PROGRESS, readProgress } from './progress.ts'
import type { ProgressState, ScoreId, SrsState, StoredProgress, WordProgress } from '@/types'

/**
 * Đồng bộ tiến độ giữa máy này và tài khoản (logic thuần, không phụ thuộc Firebase).
 *
 * Gộp ba chiều: `base` là bản lần cuối hai bên giống nhau. Mục nào chỉ một bên đổi thì lấy bên đó
 * (nên bỏ sao, trả lời sai cũng được giữ), cả hai cùng đổi thì lấy phần tiến xa hơn.
 * Lần đầu đăng nhập chưa có base thì mọi mục khác nhau đều coi như cả hai cùng đổi.
 */

type Rec<T> = Record<string, T>

/** JSON với khoá đã sắp xếp, để so sánh không phụ thuộc thứ tự khoá */
const canonical = (x: unknown): string =>
  JSON.stringify(x, (_, v: unknown) =>
    typeof v === 'object' && v !== null && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v,
  ) ?? ''

export const same = (a: unknown, b: unknown) => a === b || canonical(a) === canonical(b)

function pick<T>(base: T | undefined, local: T | undefined, remote: T | undefined, both: (l: T, r: T) => T): T | undefined {
  if (same(local, remote) || same(remote, base)) return local
  if (same(local, base)) return remote
  if (local === undefined || remote === undefined) return local ?? remote
  return both(local, remote)
}

function pickMap<T>(base: Rec<T> = {}, local: Rec<T> = {}, remote: Rec<T> = {}, both: (l: T, r: T, b?: T) => T): Rec<T> {
  const out: Rec<T> = {}
  for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const v = pick(base[k], local[k], remote[k], (l, r) => both(l, r, base[k]))
    if (v !== undefined) out[k] = v
  }
  return out
}

const larger = (a: number, b: number) => Math.max(a, b)

/** Hộp cao hơn; cùng hộp thì ngày đến hạn muộn hơn */
const furtherSrs = (a: SrsState, b: SrsState) => ((a.box !== b.box ? a.box > b.box : a.due >= b.due) ? a : b)

function mergeWord(l: WordProgress, r: WordProgress, b: WordProgress = {}): WordProgress {
  const out: WordProgress = { ...r, ...l }
  const set = <K extends keyof WordProgress>(k: K, v: WordProgress[K]) => {
    if (v === undefined) delete out[k]
    else out[k] = v
  }
  set('starred', pick(b.starred, l.starred, r.starred, (x, y) => x || y))
  set('correct', pick(b.correct, l.correct, r.correct, larger))
  set('wrong', pick(b.wrong, l.wrong, r.wrong, larger))
  set('srs', pick(b.srs, l.srs, r.srs, furtherSrs))
  return out
}

export function mergeProgress(base: ProgressState | undefined, local: ProgressState, remote: ProgressState): ProgressState {
  const b = base ?? EMPTY_PROGRESS
  const daily = pick(b.daily, local.daily, remote.daily, (l, r) =>
    l.date !== r.date ? (l.date > r.date ? l : r) : { date: l.date, count: Math.max(l.count, r.count) },
  )
  // Giữ cả những mục bản app này chưa biết (máy kia có thể đang chạy bản mới hơn)
  const out: ProgressState = {
    ...remote,
    ...local,
    words: pickMap(b.words, local.words, remote.words, mergeWord),
    studyDays: pick(b.studyDays, local.studyDays, remote.studyDays, (l, r) => [...new Set([...l, ...r])].sort().slice(-400)) ?? [],
    scores: pickMap<Partial<Record<ScoreId, number>>>(b.scores, local.scores, remote.scores, (l, r, x) =>
      pickMap<number>(x, l, r, larger),
    ),
  }
  if (daily) out.daily = daily
  else delete out.daily
  return out
}

/** Bỏ phần thông tin đồng bộ, chỉ còn tiến độ */
export function plain(s: StoredProgress): ProgressState {
  const { sync: _, ...p } = s
  return p
}

/** Máy này có thay đổi chưa lên tài khoản không */
export const isDirty = (s: StoredProgress, uid: string) => s.sync?.uid !== uid || !same(plain(s), s.sync.base)

/**
 * Nơi lưu trên mạng. `transact` đọc bản hiện có (null: chưa có) rồi ghi kết quả của `next`
 * (null: không cần ghi) trong một giao dịch, nên hai máy ghi cùng lúc không đè lên nhau.
 */
export interface CloudDoc {
  transact: (next: (remote: string | null) => string | null) => Promise<void>
}

type Update = (fn: (cur: StoredProgress) => StoredProgress) => void

/** Một lượt đồng bộ: gộp bản trên mạng với máy này, ghi lên, rồi áp dụng về máy */
export async function syncOnce(uid: string, cloud: CloudDoc, getLocal: () => StoredProgress, update: Update, stopped = () => false) {
  let sent: ProgressState = EMPTY_PROGRESS
  let merged: ProgressState = EMPTY_PROGRESS
  // Giao dịch có thể chạy lại khi máy khác vừa ghi, nên mỗi lần đều tính lại từ đầu
  await cloud.transact((raw) => {
    const local = getLocal()
    const base = local.sync?.uid === uid ? local.sync.base : undefined
    sent = plain(local)
    if (raw === null) {
      merged = sent
      return JSON.stringify(merged)
    }
    const remote = readProgress(raw)
    // Thà báo lỗi còn hơn ghi đè dữ liệu không đọc được
    if (!remote) throw new Error('Tiến độ trên tài khoản không đọc được. Tiến độ ở máy này vẫn còn nguyên.')
    merged = mergeProgress(base, sent, remote)
    return same(merged, remote) ? null : JSON.stringify(merged)
  })
  if (stopped()) return
  // Trong lúc chờ mạng người học có thể đã trả lời thêm: gộp phần đó vào, lượt sau sẽ ghi lên.
  // Tiến độ và base luôn lưu cùng một chỗ để không bao giờ lệch nhau.
  update((cur) => ({ ...mergeProgress(sent, plain(cur), merged), sync: { uid, base: merged } }))
}
