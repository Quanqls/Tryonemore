import type { Place } from './renderer'

export const clamp = (n: number) => Math.max(0, Math.min(1, n))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Từ bề ngang này trở lên thì súng nằm cạnh chữ, hẹp hơn thì nằm dưới chữ */
export const WIDE = 860

/** Súng nằm cạnh lời giới thiệu, cuộn xuống thì ra giữa khung; màn hình dọc thì dựng đứng cho đủ chỗ */
export const placeFor = (w: number, h: number, progress: number): Place => {
  const t = clamp(progress / 0.45)
  const k = t * t * (3 - 2 * t)
  return w >= WIDE
    ? { x: lerp(w * 0.72, w * 0.5, k), y: lerp(h * 0.45, h * 0.51, k), unit: lerp(Math.min(w * 0.48, 780) / 3.3, Math.min((w * 0.9) / 4.5, (h * 0.7) / 2.05), k), roll: lerp(-0.14, 0, k), progress }
    : { x: w * 0.5, y: lerp(h * 0.7, h * 0.45, k), unit: lerp((w * 0.94) / 3.3, Math.min((h * 0.78) / 4.5, (w * 0.82) / 2.2), k), roll: lerp(-0.1, -Math.PI / 2, k), progress }
}
