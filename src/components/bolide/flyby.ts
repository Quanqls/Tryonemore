// Siêu xe phóng qua một đoạn đường đua đêm, khói bụi cuộn theo, và cuốn mặt trước của thẻ đi. Mặt sau đã nằm sẵn bên dưới:
// cảnh tan dần phía sau xe, lớp phủ không bắt chuột, chạm hay bấm phím bất kỳ là tắt.
import { createBackdrop, type Backdrop } from './backdrop.ts'
import { createCarView, project, type CarPose, type CarView } from './renderer.ts'
import { trail } from './smoke.ts'
import { WHEELS } from './model.ts'

/** Xe chạy qua trong chừng này, sau đó khói còn lơ lửng tới hết TIME */
const DRIVE = 1500
const TIME = 2100

let views: { car: CarView; scene: Backdrop } | null | undefined
const load = () => {
  if (views === undefined) {
    const car = createCarView()
    const scene = createBackdrop()
    views = car && scene ? { car, scene } : null
  }
  return views
}

/** Dựng mô hình trước để lần lật đầu không bị khựng */
export const warmUp = () => {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) load()
}

/**
 * Gọi trước khi đổi mặt thẻ, để còn chụp được mặt trước. Trả về hàm dừng,
 * hoặc null khi máy bật giảm chuyển động hay không có WebGL.
 */
export const flyby = (card: HTMLElement): (() => void) | null => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null
  const view = load()
  if (!view) return null
  const { car, scene } = view

  const rect = card.getBoundingClientRect()
  const layer = document.createElement('div')
  layer.className = 'flyby'
  layer.setAttribute('aria-hidden', 'true')
  layer.inert = true
  // Dải cảnh trùm quanh thẻ, chừa các nút bên dưới
  const top = Math.max(0, rect.top - 110)
  const height = rect.bottom + 12 - top
  const band = document.createElement('div')
  band.className = 'flyby-band'
  Object.assign(band.style, { top: `${top}px`, height: `${height}px` })
  const ghost = card.cloneNode(true) as HTMLElement
  ghost.classList.add('flyby-card')
  Object.assign(ghost.style, { left: `${rect.left}px`, top: `${rect.top - top}px`, width: `${rect.width}px`, height: `${rect.height}px` })
  car.canvas.className = 'flyby-car'
  band.append(scene.canvas, ghost, car.canvas)
  layer.append(band)
  document.body.append(layer)

  const w = layer.clientWidth
  const cx = rect.left + rect.width / 2
  const cy = rect.top - top + rect.height * 0.56
  /** Bề dài xe trên màn hình */
  const length = Math.min(Math.max(rect.width * 0.96, 420), w * 1.06, 660)
  const from = w + length * 0.65
  const to = -length * 0.85

  // Lao vào nhanh, chậm lại một nhịp giữa thẻ để kịp nhìn xe, rồi vọt đi
  const along = (ms: number) => {
    const t = Math.min(1, ms / DRIVE)
    return t + (0.74 * Math.sin(2 * Math.PI * t)) / (2 * Math.PI)
  }
  const poseAt = (ms: number): CarPose => {
    const p = along(ms)
    return {
      x: from + (to - from) * p,
      y: cy - (0.5 - p) * rect.height * 0.14,
      unit: (length / 4.6) * (0.82 + 0.3 * p),
      // Mũi hướng sang trái và chếch về phía người xem
      yaw: Math.PI + 0.72 - p * 0.44,
      pitch: 0.19,
      spin: p * 40,
    }
  }
  // Hai bánh sau rồi hai bánh trước
  const contacts = [2, 3, 0, 1].map((i) => [WHEELS[i].x, 0.05, WHEELS[i].z] as const)
  const ground = project(poseAt(DRIVE / 2), [0, 0, 0], w, height).y

  let frame = 0
  let hit = false
  const start = performance.now()
  const skip = () => stop()
  const stop = () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('pointerdown', skip, true)
    window.removeEventListener('keydown', skip, true)
    window.removeEventListener('wheel', skip, true)
    layer.remove()
  }
  const tick = (now: number) => {
    const ms = now - start
    const pose = poseAt(ms)
    const { back, front } = trail(ms, DRIVE * 0.92, length, (born, wheel) => project(poseAt(born), contacts[wheel], w, height))
    car.draw(pose, back, front)
    scene.draw({
      time: ms / 1000,
      fade: Math.min(1, ms / 110),
      // Ngay sau đuôi xe; khi xe đã đi hết thì cả dải cảnh đã tan
      wipe: ms < DRIVE ? pose.x + length * 0.74 : -length,
      x: pose.x,
      ground,
      length,
    })
    // Khói tan nốt ở cuối
    car.canvas.style.opacity = String(Math.min(1, (TIME - ms) / 350))
    if (!hit && pose.x - length * 0.3 <= cx) {
      hit = true
      ghost.animate(
        [
          { transform: 'perspective(900px)', opacity: 1 },
          { transform: 'perspective(900px) translate3d(-22%, -8%, 0) rotateY(-28deg) rotateZ(-9deg)', opacity: 1, offset: 0.35 },
          { transform: 'perspective(900px) translate3d(-130%, -36%, 0) rotateY(-72deg) rotateZ(-28deg)', opacity: 0 },
        ],
        { duration: 520, easing: 'cubic-bezier(0.3, 0.1, 0.6, 1)', fill: 'forwards' },
      )
    }
    if (ms < TIME) frame = requestAnimationFrame(tick)
    else stop()
  }
  window.addEventListener('pointerdown', skip, true)
  window.addEventListener('keydown', skip, true)
  window.addEventListener('wheel', skip, true)
  tick(start)
  return stop
}
