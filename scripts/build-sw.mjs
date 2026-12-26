// Sinh dist/sw.js từ scripts/sw.js sau khi vite build.
// Mã phiên bản lấy từ nội dung các file: build ra y hệt thì người dùng không phải tải lại.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const dist = path.join(root, 'dist')
const files = ['/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png', ...fs.readdirSync(path.join(dist, 'assets')).map((f) => `/assets/${f}`)]
const hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(dist, 'index.html')))
let size = 0
for (const f of files) {
  const data = fs.readFileSync(path.join(dist, f))
  size += data.length
  hash.update(f).update(data)
}
const source = fs.readFileSync(path.join(root, 'scripts/sw.js'), 'utf8')
hash.update(source)
const version = hash.digest('hex').slice(0, 12)
const out = source.replace("'__VERSION__'", JSON.stringify(version)).replace('__PRECACHE__', JSON.stringify(['/', ...files]))
if (/__(VERSION|PRECACHE)__/.test(out)) throw new Error('build-sw: chưa điền được VERSION / PRECACHE')
fs.writeFileSync(path.join(dist, 'sw.js'), out)
console.log(`Service worker ${version}: lưu sẵn ${files.length + 1} file, ${(size / 1024 / 1024).toFixed(1)} MB`)
