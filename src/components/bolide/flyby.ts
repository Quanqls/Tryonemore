// Siêu xe phóng qua một làn gió xanh, và cuốn mặt trước của thẻ đi. Mặt sau đã nằm sẵn bên dưới:
// cảnh tan dần phía sau xe, lớp phủ không bắt chuột, chạm hay bấm phím bất kỳ là tắt.
import { createBackdrop, type Backdrop } from './backdrop.ts'
import { CONTACTS, drawCar, loadCar, place, type CarPose } from './car.ts'
import { trail } from './smoke.ts'

/** Xe chạy qua trong chừng này, sau đó sương tan nốt tới hết TIME */
const DRIVE = 1500
const TIME = 1900

let scene: Backdrop | null | undefined
const load = () => {
  if (scene === undefined) scene = createBackdrop()
  loadCar()
  return scene
}

/** Tải ảnh xe và dựng cảnh trước để lần lật đầu không bị khựng */
export const warmUp = () => {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) load()
}

/**
 * Gọi trước khi đổi mặt thẻ, để còn chụp được mặt trước. Trả về hàm dừng,
 * hoặc null khi máy bật giảm chuyển động, không có WebGL hay ảnh xe chưa tải xong.
 */
export const flyby = (card: HTMLElement): (() => void) | null => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null
  const scene = load()
  if (!scene || !loadCar()) return null
  const canvas = document.createElement('canvas')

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
  canvas.className = 'flyby-car'
  band.append(scene.canvas, ghost, canvas)
  layer.append(band)
  document.body.append(layer)

  const w = layer.clientWidth
  const cx = rect.left + rect.width / 2
  const cy = rect.top - top + rect.height * 0.56
  /** Bề dài xe trên màn hình */
  const length = Math.min(Math.max(rect.width * 1.05, 430), w * 1.08, 700)
  const from = w + length * 0.65
  const to = -length * 0.85

  // Lao vào nhanh, chậm lại một nhịp giữa thẻ để kịp nhìn xe, rồi vọt đi
  const along = (ms: number) => {
    const t = Math.min(1, ms / DRIVE)
    return t + (0.74 * Math.sin(2 * Math.PI * t)) / (2 * Math.PI)
  }
  const poseAt = (ms: number): CarPose => {
    const p = along(ms)
    const size = 0.74 + 0.4 * p
    return {
      x: from + (to - from) * p,
      // Từ xa lao gần lại: to dần và trôi xuống một chút theo hướng mũi xe
      y: cy - (0.5 - p) * rect.height * 0.2,
      width: length * size,
      lean: -0.035 + 0.05 * p,
      spin: p * 40,
      // Nhanh lúc vào và lúc ra, chậm ở giữa để thấy rõ xe
      speed: ms < DRIVE ? Math.max(0, Math.cos(2 * Math.PI * (ms / DRIVE))) ** 2 : 1,
    }
  }
  const ground = place(poseAt(DRIVE / 2), [650, 410]).y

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
    const { back, front } = trail(ms, DRIVE * 0.92, length, (born, wheel) => place(poseAt(born), CONTACTS[wheel]))
    drawCar(canvas, pose, back, front)
    scene.draw({
      time: ms / 1000,
      fade: Math.min(1, ms / 110),
      // Ngay sau đuôi xe; khi xe đã đi hết thì cả dải cảnh đã tan
      wipe: ms < DRIVE ? pose.x + length * 0.74 : -length,
      x: pose.x,
      ground,
      length,
    })
    // Sương tan nốt ở cuối
    canvas.style.opacity = String(Math.min(1, (TIME - ms) / 350))
    if (!hit && pose.x - pose.width * 0.3 <= cx) {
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
