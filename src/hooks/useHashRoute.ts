import { useEffect, useSyncExternalStore } from 'react'

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

/** Đường dẫn dạng #/lessons/L01/words → ['lessons', 'L01', 'words']. Nút Quay lại của trình duyệt chạy tự nhiên. */
export function useHashRoute(): string[] {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  // Phải có ngoặc nhọn: Chrome mới cho scrollTo trả về Promise, React sẽ tưởng là hàm dọn dẹp
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [hash])
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean)
}
