import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'

const dir = path.resolve(import.meta.dirname, '../src/data/banks')
const courses = path.resolve(import.meta.dirname, '../src/data/courses')
const POS = ['danh từ', 'động từ', 'tính từ', 'trạng từ', 'giới từ', 'số từ', 'cụm từ', 'đại từ', 'liên từ', 'từ hạn định', 'động từ khuyết thiếu']
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']

test('kho từ vựng: cấp nào cũng có kho, B1–C2 có ít nhất 600 từ cùng bài học', () => {
  const lessonWords: Record<string, number> = {}
  for (const f of fs.globSync('*/*.json', { cwd: courses })) {
    const l = JSON.parse(fs.readFileSync(path.join(courses, f), 'utf8'))
    const lv = f.replaceAll('\\', '/').split('/')[0].toUpperCase()
    lessonWords[lv] = (lessonWords[lv] ?? 0) + l.words.length
  }
  for (const lv of LEVELS) {
    const b = JSON.parse(fs.readFileSync(path.join(dir, `${lv.toLowerCase()}.json`), 'utf8'))
    assert.equal(b.level, lv)
    assert.ok(b.words.length > 0, `kho ${lv} rỗng`)
    if (['B1', 'B2', 'C1', 'C2'].includes(lv)) assert.ok(lessonWords[lv] + b.words.length >= 600, `${lv} chưa đủ 600 từ`)
    for (const w of b.words) {
      assert.ok(w.id && w.en && w.ipa && w.vi, `thiếu trường: ${JSON.stringify(w)}`)
      assert.ok(POS.includes(w.pos), `từ loại lạ: ${w.en} ${w.pos}`)
      assert.ok(!/[/[\]]/.test(w.ipa), `ipa kèm dấu: ${w.en}`)
    }
  }
})

test('kho từ vựng: id, en, vi không trùng trong toàn bộ kho và không trùng bài học', () => {
  const seen = new Map<string, string>()
  const check = (kind: string, key: string, at: string) => {
    const k = `${kind}:${key}`
    assert.ok(!seen.has(k), `trùng ${kind} "${key}": ${seen.get(k)} và ${at}`)
    seen.set(k, at)
  }
  for (const f of fs.globSync('*/*.json', { cwd: courses })) {
    const l = JSON.parse(fs.readFileSync(path.join(courses, f), 'utf8'))
    for (const w of l.words) { check('id', w.id, f); check('en', w.en, f); check('vi', w.vi, f) }
  }
  for (const lv of LEVELS) {
    const b = JSON.parse(fs.readFileSync(path.join(dir, `${lv.toLowerCase()}.json`), 'utf8'))
    for (const w of b.words) { check('id', w.id, lv); check('en', w.en, lv); check('vi', w.vi, lv) }
  }
})
