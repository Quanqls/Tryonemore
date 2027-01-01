// Hơi sương nhỏ sau bánh và sợi gió lướt qua xe. Vị trí mỗi hạt tính thẳng từ thời gian nên không phải giữ trạng thái.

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
  /** Sợi gió thì sáng gọn, sương thì mềm */
  spark?: boolean
}

const rand = (i: number, salt: number) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453
  return v - Math.floor(v)
}
const MIST = [0.72, 0.86, 1.0] as const
const GUST = [0.45, 0.72, 1.0] as const

/**
 * `at(ms, i)` trả về chỗ bánh thứ i chạm đất lúc ms (hai điểm bánh sau trước, hai điểm bánh trước sau).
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
  // Hơi sương nhỏ, mỏng sau hai bánh sau
  emit(80, 420, (i, k, born) => {
    const from = at(born, i % 2)
    const r = length * (0.012 + 0.042 * Math.sqrt(k)) * (0.7 + rand(i, 3) * 0.6)
    return [i % 2 ? front : back, {
      x: from.x + length * (0.04 + rand(i, 4) * 0.14) * k,
      y: from.y - length * rand(i, 5) * 0.06 * Math.sqrt(k) - r * 0.4,
      w: r * 2,
      h: r * 0.8,
      alpha: 0.42 * (1 - k) ** 1.5 * Math.min(1, k * 8),
      color: MIST,
      seed: rand(i, 6) * 40,
    }]
  })
  // Vài sợi gió mảnh lướt qua thân xe
  emit(34, 360, (i, k, born) => {
    const from = at(born, 2 + (i % 2))
    const reach = length * (0.5 + rand(i, 7) * 0.5)
    return [i % 3 === 0 ? front : back, {
      x: from.x - length * 0.2 + reach * k,
      y: from.y - length * (0.03 + rand(i, 8) * 0.3),
      w: length * (0.08 + rand(i, 9) * 0.1),
      h: 1.4,
      alpha: 0.85 * Math.sin(Math.PI * k),
      color: GUST,
      seed: 0,
      spark: true,
    }]
  })
  return { back, front }
}
