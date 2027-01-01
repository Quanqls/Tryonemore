// Lật thẻ: thẻ phóng lên một chút, xoay cả tấm sang mặt sau có đáp án rồi hạ xuống.
// Mặt trước là bản chụp nằm đè lên; thẻ thật (đã mang đáp án) chỉ hiện từ lúc bản chụp quay nghiêng hẳn.
const TIME = 660
/** Lúc thẻ đứng nghiêng, mặt trước đổi sang mặt sau */
const HALF = 350
const ZOOM = 1.07

const turned = (deg: number, size: number) => `perspective(1200px) scale(${size}) rotateY(${deg}deg)`

/**
 * Gọi trước khi đổi mặt thẻ, để còn chụp được mặt trước. Trả về hàm dọn,
 * hoặc null khi máy bật giảm chuyển động (lúc đó thẻ đổi mặt ngay).
 */
export const reveal = (card: HTMLElement): (() => void) | null => {
  const host = card.parentElement
  if (!host || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null

  const front = card.cloneNode(true) as HTMLElement
  front.classList.remove('lit')
  front.classList.add('turn-front')
  front.setAttribute('aria-hidden', 'true')
  front.inert = true
  Object.assign(front.style, { left: `${card.offsetLeft}px`, top: `${card.offsetTop}px`, width: `${card.offsetWidth}px`, height: `${card.offsetHeight}px` })
  host.append(front)
  host.classList.add('turning')

  // Mặt trước: phóng lên rồi quay tới khi đứng nghiêng
  front.animate(
    [
      { transform: turned(0, 1), filter: 'brightness(1)', easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
      { transform: turned(0, ZOOM), filter: 'brightness(1.08)', offset: 0.46, easing: 'cubic-bezier(0.55, 0, 1, 0.45)' },
      { transform: turned(90, ZOOM), filter: 'brightness(0.7)' },
    ],
    { duration: HALF, fill: 'forwards' },
  )
  // Mặt sau: quay nốt từ bên kia rồi hạ về cỡ thường
  const back = card.animate(
    [
      { transform: turned(-90, ZOOM), filter: 'brightness(0.7)', easing: 'cubic-bezier(0, 0.55, 0.45, 1)' },
      { transform: turned(0, ZOOM), filter: 'brightness(1.08)', offset: 0.62, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' },
      { transform: turned(0, 1), filter: 'brightness(1)' },
    ],
    { duration: TIME - HALF, delay: HALF, fill: 'backwards' },
  )
  // Giấu thẻ thật trong nửa đầu
  const hidden = card.animate([{ opacity: 0 }, { opacity: 0 }], { duration: HALF })
  card.classList.add('lit')

  const clear = () => {
    front.remove()
    host.classList.remove('turning')
  }
  const timer = window.setTimeout(clear, TIME)
  return () => {
    window.clearTimeout(timer)
    back.cancel()
    hidden.cancel()
    clear()
    card.classList.remove('lit')
  }
}
