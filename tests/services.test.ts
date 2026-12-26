import assert from 'node:assert/strict'
import test from 'node:test'
import { EMPTY_PROGRESS, answerWord, computeStreak, readProgress, saveScore } from '../src/services/progress.ts'
import { makeQuestion } from '../src/services/quiz.ts'
import { addDays, dayKey } from '../src/services/srs.ts'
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
