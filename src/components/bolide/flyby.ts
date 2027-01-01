// Siêu xe phóng ngang màn hình, cuốn mặt trước của thẻ đi. Mặt sau đã nằm sẵn bên dưới nên không phải chờ:
// lớp phủ không bắt chuột, và bấm sang thẻ khác là dừng ngay.
import { createCarView, type CarView } from './renderer.ts'

const TIME = 1100

let view: CarView | null | undefined
const carView = () => (view === undefined ? (view = createCarView()) : view)

/** Dựng mô hình trước để lần lật đầu không bị khựng */
export const warmUp = () => {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) carView()
}

/**
 * Gọi trước khi đổi mặt thẻ, để còn chụp được mặt trước. Trả về hàm dừng,
 * hoặc null khi máy bật giảm chuyển động hay không có WebGL.
 */
export const flyby = (card: HTMLElement): (() => void) | null => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null
  const car = carView()
  if (!car) return null

  const rect = card.getBoundingClientRect()
  const layer = document.createElement('div')
  layer.className = 'flyby'
  layer.setAttribute('aria-hidden', 'true')
  layer.inert = true
  const ghost = card.cloneNode(true) as HTMLElement
  ghost.classList.add('flyby-card')
  Object.assign(ghost.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` })
  const streaks = document.createElement('div')
  streaks.className = 'flyby-streaks'
  streaks.style.top = `${rect.top + rect.height * 0.5}px`
  layer.append(ghost, streaks, car.canvas)
  document.body.append(layer)

  const w = layer.clientWidth
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height * 0.54
  /** Bề dài xe trên màn hình */
  const length = Math.min(rect.width * 1.05, w * 0.92, 640)
  const from = w + length * 0.62
  const to = -length * 0.75

  let frame = 0
  let hit = false
  const start = performance.now()
  const stop = () => {
    cancelAnimationFrame(frame)
    layer.remove()
  }
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / TIME)
    // Lao vào nhanh, chậm lại một nhịp giữa thẻ để kịp nhìn xe, rồi vọt đi
    const p = t + (0.72 * Math.sin(2 * Math.PI * t)) / (2 * Math.PI)
    const x = from + (to - from) * p
    const size = 0.74 + 0.36 * p
    car.draw({
      x,
      y: cy - (0.5 - p) * rect.height * 0.22,
      unit: (length / 4.6) * size,
      // Mũi hướng sang trái và chếch về phía người xem
      yaw: Math.PI + 0.78 - p * 0.5,
      pitch: 0.24,
      spin: p * 38,
    })
    streaks.style.left = `${x}px`
    streaks.style.opacity = String(Math.sin(Math.PI * t))
    if (!hit && x - length * 0.3 <= cx) {
      hit = true
      ghost.animate(
        [
          { transform: 'perspective(900px)', opacity: 1 },
          { transform: 'perspective(900px) translate3d(-22%, -6%, 0) rotateY(-26deg) rotateZ(-7deg)', opacity: 1, offset: 0.35 },
          { transform: 'perspective(900px) translate3d(-125%, -30%, 0) rotateY(-70deg) rotateZ(-24deg)', opacity: 0 },
        ],
        { duration: 520, easing: 'cubic-bezier(0.3, 0.1, 0.6, 1)', fill: 'forwards' },
      )
    }
    if (t < 1) frame = requestAnimationFrame(tick)
    else stop()
  }
  tick(start)
  return stop
}
