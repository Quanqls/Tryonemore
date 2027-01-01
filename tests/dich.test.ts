import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { EMPTY_PROGRESS, saveScore } from '../src/services/progress.ts'
import { XP_STEP, computeXp } from '../src/services/stats.ts'

const dir = path.resolve(import.meta.dirname, '../src/data/dich')

test('dịch câu: mục lục khớp 100 tệp ngày, mỗi câu có hình SVG', () => {
  const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')) as { n: number; items: number; months?: unknown }[]
  assert.deepEqual(index.map((m) => m.n), Array.from({ length: 100 }, (_, i) => i + 1))
  for (const m of index) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, `${String(m.n).padStart(3, '0')}.json`), 'utf8'))
    assert.equal(d.n, m.n)
    assert.equal(d.items.length, m.items)
    assert.equal(d.items.filter((x: { svg?: string }) => x.svg?.startsWith('<svg')).length, m.items)
  }
})

test('dịch câu: điểm "translation" của ngày được tính vào XP và giữ mức cao nhất', () => {
  let p = saveScore(EMPTY_PROGRESS, 'dich-022', 'translation', 0.5)
  assert.equal(computeXp(p), Math.round(0.5 * XP_STEP))
  p = saveScore(p, 'dich-022', 'translation', 1)
  assert.equal(computeXp(p), XP_STEP)
  p = saveScore(p, 'dich-022', 'translation', 0.2)
  assert.equal(computeXp(p), XP_STEP)
})
