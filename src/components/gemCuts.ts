// Sáu kiểu mài cho sáu nấc nhớ. Mỗi viên là một khối lồi, ghi bằng các mặt phẳng [nx, ny, nz, d]:
// điểm nằm trong khối khi n·p <= d. Trục y đi qua mặt bàn, vành rộng nhất nằm ở y = 0.
type Face = [number, number, number, number]

const RAD = Math.PI / 180
/** Một vòng mặt nghiêng `tilt` độ so với vành, đi qua điểm cách trục `r` ở độ cao `y` */
const ringOf = (count: number, from: number, tilt: number, r: number, y: number, down = false): Face[] =>
  Array.from({ length: count }, (_, k) => {
    const a = (from + (360 / count) * k) * RAD
    const s = Math.sin(tilt * RAD)
    const c = Math.cos(tilt * RAD) * (down ? -1 : 1)
    return [s * Math.cos(a), c, s * Math.sin(a), s * r + c * y]
  })

/** Kéo dài khối theo trục x */
const widen = (faces: Face[], by: number): Face[] =>
  faces.map(([x, y, z, d]) => {
    const size = Math.hypot(x / by, y, z)
    return [x / by / size, y / size, z / size, d / size]
  })

/** Giác tròn 57 mặt của kim cương */
const brilliant: Face[] = [
  [0, 1, 0, 0.34],
  ...ringOf(8, 0, 34, 1, 0), ...ringOf(8, 22.5, 20, 0.5, 0.34), ...ringOf(16, 11.25, 40, 0.995, 0),
  ...ringOf(16, 11.25, 42.5, 0.995, 0, true), ...ringOf(8, 0, 40.8, 1, 0, true),
]
const cushion: Face[] = [
  [0, 1, 0, 0.4],
  ...ringOf(8, 0, 42, 1, 0), ...ringOf(8, 22.5, 27, 0.6, 0.36),
  ...ringOf(8, 0, 50, 1, 0, true), ...ringOf(8, 22.5, 40, 0.98, 0, true),
]
/** Giác bậc thang: tám cạnh, mỗi cạnh xuống dần từng bậc */
const step: Face[] = [
  [0, 1, 0, 0.32],
  ...[1.26, 1.36, 0.88, 1.36, 1.26, 1.36, 0.88, 1.36].flatMap((w, k): Face[] => {
    const at = (tilt: number, r: number, y: number, down = false) => ringOf(1, k * 45, tilt, r, y, down)[0]
    return [at(48, w, 0), at(30, w - 0.14, 0.15), at(58, w, 0, true), at(46, w - 0.2, -0.32, true), at(32, w - 0.46, -0.58, true)]
  }),
]
/** Tinh thể thạch anh: lăng trụ sáu cạnh, hai đầu vót nhọn */
const crystal: Face[] = [
  ...ringOf(6, 0, 90, 0.5, 0), ...ringOf(6, 0, 52, 0.5, 0.52), ...ringOf(6, 8, 46, 0.5, -0.7, true),
]
const rough: Face[] = Array.from({ length: 20 }, (_, k): Face => {
  const y = 1 - (2 * k + 1) / 20
  const a = k * 2.4
  const r = Math.sqrt(1 - y * y)
  return [r * Math.cos(a), y, r * Math.sin(a), 0.72 + 0.2 * Math.abs(Math.sin(k * 7.3))]
})

export interface Gem {
  vi: string
  en: string
  faces: Float32Array
  count: number
  /** Ánh sáng còn lại sau khi đi qua viên đá, theo đỏ, lục, lam */
  tint: [number, number, number]
  /** Chiết suất, độ tách màu cầu vồng, độ nhám */
  optics: [number, number, number]
  /** Cúi về phía người xem và nghiêng (độ) */
  pose: [number, number]
  /** Thu nhỏ để vừa khung */
  fit: number
}

const MAX = 57
const cut = (vi: string, en: string, faces: Face[], tint: Gem['tint'], optics: Gem['optics'], pose: Gem['pose'], fit: number): Gem => {
  const all = new Float32Array(MAX * 4)
  all.set(faces.flat())
  return { vi, en, faces: all, count: faces.length, tint, optics, pose, fit }
}

export const GEMS: Gem[] = [
  cut('đá thô', 'rough stone', rough, [0.5, 0.52, 0.66], [1.4, 0, 1], [20, 8], 1.08),
  cut('thạch anh', 'quartz', crystal, [0.86, 0.9, 1], [1.55, 0.01, 0.12], [14, -24], 1.24),
  cut('thạch anh tím', 'amethyst', cushion, [0.6, 0.24, 0.92], [1.75, 0.015, 0], [48, -6], 1.12),
  cut('ngọc lục bảo', 'emerald', step, [0.04, 0.82, 0.42], [1.75, 0.012, 0], [52, 72], 1.4),
  cut('hoàng ngọc', 'topaz', widen(brilliant, 1.26), [1, 0.62, 0.14], [1.9, 0.02, 0], [50, 6], 1.34),
  cut('kim cương', 'diamond', brilliant, [0.96, 0.98, 1], [2.3, 0.05, 0], [50, -5], 1.1),
]
