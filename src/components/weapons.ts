import a1 from '@/assets/weapons/a1.webp'
import a2 from '@/assets/weapons/a2.webp'
import b1 from '@/assets/weapons/b1.webp'
import b2 from '@/assets/weapons/b2.webp'
import c1 from '@/assets/weapons/c1.webp'
import c2 from '@/assets/weapons/c2.webp'

/** Mỗi cấp một vũ khí */
export const WEAPONS: Record<string, { src: string; name: string }> = {
  A1: { src: a1, name: 'Karambit' }, A2: { src: a2, name: 'USP-S' }, B1: { src: b1, name: 'Desert Eagle' },
  B2: { src: b2, name: 'M4A4' }, C1: { src: c1, name: 'AK-47' }, C2: { src: c2, name: 'AWP' },
}
export const LEVEL_NAMES: Record<string, string> = { A1: 'Bắt đầu', A2: 'Sơ cấp', B1: 'Trung cấp', B2: 'Trung cao cấp', C1: 'Cao cấp', C2: 'Thành thạo' }
