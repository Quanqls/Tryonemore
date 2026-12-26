// So từ đã dạy với danh sách CEFR-J: npm run coverage (A1), npm run coverage -- a2 (thêm --list để in các từ còn thiếu)
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const dir = path.join(root, 'src/data/courses')
const level = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'a1'
const { words } = JSON.parse(fs.readFileSync(path.join(root, `scripts/cefr/cefrj-${level}.json`), 'utf8'))
/** Từ chức năng: dạy trong phần ngữ pháp, không làm thẻ từ */
const CONTENT = ['noun', 'verb', 'adjective', 'adverb', 'number', 'preposition']
/** Biến thể / từ đồng nghĩa: nhắc trong mẹo hoặc ngữ pháp của từ chính, không làm thẻ riêng */
const VARIANTS = JSON.parse(fs.readFileSync(path.join(root, 'scripts/cefr/variants.json'), 'utf8'))
const taught = new Set(
  fs.globSync('*/*.json', { cwd: dir }).flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).words.map((w) => w.en.toLowerCase())),
)
const target = Object.entries(words).filter(([, pos]) => pos.some((p) => CONTENT.includes(p)))
const has = (w) => w.split('/').some((x) => taught.has(x.toLowerCase()))
const cards = target.filter(([w]) => has(w))
const variants = target.filter(([w]) => !has(w) && VARIANTS.variant[w] && has(VARIANTS.variant[w]))
const grammar = target.filter(([w]) => !has(w) && VARIANTS.grammar.includes(w))
const rest = target.filter((x) => !cards.includes(x) && !variants.includes(x) && !grammar.includes(x))
console.log(`Có ${taught.size} thẻ từ trong app. Danh sách ${level.toUpperCase()} của CEFR-J (${target.length} từ):`)
console.log(`  ${cards.length} có thẻ riêng · ${variants.length} biến thể của từ đã có · ${grammar.length} từ chức năng · ${rest.length} chưa có`)
if (process.argv.includes('--list')) console.log(rest.map(([w, p]) => `${w} (${p.join(', ')})`).join('\n'))
