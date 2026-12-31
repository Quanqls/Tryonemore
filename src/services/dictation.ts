import raw from '@/data/dictation.json'
import type { DictationPassage } from '@/types'

export const PASSAGES = (raw as { passages: DictationPassage[] }).passages

export const passageById = (id: string) => PASSAGES.find((p) => p.id === id)

/** Các cấp có bài nghe, theo thứ tự A1 → C2 */
export const PASSAGE_LEVELS = [...new Set(PASSAGES.map((p) => p.level))]
