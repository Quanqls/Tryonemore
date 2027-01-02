// Mỗi mục ở thanh bên là một hành tinh, xếp từ trong ra ngoài như hệ Mặt Trời. Giáo trình là hố đen (BlackHole.tsx).
// Ảnh bề mặt: Solar System Scope (CC BY 4.0), đã thu nhỏ và nén; riêng Trái Đất ghép thêm lớp mây.
import earth from '@/assets/planets/earth.webp'
import jupiter from '@/assets/planets/jupiter.webp'
import mars from '@/assets/planets/mars.webp'
import neptune from '@/assets/planets/neptune.webp'
import saturn from '@/assets/planets/saturn.webp'
import sun from '@/assets/planets/sun.webp'
import uranus from '@/assets/planets/uranus.webp'
import venus from '@/assets/planets/venus.webp'

export type PlanetId = 'sun' | 'hole' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune'

export interface PlanetLook {
  en: string
  vi: string
  map: string
  /** Thứ tự tính từ Mặt Trời */
  order: number
  /** Trục nghiêng (độ) và độ cúi về phía người xem */
  roll: number
  nod: number
  /** Số vòng quay mỗi giây */
  spin: number
  /** Bán kính so với đĩa, và khung vẽ rộng gấp mấy lần đĩa */
  body: number
  box: number
  /** Màu lớp khí quyển ở rìa */
  air: [number, number, number]
  /** Độ gồ ghề của mặt đất */
  relief: number
  /** Độ sáng của mặt ban ngày */
  light: number
  /** Nắng chiếu chếch ra trước bao nhiêu: nhỏ thì chỉ sáng một lưỡi liềm, chữ ở giữa dễ đọc hơn */
  front: number
}

const ball = { body: 1, box: 1.36, relief: 0, light: 1, front: 0.3 }

export const PLANETS: Record<PlanetId, PlanetLook> = {
  sun: { ...ball, en: 'Sun', vi: 'Mặt Trời', map: sun, order: 0, roll: 7, nod: 0, spin: 0.022, box: 1.6, air: [1, 0.5, 0.14] },
  // Hố đen không có ảnh bề mặt; `body` là bán kính vùng tối
  hole: { ...ball, en: 'Black hole', vi: 'Hố đen', map: '', order: 1, roll: -13, nod: 9, spin: 0, body: 0.5, box: 2.3, air: [1, 0.76, 0.42] },
  venus: { ...ball, en: 'Venus', vi: 'Sao Kim', map: venus, order: 2, roll: -6, nod: 4, spin: -0.032, air: [1, 0.78, 0.46], front: 0.2, light: 0.62 },
  earth: { ...ball, en: 'Earth', vi: 'Trái Đất', map: earth, order: 3, roll: 23, nod: 14, spin: 0.034, air: [0.32, 0.6, 1], relief: 1.2, light: 1.15, front: 0.5 },
  mars: { ...ball, en: 'Mars', vi: 'Sao Hỏa', map: mars, order: 4, roll: 25, nod: 8, spin: 0.033, air: [1, 0.56, 0.36], relief: 4, front: 0.42 },
  jupiter: { ...ball, en: 'Jupiter', vi: 'Sao Mộc', map: jupiter, order: 5, roll: 8, nod: 5, spin: 0.05, air: [1, 0.8, 0.58], front: 0.22, light: 0.72 },
  saturn: { ...ball, en: 'Saturn', vi: 'Sao Thổ', map: saturn, order: 6, roll: 20, nod: 17, spin: 0.046, body: 0.66, box: 1.66, air: [1, 0.84, 0.56], front: 0.34, light: 0.8 },
  uranus: { ...ball, en: 'Uranus', vi: 'Sao Thiên Vương', map: uranus, order: 7, roll: 82, nod: 20, spin: -0.036, air: [0.5, 0.95, 1], front: 0.14, light: 0.6 },
  neptune: { ...ball, en: 'Neptune', vi: 'Sao Hải Vương', map: neptune, order: 8, roll: 28, nod: 6, spin: 0.04, air: [0.3, 0.5, 1], light: 1.1, front: 0.28 },
}
