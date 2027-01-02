// Chuyển động lật lá bài: nhún lấy đà, nhấc khỏi bàn, xoay theo lò xo rồi đáp xuống.
// Chỉ đụng transform và opacity (chạy trên luồng dựng hình nên mượt), tính sẵn 60 mốc mỗi giây.

const LENGTH = 1.15
const DAMP = 0.72
const SPEED = 10

/** Lò xo tắt dần từ 0 tới 1, nảy quá đà khoảng 4% */
const spring = (t: number) => {
  if (t <= 0) return 0
  const wd = SPEED * Math.sqrt(1 - DAMP * DAMP)
  return 1 - Math.exp(-DAMP * SPEED * t) * (Math.cos(wd * t) + ((DAMP * SPEED) / wd) * Math.sin(wd * t))
}
const hump = (t: number, end: number) => (t > 0 && t < end ? Math.sin((Math.PI * t) / end) : 0)

/** Góc xoay (độ) và độ nhấc (0..1) ở giây thứ t */
const pose = (t: number, from: number, to: number) => {
  const way = Math.sign(to - from)
  return {
    angle: t >= LENGTH ? to : from + (to - from) * spring(t - 0.09) - way * 9 * hump(t, 0.2),
    lift: hump(t - 0.04, 0.8) ** 1.3,
  }
}

const card = (angle: number, lift: number) =>
  `translate3d(0, ${(-26 * lift).toFixed(2)}px, ${(90 * lift).toFixed(2)}px) rotateZ(${(-3.5 * lift).toFixed(2)}deg) rotateY(${angle.toFixed(2)}deg)`

export interface Turn {
  /** Góc hiện tại, để bấm lật lại giữa chừng vẫn nối liền */
  angle: () => number
  stop: () => void
}

/** Xoay lá bài trong stage từ góc from tới to (0 = mặt từ, 180 = mặt nghĩa) */
export const turn = (stage: HTMLElement, from: number, to: number): Turn => {
  const frames = Math.ceil(LENGTH * 60)
  const poses = Array.from({ length: frames + 1 }, (_, i) => pose((i / frames) * LENGTH, from, to))
  const timing: KeyframeAnimationOptions = { duration: LENGTH * 1000, easing: 'linear' }
  const play = (selector: string, keyframe: (p: { angle: number; lift: number }) => Keyframe) =>
    [...stage.querySelectorAll<HTMLElement>(selector)].map((el) => el.animate(poses.map(keyframe), timing))

  const moves = [
    ...play('.deck-rotor', (p) => ({ transform: card(p.angle, p.lift) })),
    // Bóng trên bàn nhỏ và nhạt đi khi lá bài rời bàn; nghiêng thì bóng hẹp lại
    ...play('.deck-shadow', (p) => ({
      transform: `scale(${((0.45 + 0.55 * Math.abs(Math.cos((p.angle * Math.PI) / 180))) * (1 - 0.14 * p.lift)).toFixed(3)}, ${(1 - 0.25 * p.lift).toFixed(3)})`,
      opacity: 1 - 0.45 * p.lift,
    })),
    // Vệt sáng quét qua lớp ánh kim theo góc xoay
    ...play('.deck-sweep', (p) => ({ transform: `translateX(${((p.angle / 180) * 320 - 160).toFixed(1)}%)`, opacity: p.lift })),
  ]
  const start = performance.now()
  stage.classList.add('flipping')
  const timer = window.setTimeout(() => stage.classList.remove('flipping'), LENGTH * 700)
  return {
    angle: () => pose((performance.now() - start) / 1000, from, to).angle,
    stop: () => {
      window.clearTimeout(timer)
      stage.classList.remove('flipping')
      moves.forEach((m) => m.cancel())
    },
  }
}
