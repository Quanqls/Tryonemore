import { useLocalStorage } from '@/hooks/useLocalStorage'
import { LEVELS } from '@/services/lessons'

/** Cấp đang học, chọn ở trang Bài học */
export function useLevel(): [string, (level: string) => void] {
  const [level, setLevel] = useLocalStorage('tom_level', LEVELS[0].level)
  return [LEVELS.some((v) => v.level === level) ? level : LEVELS[0].level, setLevel]
}
