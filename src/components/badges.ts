import { BookOpen, Flame, GraduationCap, Headphones, Layers, Mic, PencilLine, Star, Target, Trophy, type LucideIcon } from 'lucide-react'
import type { BadgeIcon } from '@/services/stats'

export const BADGE_ICONS: Record<BadgeIcon, LucideIcon> = {
  book: BookOpen, flame: Flame, star: Star, target: Target, layers: Layers, pencil: PencilLine, headphones: Headphones, cap: GraduationCap, trophy: Trophy, mic: Mic,
}
