// Mở thẻ kiểu "cửa nhật thực": một khe sáng vàng rạch giữa thẻ, mặt trước tách làm hai cánh mở ra,
// vành nhật hoa loé phía sau, đáp án đã nằm sẵn bên dưới. Lớp phủ không bắt chuột nên không phải chờ.
const TIME = 760
const SWING = 'cubic-bezier(0.77, 0, 0.175, 1)'
const OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'

const div = (name: string) => {
  const el = document.createElement('div')
  el.className = name
  return el
}

/**
 * Gọi trước khi đổi mặt thẻ, để còn chụp được mặt trước. Trả về hàm dọn,
 * hoặc null khi máy bật giảm chuyển động (lúc đó thẻ đổi mặt ngay).
 */
export const reveal = (card: HTMLElement): (() => void) | null => {
  const host = card.parentElement
  if (!host || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null

  const layer = div('reveal')
  layer.setAttribute('aria-hidden', 'true')
  layer.inert = true
  Object.assign(layer.style, { left: `${card.offsetLeft}px`, top: `${card.offsetTop}px`, width: `${card.offsetWidth}px`, height: `${card.offsetHeight}px` })

  const corona = div('reveal-corona')
  const seam = div('reveal-seam')
  const doors = (['left', 'right'] as const).map((side) => {
    const door = div(`reveal-door ${side}`)
    const face = card.cloneNode(true) as HTMLElement
    face.classList.remove('lit')
    door.append(face, div('reveal-edge'))
    return door
  })
  layer.append(corona, ...doors, seam)
  host.append(layer)

  // Khe sáng rạch dọc, rồi bung rộng và tắt
  seam.animate(
    [
      { transform: 'scale(1, 0.2)', opacity: 0 },
      { transform: 'scale(1, 1)', opacity: 1, offset: 0.16 },
      { transform: 'scale(26, 1)', opacity: 0 },
    ],
    { duration: 460, easing: OUT, fill: 'forwards' },
  )
  doors.forEach((door, i) => {
    const turn = i ? 1 : -1
    door.animate(
      [
        { transform: 'rotateY(0deg)', opacity: 1, filter: 'brightness(1)' },
        { transform: `rotateY(${turn * 66}deg)`, opacity: 1, filter: 'brightness(0.75)', offset: 0.62 },
        { transform: `rotateY(${turn * 104}deg)`, opacity: 0, filter: 'brightness(0.5)' },
      ],
      { duration: 640, delay: 60, easing: SWING, fill: 'both' },
    )
  })
  corona.animate(
    [
      { transform: 'scale(0.7)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1, offset: 0.3 },
      { transform: 'scale(1.22)', opacity: 0 },
    ],
    { duration: 640, delay: 60, easing: OUT, fill: 'both' },
  )
  card.classList.add('lit')

  const timer = window.setTimeout(() => layer.remove(), TIME)
  return () => {
    window.clearTimeout(timer)
    layer.remove()
    card.classList.remove('lit')
  }
}
