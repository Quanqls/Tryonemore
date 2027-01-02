import { useSyncExternalStore } from 'react'

// Cùng mốc với lúc thanh điều hướng chuyển xuống đáy màn hình điện thoại
const wide = window.matchMedia('(min-width: 861px)')
const watch = (fn: () => void) => {
  wide.addEventListener('change', fn)
  return () => wide.removeEventListener('change', fn)
}
export const useWide = () => useSyncExternalStore(watch, () => wide.matches)
