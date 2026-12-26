import { useProgress } from '@/hooks/useProgress'
import { LESSONS, LEVELS, WORDS, lessonStats } from '@/services/lessons'
import { isLearned } from '@/services/srs'
import { computeBadges } from '@/services/stats'

export function useBadges() {
  const { progress, get } = useProgress()
  return computeBadges({
    progress,
    lessons: LESSONS,
    learned: WORDS.filter((w) => isLearned(get(w.id))).length,
    levels: LEVELS.map((v) => ({ level: v.level, total: v.lessons.length, done: v.lessons.filter((l) => lessonStats(l, get).done).length })),
  })
}
