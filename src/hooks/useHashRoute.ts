import { useEffect, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

const parts = (hash: string) => hash.replace(/^#\/?/, '').split('/').filter(Boolean)

/** Mục lớn và bài đang mở. Đổi bước trong bài hay đổi bộ lọc tra từ thì vẫn là trang đó, không chạy hiệu ứng. */
const place = (hash: string) => {
  const [page = '', id = ''] = parts(hash)
  return page === 'words' ? [page] : [page, id].filter(Boolean)
}

// App luôn về đầu trang khi đổi trang, nên đừng để trình duyệt tự nhảy chỗ cuộn trước lúc chuyển
window.history.scrollRestoration = 'manual'

let shown = window.location.hash
let latest: ViewTransition | null = null

const subscribe = (cb: () => void) => {
  const onHash = () => {
    const from = place(shown)
    const to = place(window.location.hash)
    shown = window.location.hash
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || calm || from.join() === to.join()) return cb()
    const root = document.documentElement
    // Từ bài quay ra danh sách: tờ giấy rơi xuống lại, lộ trang cũ bên dưới
    root.dataset.nav = from.length > to.length && from[0] === to[0] ? 'back' : 'go'
    root.style.setProperty('--was', `${window.scrollY}px`)
    const move = document.startViewTransition(() => {
      flushSync(cb)
      window.scrollTo({ top: 0, behavior: 'instant' })
    })
    // Bấm liên tiếp thì lượt trước bị bỏ ngang, trang vẫn đổi bình thường
    move.ready.catch(() => {})
    latest = move
    void move.finished.finally(() => {
      if (latest === move) delete root.dataset.nav
    })
  }
  window.addEventListener('hashchange', onHash)
  return () => window.removeEventListener('hashchange', onHash)
}

/** Đường dẫn dạng #/lessons/L01/words → ['lessons', 'L01', 'words']. Nút Quay lại của trình duyệt chạy tự nhiên. */
export function useHashRoute(): string[] {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  // Phải có ngoặc nhọn: Chrome mới cho scrollTo trả về Promise, React sẽ tưởng là hàm dọn dẹp
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [hash])
  return parts(hash)
}
