import { useEffect, useRef, useState } from 'react'

export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((val: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key)
      return item ? (JSON.parse(item) as T) : initialValue
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error)
      return initialValue
    }
  })
  /** Giá trị vừa nhận từ tab khác: đã nằm trong localStorage, không ghi lại */
  const received = useRef<T | undefined>(undefined)

  useEffect(() => {
    if (received.current === storedValue) return
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue))
    } catch (error) {
      console.warn(`Error setting localStorage key "${key}":`, error)
    }
  }, [key, storedValue])

  // Mở nhiều tab: tab kia đổi thì tab này theo, không để tab cũ ghi đè dữ liệu mới
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key || e.newValue === null) return
      try {
        const v = JSON.parse(e.newValue) as T
        received.current = v
        setStoredValue(v)
      } catch {
        /* giá trị hỏng: giữ bản đang có */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key])

  return [storedValue, setStoredValue]
}
