// Các bộ phận của khẩu AK-47: hướng tách ra và thứ tự tháo. Hình khối do scripts/build-ak47.mjs dựng,
// cùng thứ tự với danh sách dưới đây. Toạ độ: nòng hướng -X, trên +Y.

type V = readonly [number, number, number]

export interface Part {
  id: string
  /** Nằm trong thân súng, chỉ thấy khi tháo ra */
  inner?: boolean
  move: V
  /** Lúc bắt đầu tách, theo đoạn cuộn 0 đến 1 */
  from: number
  /** Điểm đặt nhãn khi súng còn nguyên */
  at: V
  vi?: string
  en?: string
}

/** Đủ để một bộ phận rời hẳn ra */
const TRAVEL = 0.22

export const PARTS: Part[] = [
  { id: 'receiver', move: [0, 0, 0], from: 0, at: [0.42, 0.17, 0.06], vi: 'Hộp khoá nòng', en: 'receiver' },
  { id: 'magazine', move: [-0.05, -0.42, 0], from: 0.06, at: [-0.08, -0.15, 0.05], vi: 'Băng đạn', en: 'magazine' },
  { id: 'cover', move: [0.2, 0.7, 0], from: 0.12, at: [0.24, 0.36, 0.05], vi: 'Nắp hộp khoá nòng', en: 'dust cover' },
  { id: 'spring', inner: true, move: [0.45, 0.44, 0], from: 0.17, at: [0.42, 0.29, 0.0], vi: 'Lò xo đẩy về', en: 'recoil spring' },
  { id: 'carrier', inner: true, move: [0.1, 0.52, 0], from: 0.22, at: [0.03, 0.32, 0.0], vi: 'Khung khoá nòng', en: 'bolt carrier' },
  { id: 'bolt', inner: true, move: [0.02, 0.3, 0], from: 0.27, at: [0.0, 0.26, 0.02], vi: 'Khoá nòng', en: 'bolt' },
  { id: 'pin', inner: true, move: [0.46, 0.3, 0], from: 0.31, at: [0.13, 0.26, 0.0], vi: 'Kim hoả', en: 'firing pin' },
  { id: 'gasTube', move: [-0.4, 0.34, 0], from: 0.34, at: [-0.63, 0.37, 0.05], vi: 'Ống hơi, ốp trên', en: 'gas tube' },
  { id: 'handguard', move: [-0.3, -0.36, 0], from: 0.38, at: [-0.58, 0.22, 0.07], vi: 'Ốp lót tay', en: 'handguard' },
  { id: 'rearSight', move: [-0.1, 0.2, 0], from: 0.42, at: [-0.26, 0.41, 0.02], vi: 'Thước ngắm', en: 'rear sight' },
  { id: 'stock', move: [0.42, 0, 0], from: 0.45, at: [1.21, 0.04, 0.06], vi: 'Báng súng', en: 'stock' },
  { id: 'grip', move: [0.14, -0.34, 0], from: 0.48, at: [0.58, -0.08, 0.04], vi: 'Tay cầm', en: 'pistol grip' },
  { id: 'guard', move: [0.02, -0.3, 0], from: 0.5, at: [0.33, -0.0, 0.02] },
  { id: 'trigger', move: [0, -0.16, 0], from: 0.52, at: [0.36, 0.08, 0.01], vi: 'Cò súng', en: 'trigger' },
  { id: 'release', move: [0, -0.16, 0], from: 0.53, at: [0.2, 0.02, 0.02] },
  { id: 'rod', move: [-0.35, -0.24, 0], from: 0.54, at: [-1.32, 0.2, 0.01], vi: 'Thông nòng', en: 'cleaning rod' },
  { id: 'gasBlock', move: [-0.42, 0.14, 0], from: 0.56, at: [-1.12, 0.27, 0.04], vi: 'Khâu trích khí', en: 'gas block' },
  { id: 'frontSight', move: [-0.36, 0.3, 0], from: 0.58, at: [-1.46, 0.42, 0.02], vi: 'Đầu ruồi', en: 'front sight' },
  { id: 'muzzle', move: [-0.72, 0, 0], from: 0.6, at: [-1.53, 0.26, 0.03], vi: 'Bộ phận giảm giật', en: 'muzzle brake' },
  { id: 'barrel', move: [-0.36, 0, 0], from: 0.62, at: [-0.95, 0.26, 0.03], vi: 'Nòng súng', en: 'barrel' },
]

/** Mượt ở hai đầu, cả vận tốc lẫn gia tốc */
const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t))
  return c * c * c * (c * (c * 6 - 15) + 10)
}
/** Bộ phận đã rời ra bao nhiêu (0 đến 1) khi cuộn tới `progress` */
export const apart = (part: Part, progress: number) => smooth((progress - part.from) / TRAVEL)
