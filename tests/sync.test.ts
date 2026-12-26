import assert from 'node:assert/strict'
import test from 'node:test'
import { EMPTY_PROGRESS, answerWord, saveScore } from '../src/services/progress.ts'
import { isDirty, mergeProgress, plain, same, syncOnce } from '../src/services/sync.ts'
import type { ProgressState, StoredProgress } from '../src/types/index.ts'

const P = (p: Partial<ProgressState>): ProgressState => ({ ...EMPTY_PROGRESS, ...p })

/** Tài khoản giả: một ô nhớ dùng chung cho nhiều máy */
function fakeCloud(initial: string | null = null) {
  const c = {
    raw: initial,
    writes: 0,
    during: () => {},
    transact: async (next: (r: string | null) => string | null) => {
      const seen = c.raw
      let out = next(seen)
      c.during()
      if (c.raw !== seen) out = next(c.raw) // có người ghi xen vào: chạy lại như Firestore
      if (out !== null) {
        c.raw = out
        c.writes++
      }
    },
  }
  return c
}
function device(cloud: ReturnType<typeof fakeCloud>, start: StoredProgress = EMPTY_PROGRESS) {
  const d = {
    s: start,
    edit: (fn: (p: ProgressState) => ProgressState) => (d.s = { ...fn(plain(d.s)), sync: d.s.sync }),
    sync: () => syncOnce('u', cloud, () => d.s, (fn) => (d.s = fn(d.s))),
  }
  return d
}

test('lần đầu đăng nhập: gộp hai bên, không mất gì, đổi vai cho cùng kết quả', () => {
  const a = P({
    words: { x: { correct: 3, srs: { box: 3, due: '2026-01-09' } }, a: { starred: true } },
    studyDays: ['2026-01-01', '2026-01-03'],
    daily: { date: '2026-01-03', count: 5 },
    scores: { L01: { words: 1, writing: 0.4 } },
  })
  const b = P({
    words: { x: { wrong: 2, srs: { box: 1, due: '2026-01-20' } }, b: { correct: 1 } },
    studyDays: ['2026-01-02', '2026-01-03'],
    daily: { date: '2026-01-03', count: 9 },
    scores: { L01: { writing: 0.9 }, L02: { words: 0.5 } },
  })
  const m = mergeProgress(undefined, a, b)
  assert.deepEqual(m, {
    words: { x: { correct: 3, wrong: 2, srs: { box: 3, due: '2026-01-09' } }, a: { starred: true }, b: { correct: 1 } },
    studyDays: ['2026-01-01', '2026-01-02', '2026-01-03'],
    daily: { date: '2026-01-03', count: 9 },
    scores: { L01: { words: 1, writing: 0.9 }, L02: { words: 0.5 } },
  })
  assert.ok(same(m, mergeProgress(undefined, b, a)))
  assert.ok(same(m, mergeProgress(undefined, m, b)))
})

test('bỏ sao và trả lời sai ở máy này không bị máy kia hồi lại', async () => {
  const cloud = fakeCloud()
  const one = device(cloud, P({ words: { x: { starred: true, correct: 4, srs: { box: 4, due: '2026-01-01' } } } }))
  const two = device(cloud)
  await one.sync()
  await two.sync()
  assert.equal(two.s.words.x.starred, true)
  one.edit((p) => answerWord({ ...p, words: { x: { ...p.words.x, starred: false } } }, 'x', false))
  await one.sync()
  await two.sync()
  assert.equal(two.s.words.x.starred, false)
  assert.equal(two.s.words.x.srs?.box, 0)
  assert.ok(same(plain(one.s), plain(two.s)))
})

test('hai máy học khi mất mạng: có mạng lại thì đủ cả hai', async () => {
  const cloud = fakeCloud()
  const [one, two] = [device(cloud), device(cloud)]
  await one.sync()
  await two.sync()
  one.edit((p) => answerWord(p, 'a', true))
  two.edit((p) => saveScore(answerWord(p, 'b', true), 'L01', 'words', 1))
  await one.sync()
  await two.sync()
  await one.sync()
  assert.deepEqual(Object.keys(one.s.words).sort(), ['a', 'b'])
  assert.equal(one.s.scores.L01.words, 1)
  assert.ok(same(plain(one.s), plain(two.s)))
  assert.ok(!isDirty(one.s, 'u') && !isDirty(two.s, 'u'))
})

test('trả lời thêm hoặc máy khác ghi xen vào lúc đang đồng bộ: không mất', async () => {
  const cloud = fakeCloud()
  const one = device(cloud, answerWord(EMPTY_PROGRESS, 'a', true))
  cloud.during = () => {
    cloud.during = () => {}
    cloud.raw = JSON.stringify(P({ words: { other: { correct: 1 } } }))
    one.edit((p) => answerWord(p, 'late', true))
  }
  await one.sync()
  assert.deepEqual(Object.keys(one.s.words).sort(), ['a', 'late', 'other'])
  await one.sync()
  assert.deepEqual(Object.keys(JSON.parse(cloud.raw!).words).sort(), ['a', 'late', 'other'])
  const n = cloud.writes
  await one.sync()
  assert.equal(cloud.writes, n, 'không có gì mới thì không ghi')
})

test('khôi phục từ file thay cả bản trên tài khoản', async () => {
  const cloud = fakeCloud()
  const one = device(cloud, P({ words: { a: { correct: 1 }, b: { correct: 1 } }, studyDays: ['2026-01-01'] }))
  await one.sync()
  one.edit(() => P({ words: { a: { correct: 1 } } }))
  await one.sync()
  assert.deepEqual(JSON.parse(cloud.raw!), P({ words: { a: { correct: 1 } } }))
})

test('dữ liệu trên tài khoản hỏng: báo lỗi, không ghi đè', async () => {
  const cloud = fakeCloud('{"words":[]}')
  const one = device(cloud, answerWord(EMPTY_PROGRESS, 'a', true))
  await assert.rejects(one.sync())
  assert.equal(cloud.raw, '{"words":[]}')
  assert.ok(one.s.words.a)
})

test('giữ mục do bản app mới hơn ghi', () => {
  const remote = { ...EMPTY_PROGRESS, moi: 1 } as ProgressState
  assert.equal((mergeProgress(undefined, EMPTY_PROGRESS, remote) as unknown as { moi: number }).moi, 1)
})
