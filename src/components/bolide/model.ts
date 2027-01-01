// Mô hình Bugatti Bolide dựng bằng mã: thân xe nối từ các mặt cắt, thêm kính, cánh gió, lưới tản nhiệt, bánh xe.
// Toạ độ tính bằng mét: mũi xe hướng +X, trên +Y, mặt đất y = 0.

/** 0: sơn thân xe (màu tính trong shader) · 1: carbon đen · 2: kính · 3: sơn xanh · 4: bạc · 5: đèn trắng · 6: đỏ · 7: lốp · 8: ốp bánh */
export interface Mesh {
  pos: Float32Array
  norm: Float32Array
  /** [vật liệu, vị trí trên mặt cắt] của từng đỉnh */
  mat: Float32Array
  idx: Uint16Array
}

type V = [number, number, number]

const builder = () => {
  const pos: number[] = []
  const mat: number[] = []
  const idx: number[] = []
  const vert = (p: V, m: number, s = 0) => {
    pos.push(...p)
    mat.push(m, s)
    return pos.length / 3 - 1
  }
  /** Lưới cols × rows điểm, nối thành tam giác */
  const grid = (cols: number, rows: number, at: (u: number, v: number) => V, m: number, param?: (u: number, v: number) => number) => {
    const first = pos.length / 3
    for (let i = 0; i <= cols; i++)
      for (let j = 0; j <= rows; j++) vert(at(i / cols, j / rows), m, param ? param(i / cols, j / rows) : 0)
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const a = first + i * (rows + 1) + j
        const b = a + rows + 1
        idx.push(a, b, a + 1, a + 1, b, b + 1)
      }
  }
  const quad = (a: V, b: V, c: V, d: V, m: number) =>
    grid(1, 1, (u, v) => [0, 1, 2].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v) as V, m)
  /** Khối tám đỉnh: bốn đỉnh dưới rồi bốn đỉnh trên, cùng chiều */
  const block = (p: V[], m: number) => {
    const [a, b, c, d, e, f, g, h] = p
    quad(a, b, c, d, m)
    quad(e, f, g, h, m)
    quad(a, b, f, e, m)
    quad(b, c, g, f, m)
    quad(c, d, h, g, m)
    quad(d, a, e, h, m)
  }
  /** Ống chạy theo đường gấp khúc */
  const tube = (path: V[], r: number, m: number, sides = 8) => {
    for (let i = 0; i + 1 < path.length; i++) {
      const a = path[i]
      const b = path[i + 1]
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
      const len = Math.hypot(d[0], d[1], d[2])
      d.forEach((_, k) => (d[k] /= len))
      const up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
      const s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]
      const sl = Math.hypot(s[0], s[1], s[2])
      s.forEach((_, k) => (s[k] /= sl))
      const t = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]]
      grid(1, sides, (u, v) => {
        const q = v * Math.PI * 2
        return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * u + (s[k] * Math.cos(q) + t[k] * Math.sin(q)) * r) as V
      }, m)
    }
  }
  const done = (): Mesh => {
    // Pháp tuyến: cộng pháp tuyến các tam giác quanh mỗi đỉnh, quay ra ngoài theo shader
    const norm = new Float32Array(pos.length)
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2]
      const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
      for (const at of [a, b, c]) for (let k = 0; k < 3; k++) norm[at + k] += n[k]
    }
    return { pos: new Float32Array(pos), norm, mat: new Float32Array(mat), idx: new Uint16Array(idx) }
  }
  return { grid, quad, block, tube, done }
}

/** Đường cong Catmull-Rom qua các mốc [x, giá trị…] xếp theo x tăng dần */
const spline = (keys: number[][], x: number, k: number) => {
  let i = 0
  while (i < keys.length - 2 && x > keys[i + 1][0]) i++
  const [p0, p1, p2, p3] = [keys[Math.max(0, i - 1)], keys[i], keys[i + 1], keys[Math.min(keys.length - 1, i + 2)]]
  const t = Math.max(0, Math.min(1, (x - p1[0]) / (p2[0] - p1[0])))
  const m1 = ((p2[k] - p0[k]) / (p2[0] - p0[0] || 1)) * (p2[0] - p1[0])
  const m2 = ((p3[k] - p1[k]) / (p3[0] - p1[0] || 1)) * (p2[0] - p1[0])
  const t2 = t * t
  const t3 = t2 * t
  return (2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * m2
}

export const WHEELS: { x: number; z: number }[] = [
  { x: 1.45, z: 0.86 },
  { x: 1.45, z: -0.86 },
  { x: -1.42, z: 0.86 },
  { x: -1.42, z: -0.86 },
]
export const WHEEL_Y = 0.395
const ARCH = 0.48

// Mỗi trạm dọc thân: [x, sống (z, y), đáy rãnh (z, y), gờ trong vòm (z, y), gờ ngoài (z, y), vai (z, y), eo (z, y), bậu y, gầm y]
const BODY = [
  [-2.22, 0.10, 0.60, 0.34, 0.56, 0.56, 0.76, 0.86, 0.74, 0.92, 0.62, 0.78, 0.46, 0.36, 0.30],
  [-1.85, 0.11, 0.70, 0.36, 0.64, 0.60, 0.90, 0.90, 0.87, 1.02, 0.72, 0.86, 0.44, 0.24, 0.18],
  [-1.42, 0.12, 0.74, 0.40, 0.68, 0.64, 0.95, 0.92, 0.92, 1.03, 0.76, 0.90, 0.46, 0.20, 0.13],
  [-0.85, 0.13, 0.70, 0.44, 0.60, 0.70, 0.78, 0.90, 0.76, 0.99, 0.62, 0.76, 0.38, 0.19, 0.11],
  [-0.20, 0.14, 0.64, 0.46, 0.56, 0.68, 0.60, 0.80, 0.58, 0.91, 0.50, 0.66, 0.28, 0.19, 0.11],
  [0.45, 0.13, 0.62, 0.44, 0.52, 0.66, 0.70, 0.84, 0.66, 0.93, 0.52, 0.70, 0.28, 0.19, 0.11],
  [1.00, 0.10, 0.54, 0.36, 0.42, 0.66, 0.84, 0.88, 0.80, 1.01, 0.62, 0.86, 0.36, 0.19, 0.11],
  [1.45, 0.08, 0.47, 0.32, 0.36, 0.66, 0.88, 0.89, 0.85, 1.03, 0.66, 0.92, 0.40, 0.19, 0.11],
  [1.90, 0.09, 0.42, 0.30, 0.30, 0.62, 0.70, 0.86, 0.66, 0.99, 0.50, 0.88, 0.28, 0.17, 0.10],
  [2.20, 0.12, 0.36, 0.26, 0.24, 0.54, 0.48, 0.78, 0.45, 0.92, 0.34, 0.82, 0.22, 0.15, 0.10],
  [2.36, 0.14, 0.34, 0.24, 0.24, 0.44, 0.32, 0.62, 0.30, 0.76, 0.24, 0.70, 0.17, 0.13, 0.10],
]
const LINES = 10

/** Điểm thứ `line` (0 = sống giữa, 9 = giữa gầm) của mặt cắt tại x: [z, y, có nằm trong hốc bánh không] */
const point = (x: number, line: number): [number, number, boolean] => {
  const at = (k: number) => spline(BODY, x, k)
  const pick = (): [number, number] => {
    if (line === 0) return [0, at(2)]
    if (line <= 6) return [at(line * 2 - 1), at(line * 2)]
    if (line === 7) return [at(9) - 0.02, at(13)]
    return [line === 8 ? at(9) - 0.14 : 0, at(14)]
  }
  let [z, y] = pick()
  let well = false
  for (const wheel of WHEELS.filter((q) => q.z > 0)) {
    const dx = Math.abs(x - wheel.x)
    if (dx >= ARCH || line < 4 || line > 8) continue
    // Vòm bánh hình bát giác, góc cạnh như xe thật
    const top = WHEEL_Y + Math.min(ARCH * 0.97, (ARCH - dx) * 2.2, ARCH * 1.34 - dx)
    if (y < top) {
      y = Math.min(top, at(10) - 0.03)
      if (line >= 7) z = 0.6
      well = line >= 6
    }
  }
  return [z, y, well]
}

/** Kính và mui: [x, nửa bề ngang chân kính, cao đỉnh] */
const CANOPY = [
  [-1.15, 0.2, 0.64],
  [-0.75, 0.4, 0.86],
  [-0.2, 0.5, 1.0],
  [0.25, 0.52, 0.98],
  [0.7, 0.47, 0.8],
  [1.15, 0.28, 0.52],
]

const car = () => {
  const { grid, quad, block, tube, done } = builder()
  const STEPS = 92

  for (const side of [1, -1]) {
    // Mỗi dải giữa hai đường gân là một lưới riêng, nên gân dọc thân sắc cạnh chứ không bị làm tròn
    for (let line = 0; line < LINES - 1; line++)
      grid(STEPS, 1, (u, v) => {
        const x = -2.22 + u * 4.58
        const [z, y] = point(x, line + v)
        return [x, y, z * side]
      }, 0, (u, v) => {
        const x = -2.22 + u * 4.58
        return point(x, line)[2] && point(x, line + 1)[2] ? 9 : line + 0.02 + v * 0.96
      })
    // Chỉ sáng chạy theo gờ vai và gờ vòm bánh
    for (const [line, r, m] of [[4, 0.006, 3], [5, 0.006, 3]] as const)
      tube(Array.from({ length: 47 }, (_, i) => {
        const x = -2.2 + (i / 46) * 4.54
        const [z, y] = point(x, line)
        return [x, y + 0.003, (z + 0.003) * side] as V
      }), r, m, 5)
  }
  // Bịt đuôi và mũi
  for (const x of [-2.22, 2.36])
    for (let line = 0; line < LINES - 1; line++)
      grid(1, 1, (u, v) => {
        const [z, y] = point(x, line + v)
        return [x, y, z * (u * 2 - 1)]
      }, 1)

  // Kính lái và mui: mặt vát phẳng, mỗi mặt một lưới
  const glass = (x: number, i: number): [number, number] => {
    const half = spline(CANOPY, x, 1)
    const top = spline(CANOPY, x, 2)
    const base = 0.46
    return [[0, top], [half * 0.5, top - 0.015], [half * 0.86, base + (top - base) * 0.66], [half * 1.12, base]][i] as [number, number]
  }
  for (const side of [1, -1]) {
    for (let i = 0; i < 3; i++)
      grid(36, 1, (u, v) => {
        const x = -1.15 + u * 2.3
        const [z0, y0] = glass(x, i)
        const [z1, y1] = glass(x, i + 1)
        return [x, y0 + (y1 - y0) * v, (z0 + (z1 - z0) * v) * side]
      }, 2)
    for (const i of [1, 3])
      tube(Array.from({ length: 24 }, (_, k) => {
        const x = -1.15 + (k / 23) * 2.3
        const [z, y] = glass(x, i)
        return [x, y + 0.004, z * side] as V
      }), 0.008, i === 3 ? 3 : 1, 5)
  }

  // Sống mui carbon chạy ra sau và vây đuôi
  tube([[0.1, 0.995, 0], [-0.4, 0.985, 0], [-0.85, 0.87, 0], [-1.5, 0.76, 0]], 0.03, 1)
  block([[-2.2, 0.6, -0.012], [-0.85, 0.66, -0.012], [-0.85, 0.66, 0.012], [-2.2, 0.6, 0.012], [-2.3, 1.02, -0.008], [-0.9, 0.9, -0.008], [-0.9, 0.9, 0.008], [-2.3, 1.02, 0.008]], 3)
  // Hốc gió trên mui
  block([[-0.16, 0.97, -0.1], [0.4, 0.955, -0.16], [0.4, 0.955, 0.16], [-0.16, 0.97, 0.1], [-0.16, 1.01, -0.06], [0.4, 1.09, -0.19], [0.4, 1.09, 0.19], [-0.16, 1.01, 0.06]], 3)
  quad([0.405, 0.975, -0.13], [0.405, 0.975, 0.13], [0.405, 1.065, 0.16], [0.405, 1.065, -0.16], 1)

  // Cánh gió sau, tấm chắn đầu cánh vát nhọn và trụ cổ ngỗng
  grid(6, 20, (u, v) => {
    const z = (v - 0.5) * 2.04
    return [-2.4 + u * 0.44, 1.07 - u * 0.06 + Math.sin(u * Math.PI) * 0.028 - z * z * 0.022, z]
  }, 1)
  tube([[-1.96, 1.01, -1.02], [-1.96, 1.01, 0], [-1.96, 1.01, 1.02]], 0.013, 3, 5)
  for (const s of [1, -1]) {
    block([[-2.3, 0.62, s * 1.0], [-2.04, 0.84, s * 1.0], [-2.04, 0.84, s * 1.025], [-2.3, 0.62, s * 1.025], [-2.54, 1.12, s * 1.0], [-1.92, 1.02, s * 1.0], [-1.92, 1.02, s * 1.025], [-2.54, 1.12, s * 1.025]], 3)
    tube([[-1.75, 0.66, s * 0.34], [-1.98, 1.06, s * 0.34], [-2.16, 1.085, s * 0.34]], 0.024, 1)
    // Gương
    tube([[0.62, 0.72, s * 0.55], [0.66, 0.8, s * 0.86]], 0.014, 1)
    block([[0.54, 0.775, s * 0.82], [0.76, 0.78, s * 0.84], [0.72, 0.78, s * 1.04], [0.56, 0.775, s * 1.0], [0.62, 0.84, s * 0.83], [0.76, 0.805, s * 0.85], [0.72, 0.805, s * 1.02], [0.62, 0.84, s * 0.98]], 3)
    // Đèn hậu chữ X
    tube([[-2.235, 0.44, s * 0.3], [-2.235, 0.68, s * 0.7]], 0.016, 6, 6)
    tube([[-2.235, 0.68, s * 0.3], [-2.235, 0.44, s * 0.7]], 0.016, 6, 6)
    // Tấm chắn gió và hai cánh vịt nhọn ở cản trước
    block([[1.92, 0.09, s * 0.9], [2.5, 0.09, s * 0.78], [2.48, 0.09, s * 0.8], [1.92, 0.09, s * 1.07], [1.92, 0.36, s * 0.99], [2.16, 0.2, s * 0.93], [2.16, 0.2, s * 0.945], [1.92, 0.36, s * 1.01]], 1)
    for (const [y, x] of [[0.3, 2.12], [0.42, 2.0]] as const)
      quad([x + 0.18, y - 0.05, s * 0.82], [x - 0.14, y + 0.04, s * 0.94], [x - 0.24, y + 0.05, s * 1.08], [x + 0.06, y - 0.04, s * 1.0], 1)
    // Lưỡi bậu cửa
    block([[-0.95, 0.07, s * 0.9], [0.95, 0.07, s * 0.92], [0.9, 0.07, s * 1.05], [-1.0, 0.07, s * 1.04], [-0.95, 0.13, s * 0.9], [0.95, 0.105, s * 0.92], [0.9, 0.105, s * 1.04], [-1.0, 0.16, s * 1.03]], 1)
  }
  // Chữ W16.4 trên cánh gió, đọc từ phía sau
  const ink = (z: number, x: number): V => [x, 1.07 - ((x + 2.4) / 0.44) * 0.06 + 0.042 - z * z * 0.022, z]
  const glyphs: [number, number][][][] = [
    [[[0, 1], [0.25, 0], [0.5, 0.7], [0.75, 0], [1, 1]]],
    [[[0.2, 0.75], [0.6, 1], [0.6, 0]]],
    [[[1, 1], [0, 0.5], [0, 0], [1, 0], [1, 0.5], [0, 0.5]]],
    [[[0.35, 0], [0.45, 0.02]]],
    [[[0.75, 0], [0.75, 1], [0, 0.3], [1, 0.3]]],
  ]
  glyphs.forEach((strokes, i) =>
    strokes.forEach((line) => tube(line.map(([u, v]) => ink(-0.36 + i * 0.155 + u * 0.11, -2.29 + v * 0.2)), 0.01, 5, 5)),
  )

  // Lưỡi chia gió trước mũi nhọn và bộ khuếch tán sau
  block([[1.75, 0.05, -0.98], [2.56, 0.05, -0.5], [2.56, 0.05, 0.5], [1.75, 0.05, 0.98], [1.75, 0.095, -0.98], [2.52, 0.085, -0.48], [2.52, 0.085, 0.48], [1.75, 0.095, 0.98]], 1)
  tube([[1.9, 0.07, -0.9], [2.565, 0.07, -0.5], [2.565, 0.07, 0.5], [1.9, 0.07, 0.9]], 0.009, 3, 5)
  block([[-2.46, 0.22, -0.82], [-1.8, 0.08, -0.82], [-1.8, 0.08, 0.82], [-2.46, 0.22, 0.82], [-2.46, 0.26, -0.82], [-1.8, 0.15, -0.82], [-1.8, 0.15, 0.82], [-2.46, 0.26, 0.82]], 1)
  for (const z of [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6])
    block([[-2.44, 0.08, z - 0.01], [-1.9, 0.08, z - 0.01], [-1.9, 0.08, z + 0.01], [-2.44, 0.08, z + 0.01], [-2.44, 0.22, z - 0.01], [-1.9, 0.11, z - 0.01], [-1.9, 0.11, z + 0.01], [-2.44, 0.22, z + 0.01]], 1)

  // Lưới tản nhiệt hình móng ngựa dựng cao, viền bạc, có thanh lưới và huy hiệu đỏ
  const shoe: V[] = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * Math.PI
    return [2.43 - Math.sin(a) * 0.05, 0.22 + Math.pow(Math.sin(a), 0.7) * 0.23, Math.cos(a) * 0.19]
  })
  grid(16, 1, (u, v) => {
    const p = shoe[Math.round(u * 16)]
    return [2.415 - (v ? 0.06 : 0), v ? p[1] : 0.12, p[2]]
  }, 1)
  tube([[2.43, 0.12, 0.15], ...shoe, [2.43, 0.12, -0.15], [2.43, 0.12, 0.15]], 0.021, 4)
  for (const z of [-0.12, -0.06, 0, 0.06, 0.12]) tube([[2.428, 0.13, z], [2.418, 0.36, z]], 0.005, 4, 4)
  grid(1, 16, (u, v) => {
    const a = v * Math.PI * 2
    return [2.44, 0.4 + Math.sin(a) * 0.036 * u, Math.cos(a) * 0.065 * u]
  }, 6)

  return done()
}

/** Bánh xe quanh trục Z, mặt ngoài hướng +Z, tâm ở gốc */
const wheel = () => {
  const { grid, done } = builder()
  const ring = (rows: [number, number][], m: number) =>
    rows.slice(1).forEach((b, i) => {
      const a = rows[i]
      grid(1, 48, (u, v) => {
        const [r0, z] = u ? b : a
        const r = r0 * 1.07
        const t = v * Math.PI * 2
        return [Math.cos(t) * r, Math.sin(t) * r, z]
      }, m)
    })
  ring([[0.27, -0.15], [0.34, -0.17], [0.37, -0.12], [0.37, 0.12], [0.34, 0.17], [0.27, 0.16]], 7)
  ring([[0.27, 0.16], [0.258, 0.19], [0.235, 0.168]], 4)
  ring([[0.235, 0.168], [0.17, 0.182], [0.07, 0.19], [0.001, 0.19]], 8)
  // Đai ốc trung tâm sáu cạnh
  grid(1, 6, (u, v) => {
    const t = v * Math.PI * 2
    return [Math.cos(t) * 0.062, Math.sin(t) * 0.062, 0.188 + u * 0.035]
  }, 3)
  grid(1, 6, (u, v) => {
    const t = v * Math.PI * 2
    return [Math.cos(t) * 0.062 * u, Math.sin(t) * 0.062 * u, 0.223]
  }, 4)
  ring([[0.27, -0.15], [0.001, -0.15]], 1)
  return done()
}

export const buildBolide = () => ({ body: car(), wheel: wheel() })
