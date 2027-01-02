// Phần dùng chung của hành tinh và hố đen ở đầu trang: nhớ vật vừa rời đi, và kéo để xoay
import type { PlanetId } from '@/components/planets'

/** Vật vừa rời đi, giữ lại một tấm hình để nó còn bay tiếp ra ngoài khung */
export const stage: { gone: { id: PlanetId; ghost: HTMLCanvasElement | null } | null } = { gone: null }

/** Chụp lại khung cuối cùng của một canvas vừa vẽ xong */
export const snap = (canvas: HTMLCanvasElement) => {
  const ghost = document.createElement('canvas')
  ghost.width = canvas.width
  ghost.height = canvas.height
  ghost.getContext('2d')?.drawImage(canvas, 0, 0)
  return ghost
}

/** Cho tấm hình vừa chụp chạy nốt đoạn cuối rồi tự gỡ */
export const release = (frame: HTMLElement, ghost: HTMLCanvasElement, how: string) => {
  ghost.className = how
  ghost.addEventListener('animationend', () => ghost.remove())
  frame.append(ghost)
}

/** Kéo ngang để xoay, kéo dọc để cúi; thả tay thì còn trôi một đoạn. `tap` chạy khi chỉ bấm chứ không kéo */
export const holdable = (button: HTMLElement, tap: () => void) => {
  const held = { x: 0, y: 0, far: 0, on: false }
  const turn = { spin: 0, nod: 0, speed: 0 }
  const down = (e: PointerEvent) => {
    Object.assign(held, { on: true, x: e.clientX, y: e.clientY, far: 0 })
    turn.speed = 0
    button.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent) => {
    if (!held.on) return
    const dx = e.clientX - held.x
    const dy = e.clientY - held.y
    held.x = e.clientX
    held.y = e.clientY
    held.far += Math.abs(dx) + Math.abs(dy)
    const size = button.clientWidth
    turn.spin -= (dx / size) * 0.36
    turn.speed = (-dx / size) * 0.36 * 22
    turn.nod = Math.max(-0.6, Math.min(0.6, turn.nod + (dy / size) * 1.6))
  }
  const up = () => { held.on = false }
  // detail = 0 là bấm bằng bàn phím
  const click = (e: MouseEvent) => { if (held.far < 8 || !e.detail) tap() }
  button.addEventListener('pointerdown', down)
  button.addEventListener('pointermove', move)
  button.addEventListener('pointerup', up)
  button.addEventListener('pointercancel', up)
  button.addEventListener('click', click)
  return {
    turn,
    step(dt: number) {
      if (held.on) return
      turn.spin += turn.speed * dt
      turn.speed *= Math.exp(-dt * 2.2)
      turn.nod *= Math.exp(-dt * 1.6)
    },
    stop() {
      button.removeEventListener('pointerdown', down)
      button.removeEventListener('pointermove', move)
      button.removeEventListener('pointerup', up)
      button.removeEventListener('pointercancel', up)
      button.removeEventListener('click', click)
    },
  }
}
