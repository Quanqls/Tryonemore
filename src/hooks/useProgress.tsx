import React, { createContext, useContext, useMemo } from 'react'
import { CloudProvider } from '@/hooks/useCloud'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { wordById } from '@/services/lessons'
import { EMPTY_PROGRESS, answerWord, computeStreak, saveScore, touchToday } from '@/services/progress'
import { dayKey, isDue } from '@/services/srs'
import { computeXp } from '@/services/stats'
import { plain } from '@/services/sync'
import type { ProgressState, ScoreId, StoredProgress, WordProgress } from '@/types'

interface ProgressContextValue {
  progress: ProgressState
  streak: number
  xp: number
  todayCount: number
  /** Từ đến hạn ôn, quá hạn lâu nhất đứng trước */
  dueIds: string[]
  get: (id: string) => WordProgress
  recordAnswer: (id: string, correct: boolean) => void
  /** Ghi nhận có học mà không chấm điểm */
  touch: () => void
  toggleStar: (id: string) => void
  setScore: (lessonId: string, step: ScoreId, score: number) => void
  replace: (p: ProgressState) => void
}

const Ctx = createContext<ProgressContextValue | null>(null)

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [stored, setStored] = useLocalStorage<StoredProgress>('tom_progress_v1', EMPTY_PROGRESS)

  const value = useMemo<ProgressContextValue>(() => {
    const progress = plain(stored)
    const { words } = progress
    // Mọi thay đổi đều giữ nguyên thông tin đồng bộ đi kèm
    const setProgress = (fn: (p: ProgressState) => ProgressState) => setStored((s) => ({ ...fn(plain(s)), sync: s.sync }))
    const today = dayKey()
    return {
      progress,
      streak: computeStreak(progress.studyDays),
      xp: computeXp(progress),
      todayCount: progress.daily?.date === today ? progress.daily.count : 0,
      dueIds: Object.keys(words)
        .filter((id) => wordById(id) && isDue(words[id], today))
        .sort((a, b) => words[a].srs!.due.localeCompare(words[b].srs!.due)),
      get: (id) => words[id] ?? {},
      recordAnswer: (id, correct) => setProgress((p) => answerWord(p, id, correct)),
      touch: () => setProgress(touchToday),
      toggleStar: (id) =>
        setProgress((p) => ({ ...p, words: { ...p.words, [id]: { ...p.words[id], starred: !p.words[id]?.starred } } })),
      setScore: (lessonId, step, score) => setProgress((p) => saveScore(p, lessonId, step, score)),
      replace: (p) => setProgress(() => p),
    }
  }, [stored, setStored])

  return (
    <CloudProvider stored={stored} setStored={setStored}>
      <Ctx.Provider value={value}>{children}</Ctx.Provider>
    </CloudProvider>
  )
}

// eslint-disable-next-line react/only-export-components
export function useProgress() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useProgress phải được dùng trong ProgressProvider')
  return ctx
}
