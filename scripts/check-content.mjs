// Kiểm tra nội dung bài học trước khi build. Quy cách: docs/CONTENT.md
import fs from 'node:fs'
import path from 'node:path'

const dir = path.resolve(import.meta.dirname, '../src/data/courses/a1')
const POS = ['danh từ', 'động từ', 'tính từ', 'trạng từ', 'giới từ', 'số từ', 'cụm từ']
const errors = []
const seen = { id: new Map(), en: new Map(), vi: new Map() }
let words = 0

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
for (const f of files) {
  const err = (m) => errors.push(`${f}: ${m}`)
  const need = (v, name) => (typeof v === 'string' && v.trim() ? true : (err(`thiếu ${name}`), false))
  const list = (v, name, min) => {
    if (Array.isArray(v) && v.length >= min) return v
    err(`${name} cần ít nhất ${min} mục`)
    return []
  }
  let l
  try {
    l = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))
  } catch (e) {
    err(`JSON hỏng: ${e.message}`)
    continue
  }
  if (`${l.id}.json` !== f) err(`id "${l.id}" không khớp tên file`)
  for (const k of ['unit', 'title', 'titleEn']) need(l[k], k)

  for (const w of list(l.words, 'words', 4)) {
    words++
    const at = w.id ?? w.en
    for (const k of ['id', 'en', 'ipa', 'vi']) need(w[k], `${at}.${k}`)
    if (!POS.includes(w.pos)) err(`${at}: từ loại lạ "${w.pos}"`)
    if (/[/[\]]/.test(w.ipa ?? '')) err(`${at}: ipa không kèm / / hay [ ]`)
    need(w.example?.en, `${at}.example.en`)
    need(w.example?.vi, `${at}.example.vi`)
    // Trùng nghĩa thì câu trắc nghiệm có hai đáp án đúng
    for (const k of ['id', 'en', 'vi']) {
      if (seen[k].has(w[k])) err(`${at}: trùng ${k} "${w[k]}" với ${seen[k].get(w[k])}`)
      seen[k].set(w[k], at)
    }
  }
  for (const g of list(l.grammar, 'grammar', 1)) {
    for (const k of ['pattern', 'meaning', 'explain']) need(g[k], `grammar.${k}`)
    for (const e of list(g.examples, `grammar "${g.pattern}" examples`, 2)) { need(e.en, 'example.en'); need(e.vi, 'example.vi') }
  }
  for (const x of list(l.writing, 'writing', 3)) { need(x.vi, 'writing.vi'); need(x.en, 'writing.en') }
  need(l.reading?.title, 'reading.title')
  need(l.reading?.titleVi, 'reading.titleVi')
  for (const x of list(l.reading?.lines, 'reading.lines', 3)) { need(x.en, 'line.en'); need(x.vi, 'line.vi') }
  for (const q of list(l.reading?.questions, 'reading.questions', 2)) {
    need(q.q, 'question.q')
    const n = list(q.options, `câu hỏi "${q.q}" options`, 2).length
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= n) err(`câu hỏi "${q.q}": answer ngoài phạm vi`)
  }
}

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log(`Nội dung hợp lệ: ${files.length} bài, ${words} từ`)
