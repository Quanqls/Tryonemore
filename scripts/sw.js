// Service worker: mở được app khi mất mạng. scripts/build-sw.mjs chép file này thành dist/sw.js
// và điền mã phiên bản, danh sách file của bản build.
//   - Trang: hỏi mạng trước, mất mạng thì dùng bản đã lưu
//   - JS, CSS, biểu tượng: lưu sẵn hết lúc cài
//   - Hình từ vựng, phông chữ: xem tới đâu lưu tới đó
//   - Đăng nhập, đồng bộ (khác tên miền): không đụng tới
const VERSION = '__VERSION__'
const PRECACHE = __PRECACHE__
const CORE = `core-${VERSION}`
const MEDIA = 'media-1'
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CORE)
      // Thiếu một file là app hỏng khi mất mạng, nên lỗi thì bỏ cả lượt cài, lần sau thử lại
      await cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })))
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CORE && key !== MEDIA) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})

async function cacheFirst(request) {
  const cached = await caches.match(request)
  if (cached) return cached
  const res = await fetch(request)
  // Máy chủ trả index.html cho đường dẫn lạ: đừng lưu nhầm trang vào chỗ của hình
  const html = (res.headers.get('content-type') || '').includes('text/html')
  if ((res.ok && !html) || res.type === 'opaque') {
    const cache = await caches.open(MEDIA)
    await cache.put(request, res.clone())
  }
  return res
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (FONT_HOSTS.includes(url.hostname)) return event.respondWith(cacheFirst(request))
  if (url.origin !== self.location.origin || url.pathname === '/sw.js') return
  if (request.mode === 'navigate') return event.respondWith(fetch(request).catch(async () => (await caches.match('/')) || Response.error()))
  if (PRECACHE.includes(url.pathname)) return event.respondWith(caches.match(url.pathname).then((r) => r || fetch(request)))
  if (url.pathname.startsWith('/words/') || url.pathname.startsWith('/assets/')) event.respondWith(cacheFirst(request))
})
