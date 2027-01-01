// Chiếc Bolide là ảnh thật tách nền từ ảnh Quân gửi. Vẽ bằng canvas 2D: bóng xe, vệt nhoè khi lao nhanh,
// ốp bánh quay ngay trên ảnh, hơi sương và sợi gió.
import url from '@/assets/bolide/bolide.webp'
import type { Puff } from './smoke.ts'

/** Cỡ ảnh xe, theo pixel */
const W = 1247
const H = 457
/** Chỗ bánh chạm đất trên ảnh: bánh sau, bánh trước bên gần, bánh trước bên xa, bánh sau bên gần */
export const CONTACTS = [[1180, 342], [1120, 360], [760, 450], [180, 405]] as const
/** Ốp bánh trên ảnh: tâm, nửa bề ngang, nửa bề cao, độ nghiêng */
const WHEELS = [
  { x: 758, y: 330, rx: 45, ry: 90, tilt: 0.17 },
  { x: 1173, y: 248, rx: 29, ry: 74, tilt: 0.17 },
]

export interface CarPose {
  /** Tâm xe, theo pixel CSS của canvas */
  x: number
  y: number
  /** Bề dài xe trên màn hình */
  width: number
  /** Nghiêng cả xe (radian) */
  lean: number
  /** Góc bánh đã quay (radian) */
  spin: number
  /** Đang lao nhanh đến mức nào, 0 đến 1 */
  speed: number
}

/** Một điểm trên ảnh xe nằm ở đâu trên canvas */
export const place = ({ x, y, width, lean }: CarPose, [px, py]: readonly [number, number]) => {
  const k = width / W
  const dx = (px - W / 2) * k
  const dy = (py - H / 2) * k
  return { x: x + dx * Math.cos(lean) - dy * Math.sin(lean), y: y + dx * Math.sin(lean) + dy * Math.cos(lean) }
}

let image: HTMLImageElement | null = null
export const loadCar = () => {
  if (!image) {
    image = new Image()
    image.src = url
  }
  return image.complete && image.naturalWidth > 0 ? image : null
}

const puffs = (g: CanvasRenderingContext2D, list: Puff[]) => {
  for (const p of list) {
    const [r, gr, b] = p.color.map((c) => Math.round(c * 255))
    g.save()
    g.translate(p.x, p.y)
    g.scale(p.w, p.h)
    const fill = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    fill.addColorStop(0, `rgb(${r} ${gr} ${b} / ${p.alpha})`)
    fill.addColorStop(1, `rgb(${r} ${gr} ${b} / 0)`)
    g.fillStyle = fill
    g.fillRect(-1, -1, 2, 2)
    g.restore()
  }
}

/** Xoay riêng phần ốp bánh: ép hình bầu dục thành hình tròn, xoay, rồi ép lại */
const spinWheel = (g: CanvasRenderingContext2D, img: HTMLImageElement, wheel: (typeof WHEELS)[number], angle: number) => {
  const { x, y, rx, ry, tilt } = wheel
  g.save()
  g.translate(x, y)
  g.rotate(tilt)
  g.scale(rx / ry, 1)
  g.beginPath()
  g.arc(0, 0, ry, 0, Math.PI * 2)
  g.clip()
  // Hai lớp lệch góc cho cảm giác quay nhanh
  for (const [turn, alpha] of [[0, 1], [0.35, 0.45]] as const) {
    g.save()
    g.globalAlpha = alpha
    g.rotate(angle + turn)
    g.scale(ry / rx, 1)
    g.rotate(-tilt)
    g.translate(-x, -y)
    g.drawImage(img, 0, 0, W, H)
    g.restore()
  }
  g.restore()
}

export const drawCar = (canvas: HTMLCanvasElement, pose: CarPose, back: Puff[], front: Puff[]) => {
  const img = loadCar()
  const g = canvas.getContext('2d')
  if (!img || !g) return
  const w = canvas.clientWidth || 1
  const h = canvas.clientHeight || 1
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr)
    canvas.height = Math.floor(h * dpr)
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, w, h)
  g.imageSmoothingQuality = 'high'
  const k = pose.width / W

  // Bóng đổ dưới gầm, chạy xiên theo các điểm bánh chạm đất
  g.save()
  g.translate(pose.x, pose.y)
  g.rotate(pose.lean)
  g.scale(k, k)
  g.translate(-W / 2, -H / 2)
  g.translate(650, 405)
  g.rotate(-0.08)
  g.scale(640, 62)
  const shade = g.createRadialGradient(0, 0, 0.2, 0, 0, 1)
  shade.addColorStop(0, 'rgb(0 4 20 / 0.85)')
  shade.addColorStop(1, 'rgb(0 4 20 / 0)')
  g.fillStyle = shade
  g.fillRect(-1, -1, 2, 2)
  g.restore()

  puffs(g, back)
  g.save()
  g.translate(pose.x, pose.y)
  g.rotate(pose.lean)
  g.scale(k, k)
  g.translate(-W / 2, -H / 2)
  // Vệt nhoè kéo về phía sau khi xe lao nhanh
  for (let i = 4; i > 0; i--) {
    g.globalAlpha = 0.13 * pose.speed
    g.drawImage(img, i * 42 * pose.speed, 0, W, H)
  }
  g.globalAlpha = 1
  g.drawImage(img, 0, 0, W, H)
  for (const wheel of WHEELS) spinWheel(g, img, wheel, -pose.spin)
  g.restore()
  puffs(g, front)
}
