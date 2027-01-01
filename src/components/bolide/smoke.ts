// Khói lốp, bụi đường và tia lửa sau xe. Vị trí mỗi hạt tính thẳng từ thời gian nên không phải giữ trạng thái.

export interface Puff {
  x: number
  y: number
  /** Nửa bề ngang, nửa bề cao (pixel CSS) */
  w: number
  h: number
  alpha: number
  color: readonly [number, number, number]
  /** Số riêng của hạt, để mỗi đám khói một hình */
  seed: number
  /** Tia lửa thì sáng gọn, khói thì mềm */
  spark?: boolean
}

const rand = (i: number, salt: number) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453
  return v - Math.floor(v)
}
const SMOKE = [0.72, 0.76, 0.88] as const
const DUST = [0.78, 0.6, 0.4] as const
const SPARK = [1.0, 0.72, 0.28] as const

/**
 * `at(ms, i)` trả về chỗ bánh xe thứ i chạm đất lúc ms (hai bánh sau trước, hai bánh trước sau).
 * Trả về hai lớp: hạt nằm sau xe và hạt bay trước xe.
 */
export const trail = (now: number, drive: number, length: number, at: (ms: number, wheel: number) => { x: number; y: number }) => {
  const back: Puff[] = []
  const front: Puff[] = []
  const emit = (count: number, life: number, make: (i: number, k: number, born: number) => [Puff[], Puff]) => {
    for (let i = 0; i < count; i++) {
      const born = ((i + rand(i, 1)) / count) * drive
      const k = (now - born) / (life * (0.65 + rand(i, 2) * 0.6))
      if (k <= 0 || k >= 1) continue
      const [list, puff] = make(i, k, born)
      list.push(puff)
    }
  }
  // Khói cuộn lên từ bốn bánh, bánh sau nhiều hơn
  emit(210, 900, (i, k, born) => {
    const wheel = i % 5 === 4 ? 2 + (i % 2) : i % 2
    const from = at(born, wheel)
    const near = i % 4 === 0
    const r = length * (0.06 + 0.16 * Math.sqrt(k)) * (0.6 + rand(i, 3) * 0.8)
    return [near ? front : back, {
      x: from.x + length * (0.06 + rand(i, 4) * 0.22) * k,
      y: from.y - length * (rand(i, 5) * 0.2) * Math.sqrt(k) - r * 0.25,
      w: r * 1.25,
      h: r,
      alpha: (near ? 0.38 : 0.68) * (1 - k) ** 1.4 * Math.min(1, k * 9),
      color: i % 3 === 0 ? DUST : SMOKE,
      seed: rand(i, 6) * 40,
    }]
  })
  // Sỏi và tia lửa văng ra sau rồi rơi xuống
  emit(70, 420, (i, k, born) => {
    const from = at(born, i % 2)
    const speed = length * (0.25 + rand(i, 7) * 0.65)
    const size = 1.2 + rand(i, 8) * 1.8
    return [i % 3 === 0 ? front : back, {
      x: from.x + speed * k,
      y: from.y - length * rand(i, 9) * 0.3 * k + length * 0.32 * k * k,
      w: size * (3 + 5 * (1 - k)),
      h: size,
      alpha: 1 - k,
      color: SPARK,
      seed: 0,
      spark: true,
    }]
  })
  return { back, front }
}
