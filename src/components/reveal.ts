// Lật thẻ theo video: các ô bo tròn xếp dọc trong một khung đen bo lớn; lật là cuộn ô đáp án từ dưới lên.
// Hai mép trên dưới của khung không có viền đen, ô nào tới đó thì nở ra sát mép.

/** Tiến độ cuộn đo từ video, mỗi mốc cách nhau 2 khung hình (30 khung/giây) */
const CURVE = [0, 0.003, 0.017, 0.04, 0.066, 0.106, 0.15, 0.213, 0.29, 0.385, 0.49, 0.575, 0.65, 0.72, 0.775, 0.82, 0.86, 0.89, 0.92, 0.94, 0.96, 0.977, 0.985, 0.99, 0.995, 0.998, 1]
const TIME = 1730

const smooth = (t: number) => Math.sin((Math.min(1, Math.max(0, t)) * Math.PI) / 2)
const progress = (ms: number) => {
  const at = Math.min(1, ms / TIME) * (CURVE.length - 1)
  const i = Math.floor(at)
  return CURVE[i] + ((CURVE[i + 1] ?? 1) - CURVE[i]) * (at - i)
}

interface Frame { width: number; height: number; side: number; gap: number; rim: number }

/** Đo khung và đặt các khoảng cách theo tỉ lệ trong video */
const measure = (frame: HTMLElement): Frame => {
  const width = frame.offsetWidth
  const side = width * 0.071
  const gap = width * 0.032
  const rim = width * 0.097
  frame.style.setProperty('--d', `${width}px`)
  return { width, height: frame.offsetHeight, side, gap, rim }
}

/** Đường viền một ô khi mép trên của nó ở độ cao top trong khung */
const outline = (f: Frame, top: number, height: number) => {
  const r = Math.min(f.width * 0.22, height / 2)
  const ys = new Set<number>()
  for (let i = 0; i <= 14; i++) {
    const e = r * (1 - Math.cos((i / 14) * (Math.PI / 2)))
    ys.add(e).add(height - e)
  }
  // Thêm điểm ở hai vùng mép khung để chỗ nở ra được cong đều
  for (let i = 0; i <= 12; i++) {
    const d = f.rim * (0.4 + (0.6 * i) / 12)
    for (const y of [d - top, f.height - d - top]) if (y > 0 && y < height) ys.add(y)
  }
  const left: string[] = []
  const right: string[] = []
  for (const y of [...ys].sort((a, b) => a - b)) {
    const inFrame = top + y
    const bezel = f.side * smooth((Math.min(inFrame, f.height - inFrame) - f.rim * 0.45) / (f.rim * 0.55))
    const e = Math.max(0, Math.min(y, height - y))
    const corner = e < r ? r * (1 - (1 - ((r - e) / r) ** 3) ** (1 / 3)) : 0
    const x = bezel + corner
    left.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`)
    right.push(`calc(100% - ${x.toFixed(1)}px) ${y.toFixed(1)}px`)
  }
  return `polygon(${[...left, ...right.reverse()].join(',')})`
}

const place = (tile: HTMLElement, f: Frame, top: number, height: number, shift: number) => {
  tile.style.transform = shift ? `translateY(${shift}px)` : ''
  tile.style.clipPath = outline(f, top + shift, height)
}

const parts = (frame: HTMLElement) => ({
  up: frame.querySelector<HTMLElement>(':scope > .peek-up')!,
  down: frame.querySelector<HTMLElement>(':scope > .peek-down')!,
})

/** Xếp khung lúc đứng yên: thẻ ở giữa, ló mép ô liền trên và liền dưới */
const rest = (frame: HTMLElement, card: HTMLElement) => {
  const f = measure(frame)
  const top = card.offsetTop
  const height = card.offsetHeight
  const { up, down } = parts(frame)
  up.style.top = `${top - f.gap - height}px`
  down.style.top = `${top + height + f.gap}px`
  up.style.height = down.style.height = `${height}px`
  place(card, f, top, height, 0)
  place(up, f, top - f.gap - height, height, 0)
  place(down, f, top + height + f.gap, height, 0)
}

/** Giữ khung đúng hình khi đổi cỡ màn hình hay đổi nội dung thẻ. Trả về hàm dọn. */
export const deck = (frame: HTMLElement, card: HTMLElement) => {
  const watcher = new ResizeObserver(() => {
    if (!frame.classList.contains('turning')) rest(frame, card)
  })
  watcher.observe(frame)
  watcher.observe(card)
  rest(frame, card)
  return () => watcher.disconnect()
}

/**
 * Gọi trước khi đổi mặt thẻ, để còn chụp được mặt cũ. way = 1: cuộn lên (ra đáp án), -1: cuộn xuống.
 * Trả về hàm dọn, hoặc null khi máy bật giảm chuyển động (lúc đó thẻ đổi mặt ngay).
 */
export const reveal = (card: HTMLElement, way: 1 | -1): (() => void) | null => {
  const frame = card.parentElement
  if (!frame || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null

  const from = card.offsetHeight
  const old = card.cloneNode(true) as HTMLElement
  old.classList.add('turn-front')
  old.setAttribute('aria-hidden', 'true')
  old.inert = true
  Object.assign(old.style, { left: `${card.offsetLeft}px`, top: `${card.offsetTop}px`, width: `${card.offsetWidth}px`, height: `${from}px` })
  frame.classList.add('turning')
  frame.append(old)

  const { up, down } = parts(frame)
  const [leading, trailing] = way === 1 ? [up, down] : [down, up]
  let start = 0
  let tick = 0

  const draw = (p: number) => {
    // Hai mặt cao khác nhau thì khung co giãn dần theo
    card.style.height = ''
    const to = card.offsetHeight
    const height = from + (to - from) * p
    card.style.height = old.style.height = up.style.height = down.style.height = `${height}px`
    const f = measure(frame)
    const top = card.offsetTop
    const pitch = height + f.gap
    up.style.top = `${top - pitch}px`
    down.style.top = `${top + pitch}px`
    place(old, f, top, height, -way * p * pitch)
    place(card, f, top, height, way * (1 - p) * pitch)
    place(leading, f, top - way * pitch, height, -way * p * pitch)
    place(trailing, f, top + way * pitch, height, way * (1 - p) * pitch)
  }

  const clear = () => {
    cancelAnimationFrame(tick)
    old.remove()
    card.style.height = ''
    frame.classList.remove('turning')
    rest(frame, card)
  }
  const step = (now: number) => {
    start ||= now
    if (now - start >= TIME) return clear()
    draw(progress(now - start))
    tick = requestAnimationFrame(step)
  }
  // Che thẻ thật ngay, trước khung hình đầu tiên
  card.style.transform = `translateY(${way * 200}%)`
  tick = requestAnimationFrame(step)
  return clear
}
