import assert from 'node:assert/strict'
import test from 'node:test'
import { EMPTY_PROGRESS, answerWord, computeStreak, readProgress, saveScore, touchToday } from '../src/services/progress.ts'
import { computeDashboard } from '../src/services/dashboard.ts'
import { makeQuestion, pictureQuestion, sentenceTiles } from '../src/services/quiz.ts'
import { computeBadges, computeXp, daysUntil, levelFromXp, longestStreak, recentDays } from '../src/services/stats.ts'
import type { Lesson, Word } from '../src/types/index.ts'
import { addDays, dayKey } from '../src/services/srs.ts'
import { asksToRepeat, gradeSpeech, plainEn, type Grade } from '../src/services/talk.ts'
import { diffWords, isSameEn } from '../src/services/textCheck.ts'

test('chấm câu: bỏ qua hoa thường, dấu câu, dạng rút gọn', () => {
  assert.ok(isSameEn("i'm a student", 'I am a student.'))
  assert.ok(isSameEn('She doesn’t work', 'She does not work.'))
  assert.ok(isSameEn('I can not go', "I can't go."))
  assert.ok(isSameEn('hi there', 'Hello there.', ['Hi there!']))
})

test('chấm câu: lỗi thật thì không cho qua', () => {
  assert.ok(!isSameEn('I am student', 'I am a student.'))
  assert.ok(!isSameEn('She study English', 'She studies English.'))
  assert.ok(!isSameEn("This is Lans father", "This is Lan's father."))
  assert.ok(!isSameEn('  ', 'Hello.'))
})

test('diffWords chỉ tô những từ thiếu hoặc sai', () => {
  const bad = (a: string, b: string) => diffWords(a, b).filter((w) => !w.ok).map((w) => w.text)
  assert.deepEqual(bad('I am a student.', 'I am student'), ['a'])
  assert.deepEqual(bad('She works in a hospital.', 'She work in hospital'), ['works', 'a'])
  assert.deepEqual(bad('He is here.', 'well he really is here'), [])
  assert.deepEqual(bad('He is here.', 'xyz'), ['He', 'is', 'here.'])
})

test('lịch ôn: đúng thì hẹn mai, đúng lần nữa trong ngày không nhảy hộp, sai thì ôn lại hôm nay', () => {
  let p = answerWord(EMPTY_PROGRESS, 'x', true)
  assert.deepEqual(p.words.x.srs, { box: 1, due: addDays(1) })
  p = answerWord(p, 'x', true)
  assert.equal(p.words.x.srs?.box, 1)
  p = answerWord(p, 'x', false)
  assert.deepEqual(p.words.x.srs, { box: 0, due: dayKey() })
  assert.equal(p.daily?.count, 3)
  assert.deepEqual(p.studyDays, [dayKey()])
})

test('điểm bước giữ kết quả cao nhất', () => {
  const p = saveScore(saveScore(EMPTY_PROGRESS, 'L01', 'writing', 0.8), 'L01', 'writing', 0.4)
  assert.equal(p.scores.L01.writing, 0.8)
})

test('chuỗi ngày học', () => {
  const now = new Date(2026, 2, 1)
  assert.equal(computeStreak(['2026-02-27', '2026-02-28', '2026-03-01'], now), 3)
  assert.equal(computeStreak(['2026-02-27', '2026-02-28'], now), 2)
  assert.equal(computeStreak(['2026-02-27'], now), 0)
})

test('sao lưu: đọc lại được, từ chối file lạ', () => {
  const p = answerWord(EMPTY_PROGRESS, 'x', true)
  assert.deepEqual(readProgress(JSON.stringify(p)), p)
  for (const bad of ['', '[]', '{"words":{}}', '{"words":{"x":{"srs":{"box":99,"due":"z"}}},"scores":{},"studyDays":[]}'])
    assert.equal(readProgress(bad), null)
})

test('trắc nghiệm: không có hai lựa chọn trùng nghĩa', () => {
  const w = (id: string, vi: string) => ({ id, en: id, ipa: '', pos: 'tính từ' as const, vi, example: { en: '', vi: '' } })
  const good = w('good', 'tốt, hay')
  const pool = [good, w('well', 'tốt, giỏi'), w('year', 'năm (thời gian)'), w('bad', 'xấu, tệ'), w('red', 'đỏ')]
  const ids = makeQuestion(good, 'en-vi', pool).options.map((o) => o.id).sort()
  assert.deepEqual(ids, ['bad', 'good', 'red', 'year'])
})

test('nội dung: mỗi câu trắc nghiệm của mọi từ đều đủ 4 lựa chọn, đáp án viết câu tự khớp', async () => {
  const { globSync, readFileSync } = await import('node:fs')
  const lessons = globSync('src/data/courses/*/*.json').map((f) => JSON.parse(readFileSync(f, 'utf8')))
  const words = lessons.flatMap((l) => l.words)
  for (const w of words) assert.equal(makeQuestion(w, 'en-vi', words).options.length, 4, w.id)
  for (const x of lessons.flatMap((l) => l.writing)) assert.ok(isSameEn(x.en, x.en, x.accept), x.en)
})

test('XP và cấp tính từ tiến độ', () => {
  const p = { ...EMPTY_PROGRESS, words: { a: { correct: 3, wrong: 2 } }, scores: { L01: { words: 1, practice: 0.5, flash: 1, pick: 1 } } }
  assert.equal(computeXp(p), 30 + 20 + 10)
  assert.deepEqual(levelFromXp(0), { level: 1, into: 0, need: 100 })
  assert.deepEqual(levelFromXp(99), { level: 1, into: 99, need: 100 })
  assert.deepEqual(levelFromXp(100), { level: 2, into: 0, need: 200 })
  assert.deepEqual(levelFromXp(540), { level: 3, into: 240, need: 300 })
})

test('chuỗi dài nhất, lịch gần đây, số ngày tới hạn', () => {
  assert.equal(longestStreak([]), 0)
  assert.equal(longestStreak(['2026-03-01', '2026-02-27', '2026-02-28', '2026-05-01']), 3)
  assert.deepEqual(recentDays(3, new Date(2026, 2, 1)), ['2026-02-27', '2026-02-28', '2026-03-01'])
  assert.equal(daysUntil('2026-03-01', '2026-02-27'), 2)
  assert.equal(daysUntil('2026-02-27', '2026-03-01'), -2)
})

test('huy hiệu: đếm đúng, không vượt mục tiêu', () => {
  const lesson = { id: 'L01', words: [], writing: Array(5).fill({}), reading: { lines: Array(4).fill({}) } } as unknown as Lesson
  const progress = { ...EMPTY_PROGRESS, scores: { L01: { practice: 1, writing: 0.8, dictation: 0.5 } }, words: { a: { starred: true } } }
  const of = Object.fromEntries(
    computeBadges({ progress, learned: 700, lessons: [lesson], levels: [{ level: 'A1', done: 1, total: 2 }] }).map((b) => [b.id, b.value]),
  )
  assert.deepEqual([of.perfect, of.write50, of.listen50, of.words500, of.star5, of['level-A1']], [1, 4, 2, 500, 1, 1])
})

test('lật thẻ: tính là có học nhưng không đổi lịch ôn', () => {
  const p = touchToday(touchToday(EMPTY_PROGRESS))
  assert.equal(p.daily?.count, 2)
  assert.equal(p.studyDays.length, 1)
  assert.deepEqual(p.words, {})
})

test('ghép câu: đủ từ để ra câu đúng, thẻ nhiễu không trùng từ của câu', async () => {
  const { globSync, readFileSync } = await import('node:fs')
  const lessons: Lesson[] = globSync('src/data/courses/*/*.json').map((f) => JSON.parse(readFileSync(f, 'utf8')))
  for (const l of lessons)
    for (const x of l.writing) {
      const left = sentenceTiles(x.en, l.writing.filter((y) => y !== x).map((y) => y.en))
      const own = x.en.split(/\s+/).map((w) => w.replace(/[.?!,]+$/, ''))
      for (const w of own) {
        assert.ok(left.includes(w), `${x.en}: thiếu ${w}`)
        left.splice(left.indexOf(w), 1)
      }
      assert.ok(left.length <= 2 && left.every((w) => !own.includes(w)), x.en)
      assert.ok(isSameEn(own.join(' '), x.en), x.en)
    }
})

test('chọn hình: chỉ lấy từ có hình rõ, từ không có hình thì chuyển sang chọn nghĩa', async () => {
  const { globSync, readFileSync } = await import('node:fs')
  const clear = new Set<string>(JSON.parse(readFileSync('src/data/word-images.json', 'utf8')).clear)
  const words: Word[] = globSync('src/data/courses/*/*.json').flatMap((f) => JSON.parse(readFileSync(f, 'utf8')).words)
  for (const w of words) {
    const q = pictureQuestion(w, words, (id) => clear.has(id))
    assert.equal(q.options.length, 4, w.id)
    assert.equal(q.kind, clear.has(w.id) ? 'picture' : 'en-vi')
    if (q.kind === 'picture') assert.ok(q.options.every((o) => clear.has(o.id)), w.id)
  }
})

const words = (g: Grade, ok: boolean) => g.words.filter((w) => w.ok === ok).map((w) => w.text)

test('chấm nói: số, giờ, tiền, từ đồng âm, dạng rút gọn đều nhận', () => {
  const ok = (heard: string, en: string) => assert.ok(gradeSpeech([heard], [en]).ratio === 1, `${heard} → ${en}`)
  ok("let's meet at 7:00", "Let's meet at seven o'clock.")
  ok("it's $4", "It's four dollars.")
  ok('I am in room 305', "I'm in room three hundred five.")
  ok('a table for 2 please', 'A table for two, please.')
  ok('nice to meat you to', 'Nice to meet you, too.')
  ok("I'd like the fish please", 'I would like the fish, please.')
  ok('what is the Wi-Fi password', "What's the wifi password?")
})

test('chấm nói: sai ít vẫn qua và tô đúng từ, sai nhiều hoặc ngược nghĩa thì không', () => {
  const g = gradeSpeech(['can I have iced coffee please'], ['Can I have an iced coffee, please?'])
  assert.ok(g.ok)
  assert.deepEqual(words(g, false), ['an'])
  assert.ok(!gradeSpeech(['I want beer'], ['Can I have an iced coffee, please?']).ok)
  assert.ok(!gradeSpeech(['I do understand you'], ["I don't understand you."]).ok)
  assert.ok(!gradeSpeech([], ['Hello.']).ok)
})

test('chấm nói: chỗ trống nhận mọi từ nhưng không được bỏ trống', () => {
  assert.equal(gradeSpeech(['my name is Le Van Son'], ['My name is [Linh].']).ratio, 1)
  assert.deepEqual(words(gradeSpeech(['my name is'], ['My name is [Linh].']), false), ['Linh.'])
  assert.equal(gradeSpeech(['I like reading books and badminton'], ['I like [music] and [football].']).ratio, 1)
})

test('chấm nói: nói theo cách của mình thì đủ ý chính là được', () => {
  const key = ['coffee', 'iced|ice']
  const g = gradeSpeech(['um one coffee with ice'], ['Can I have an iced coffee, please?'], key)
  assert.ok(g.ok && g.ownWay)
  assert.ok(!gradeSpeech(['one coffee'], ['Can I have an iced coffee, please?'], key).ok)
  assert.ok(asksToRepeat(['sorry can you say that again']))
  assert.ok(!asksToRepeat(['I like music']))
})

test('tình huống giao tiếp: mọi câu mẫu và câu thay thế đều tự qua, và đủ ý chính', async () => {
  const fs = await import('node:fs')
  const data = JSON.parse(fs.readFileSync('src/data/talk.json', 'utf8')) as {
    scenes: { id: string; lines: { me?: boolean; en: string; accept?: string[]; key?: string[] }[] }[]
    quick: { en: string; accept?: string[]; key: string[] }[]
  }
  for (const l of [...data.scenes.flatMap((s) => s.lines.filter((x) => x.me)), ...data.quick])
    for (const s of [l.en, ...(l.accept ?? [])]) {
      assert.equal(gradeSpeech([plainEn(s)], [l.en, ...(l.accept ?? [])]).ratio, 1, s)
      assert.ok(gradeSpeech([plainEn(s)], ['xyz'], l.key).ownWay, `key không khớp: ${s}`)
    }
})

test('bảng tiến trình: gom đúng từ theo cấp, hộp nhớ, lịch ôn, kỹ năng và ngày học', () => {
  const now = new Date(2026, 9, 14) // thứ tư
  const d = (n: number) => addDays(n, now)
  const levels = [{ level: 'A1', ids: ['a', 'b', 'c', 'd'] }, { level: 'A2', ids: ['e'] }]
  const p = {
    words: {
      a: { correct: 3, srs: { box: 3, due: d(5) } },
      b: { correct: 1, wrong: 4, srs: { box: 1, due: d(-2) } },
      c: { wrong: 2, srs: { box: 0, due: d(0) } },
      e: { correct: 2, srs: { box: 6, due: d(40) } },
      // Từ đã bỏ khỏi app thì không tính vào cấp nào
      gone: { correct: 1, srs: { box: 2, due: d(1) } },
    },
    studyDays: [d(-9), d(-2), d(-1), d(0)],
    scores: { L01: { practice: 1, writing: 0.5 }, L02: { practice: 0.5 }, 'talk-x': { real: 0.8 } },
  }
  const x = computeDashboard(p, levels, now)
  assert.deepEqual(x.byLevel.map((l) => [l.level, l.learned, l.total]), [['A1', 2, 4], ['A2', 1, 1]])
  assert.equal(x.learned, 3)
  assert.equal(x.mastered, 2)
  assert.deepEqual(x.boxes.map((b) => b.count), [1, 1, 0, 1, 0, 0, 1])
  assert.equal(x.due[0].count, 2) // một từ trễ hai ngày và một từ hôm nay
  assert.equal(x.due[5].count, 1)
  assert.equal(x.due.reduce((n, x) => n + x.count, 0), 3)
  assert.equal(x.due[13].day, d(13))
  assert.deepEqual(x.skills.filter((s) => s.done).map((s) => [s.id, s.done, s.average]), [['practice', 2, 0.75], ['writing', 1, 0.5], ['real', 1, 0.8]])
  assert.deepEqual(x.weak.map((w) => w.id), ['b', 'c'])
  assert.equal(x.accuracy, 7 / 13)
  assert.equal(x.longest, 3)
  // Cột cuối dừng ở hôm nay: thứ hai, ba, tư
  assert.equal(x.sky.at(-1)!.day, d(0))
  assert.equal(x.sky.length % 7, 3)
  assert.deepEqual(x.sky.slice(-3).map((s) => [s.on, s.linked]), [[true, true], [true, true], [true, false]])
})

test('bảng tiến trình: người mới chưa học gì thì không lỗi và không đoán nhịp học', () => {
  const x = computeDashboard(EMPTY_PROGRESS, [{ level: 'A1', ids: ['a'] }])
  assert.equal(x.accuracy, null)
  assert.equal(x.pace, null)
  assert.equal(x.learned, 0)
  assert.ok(x.sky.every((s) => !s.on))
})
