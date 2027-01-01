// Kiểm tra nội dung bài học trước khi build. Quy cách: docs/CONTENT.md
import fs from 'node:fs'
import path from 'node:path'

const dir = path.resolve(import.meta.dirname, '../src/data/courses')
const POS = ['danh từ', 'động từ', 'tính từ', 'trạng từ', 'giới từ', 'số từ', 'cụm từ', 'đại từ', 'liên từ', 'từ hạn định', 'động từ khuyết thiếu']
const errors = []
const seen = { lesson: new Map(), id: new Map(), en: new Map(), vi: new Map() }
let words = 0

// Kiểm tra trùng lặp trên mọi cấp: ôn tập trộn từ của tất cả các cấp
const files = fs.globSync('*/*.json', { cwd: dir }).map((f) => f.replaceAll('\\', '/')).sort()
const perLevel = {}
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
  if (`${l.id}.json` !== path.basename(f)) err(`id "${l.id}" không khớp tên file`)
  for (const k of ['unit', 'title', 'titleEn']) need(l[k], k)

  const level = path.dirname(f)
  perLevel[level] = (perLevel[level] ?? 0) + (l.words?.length ?? 0)
  if (seen.lesson.has(l.id)) err(`trùng id bài "${l.id}"`)
  seen.lesson.set(l.id, f)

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

// Hình từ vựng: danh sách, file và id từ phải khớp nhau
const pub = path.resolve(import.meta.dirname, '../public/words')
const images = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../src/data/word-images.json'), 'utf8'))
const listed = [...images.clear, ...images.other]
for (const id of listed) {
  if (!seen.id.has(id)) errors.push(`word-images.json: không có từ "${id}"`)
  if (!fs.existsSync(path.join(pub, `${id}.webp`))) errors.push(`word-images.json: thiếu file public/words/${id}.webp`)
}

// Tình huống giao tiếp
const talk = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../src/data/talk.json'), 'utf8'))
const LEVELS = ['A1', 'A2']
const talkIds = new Set()
for (const s of talk.scenes) {
  const err = (m) => errors.push(`talk.json, ${s.id}: ${m}`)
  if (!/^talk-[a-z]+$/.test(s.id) || s.id === 'talk-quick') err('id phải có dạng talk-ten')
  if (talkIds.has(s.id)) err('trùng id')
  talkIds.add(s.id)
  if (!LEVELS.includes(s.level)) err(`cấp lạ "${s.level}"`)
  for (const k of ['icon', 'title', 'titleEn', 'scene', 'them']) if (!s[k]?.trim()) err(`thiếu ${k}`)
  if (s.phrases.length < 5) err('cần ít nhất 5 câu mẫu')
  if (s.lines.filter((l) => l.me).length < 4) err('cần ít nhất 4 lượt cho người học')
  for (const l of [...s.phrases, ...s.lines]) if (!l.en?.trim() || !l.vi?.trim()) err('có câu thiếu en hoặc vi')
  s.lines.forEach((l, i) => {
    if (l.me && (!l.goal || !l.key?.length)) err(`"${l.en}" thiếu goal hoặc key`)
    if (l.me && s.lines[i + 1]?.me) err(`"${l.en}": hai lượt của người học liền nhau`)
  })
}
for (const x of talk.quick) if (!x.q || !x.qvi || !x.en || !x.vi || !x.key?.length) errors.push(`talk.json, quick "${x.q}": thiếu trường`)


// Bài nghe chép chính tả
const dictation = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../src/data/dictation.json'), 'utf8'))
const DICT_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
const dictIds = new Set()
for (const p of dictation.passages) {
  const err = (m) => errors.push(`dictation.json, ${p.id}: ${m}`)
  if (!/^dict-[a-z0-9-]+$/.test(p.id ?? '')) err('id phải có dạng dict-ten')
  if (dictIds.has(p.id)) err('trùng id')
  dictIds.add(p.id)
  if (!DICT_LEVELS.includes(p.level)) err(`cấp lạ "${p.level}"`)
  if (!p.title?.trim() || !p.titleVi?.trim()) err('thiếu title hoặc titleVi')
  const lines = Array.isArray(p.lines) ? p.lines : (err('thiếu lines'), [])
  if (lines.length < 4) err('cần ít nhất 4 câu')
  for (const l of lines) if (!l.en?.trim() || !l.vi?.trim()) err('có câu thiếu en hoặc vi')
  const qs = Array.isArray(p.questions) ? p.questions : (err('thiếu questions'), [])
  if (qs.length < 1) err('cần ít nhất 1 câu hỏi')
  for (const q of qs) {
    if (!q.q?.trim()) err('câu hỏi thiếu q')
    const n = Array.isArray(q.options) ? q.options.length : 0
    if (n < 2) err(`câu hỏi "${q.q}" cần ít nhất 2 lựa chọn`)
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= n) err(`câu hỏi "${q.q}": answer ngoài phạm vi`)
  }
}


// Kho từ vựng bổ sung cho B1–C2 (src/data/banks): mỗi cấp 528 từ, cộng với từ trong bài học thành 600 từ
const bankDir = path.resolve(import.meta.dirname, '../src/data/banks')
const BANK_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
const bankPerLevel = {}
let bankWordsTotal = 0
const bankFilesList = fs.existsSync(bankDir) ? fs.readdirSync(bankDir).filter((f) => f.endsWith('.json')).sort() : []
for (const f of bankFilesList) {
  const err = (m) => errors.push(`banks/${f}: ${m}`)
  let b
  try { b = JSON.parse(fs.readFileSync(path.join(bankDir, f), 'utf8')) } catch (e) { err('JSON hỏng: ' + e.message); continue }
  if (!BANK_LEVELS.includes(b.level)) err(`cấp lạ "${b.level}"`)
  if (`${String(b.level).toLowerCase()}.json` !== f) err('tên tệp không khớp cấp')
  if (!Array.isArray(b.words) || !b.words.length) { err('thiếu danh sách từ'); continue }
  bankPerLevel[b.level] = (bankPerLevel[b.level] ?? 0) + b.words.length
  for (const w of b.words) {
    bankWordsTotal++
    const at = `banks:${w.id ?? w.en}`
    for (const k of ['id', 'en', 'ipa', 'vi']) if (typeof w[k] !== 'string' || !w[k].trim()) err(`${at}: thiếu ${k}`)
    if (!POS.includes(w.pos)) err(`${at}: từ loại lạ "${w.pos}"`)
    if (/[/[\]]/.test(w.ipa ?? '')) err(`${at}: ipa không kèm / / hay [ ]`)
    for (const k of ['id', 'en', 'vi']) {
      if (seen[k].has(w[k])) err(`${at}: trùng ${k} "${w[k]}" với ${seen[k].get(w[k])}`)
      seen[k].set(w[k], at)
    }
  }
}
for (const lv of BANK_LEVELS) {
  const total = bankPerLevel[lv] ?? 0
  if (!total) errors.push(`banks: thiếu kho từ cho ${lv}`)
  const sum = (perLevel[lv.toLowerCase()] ?? 0) + total
  if (['B1', 'B2', 'C1', 'C2'].includes(lv) && sum < 600) errors.push(`banks: ${lv} có ${sum} từ (bài học + kho), cần ít nhất 600`)
}

// Dịch câu mỗi ngày (src/data/dich)
const dichDir = path.resolve(import.meta.dirname, '../src/data/dich')
const dichIndex = JSON.parse(fs.readFileSync(path.join(dichDir, 'index.json'), 'utf8'))
const DICH_PARTS = ['A', 'B', 'C', 'D', 'N']
let dichItems = 0, dichVocab = 0, dichSvgs = 0
for (const m of dichIndex) {
  const f = `${String(m.n).padStart(3, '0')}.json`
  const err = (x) => errors.push(`dich/${f}: ${x}`)
  const file = path.join(dichDir, f)
  if (!fs.existsSync(file)) { err('thiếu tệp'); continue }
  let d
  try { d = JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) { err('JSON hỏng: ' + e.message); continue }
  if (d.n !== m.n) err('n không khớp mục lục')
  if (!d.date || !d.focus) err('thiếu date hoặc focus')
  if (!Array.isArray(d.items) || d.items.length !== m.items) err('số câu không khớp mục lục')
  let vc = 0
  for (const it of d.items ?? []) {
    if (!it.vi?.trim()) err('câu thiếu vi')
    if (!DICH_PARTS.includes(it.part)) err(`phần lạ "${it.part}"`)
    if (it.svg) {
      if (!/^<svg[\s>]/.test(it.svg) || !/<\/svg>\s*$/.test(it.svg)) err('svg hỏng')
      if (/<script/i.test(it.svg)) err('svg chứa script')
      dichSvgs++
    }
  }
  dichItems += (d.items ?? []).length
  for (const [p, ws] of Object.entries(d.vocab || {})) {
    if (!DICH_PARTS.includes(p)) err(`phần từ vựng lạ "${p}"`)
    for (const w of ws) { if (!w.vi?.trim()) err('từ thiếu nghĩa vi'); vc++; dichVocab++ }
  }
  if (vc !== m.vocab) err(`số từ vựng ${vc} không khớp mục lục ${m.vocab}`)
  for (const q of d.listen?.questions || []) if (!q.q?.trim() || !q.a?.trim()) err('câu hỏi nghe thiếu q hoặc a')
  for (const q of d.quiz || []) if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) err(`trắc nghiệm "${q.q}": answer ngoài phạm vi`)
}
const dichFiles = fs.readdirSync(dichDir).filter((f) => /^\d{3}\.json$/.test(f)).length
if (dichFiles !== dichIndex.length) errors.push(`dich: ${dichFiles} tệp ngày nhưng mục lục có ${dichIndex.length} ngày`)

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log(`Nội dung hợp lệ: ${files.length} bài, ${words} từ (${Object.entries(perLevel).map(([k, n]) => `${k.toUpperCase()}: ${n}`).join(', ')}), ${listed.length} hình, ${talk.scenes.length} tình huống giao tiếp, ${dictation.passages.length} bài nghe chép, ${dichIndex.length} ngày dịch (${dichItems} câu, ${dichVocab} từ, ${dichSvgs} hình), ${bankWordsTotal} từ kho (${BANK_LEVELS.map((lv) => `${lv}: ${(perLevel[lv.toLowerCase()] ?? 0) + (bankPerLevel[lv] ?? 0)}`).join(', ')} từ)`)
