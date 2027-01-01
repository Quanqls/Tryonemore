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

// [x, nửa bề ngang, cao giữa, cao vòm bánh, gầm]
const BODY = [
  [-2.22, 0.84, 0.6, 0.72, 0.3],
  [-1.9, 0.97, 0.66, 0.84, 0.2],
  [-1.42, 1.0, 0.7, 0.92, 0.13],
  [-0.85, 0.94, 0.66, 0.8, 0.12],
  [-0.2, 0.83, 0.6, 0.62, 0.12],
  [0.45, 0.86, 0.6, 0.68, 0.12],
  [1.0, 0.98, 0.55, 0.83, 0.12],
  [1.45, 1.0, 0.49, 0.87, 0.12],
  [1.9, 0.96, 0.41, 0.66, 0.11],
  [2.2, 0.85, 0.33, 0.46, 0.11],
  [2.36, 0.66, 0.29, 0.33, 0.13],
]

export const WHEELS: { x: number; z: number }[] = [
  { x: 1.45, z: 0.86 },
  { x: 1.45, z: -0.86 },
  { x: -1.42, z: 0.86 },
  { x: -1.42, z: -0.86 },
]
export const WHEEL_Y = 0.37
const ARCH = 0.45

/** Nửa mặt cắt từ sống giữa (s = 0) qua vòm bánh, sườn xuống giữa gầm (s = 9), trả về [z, y, có nằm trong hốc bánh không] */
const section = (x: number, s: number): [number, number, boolean] => {
  const [w, hc, hf, floor] = [1, 2, 3, 4].map((k) => spline(BODY, x, k))
  const pts = [
    [0, 0, hc],
    [1, 0.22 * w, hc],
    [2, 0.45 * w, hc + (hf - hc) * 0.5],
    [3, 0.68 * w, hf],
    [4, 0.87 * w, hf - 0.04],
    [5, 0.98 * w, hf - 0.17],
    [6, 1.0 * w, floor + (hf - floor) * 0.34],
    [7, 0.94 * w, floor + 0.03],
    [8, 0.6 * w, floor],
    [9, 0, floor],
  ]
  let z = spline(pts, s, 1)
  let y = spline(pts, s, 2)
  let well = false
  for (const wheel of WHEELS.filter((q) => q.z > 0)) {
    const dx = x - wheel.x
    if (Math.abs(dx) >= ARCH) continue
    const top = WHEEL_Y + Math.sqrt(ARCH * ARCH - dx * dx)
    if (s > 3.4 && s < 7.6 && y < top) {
      y = Math.min(top, hf - 0.03)
      if (s > 6.4) z = 0.62 * w
      well = s > 5.6
    }
  }
  return [z, y, well]
}

/** Kính và mui: nửa hình trứng nằm trên thân */
const CANOPY = [
  [-1.15, 0.2, 0.62],
  [-0.75, 0.4, 0.86],
  [-0.2, 0.5, 1.0],
  [0.25, 0.52, 0.98],
  [0.7, 0.48, 0.8],
  [1.12, 0.3, 0.55],
]

const car = () => {
  const { grid, quad, block, tube, done } = builder()

  for (const side of [1, -1]) {
    // Thân: mỗi bên một lưới mặt cắt, x dày hơn để vòm bánh tròn
    grid(110, 45, (u, v) => {
      const x = -2.22 + u * 4.58
      const [z, y] = section(x, v * 9)
      return [x, y, z * side]
    }, 0, (u, v) => (section(-2.22 + u * 4.58, v * 9)[2] ? 9 : v * 9))
  }
  // Bịt đuôi và mũi
  for (const x of [-2.22, 2.36]) {
    grid(1, 36, (u, v) => {
      const [z, y] = section(x, v * 9)
      return [x, y, z * (u * 2 - 1)]
    }, 1)
  }

  // Kính lái, cửa và mui
  grid(40, 20, (u, v) => {
    const x = -1.15 + u * 2.27
    const a = (v - 0.5) * Math.PI
    const half = spline(CANOPY, x, 1)
    const top = spline(CANOPY, x, 2)
    return [x, 0.52 + (top - 0.52) * Math.pow(Math.cos(a), 0.75), half * Math.sin(a)]
  }, 2)
  // Sống mui carbon chạy ra sau và vây đuôi
  tube([[0.1, 0.995, 0], [-0.4, 0.985, 0], [-0.85, 0.87, 0], [-1.5, 0.76, 0]], 0.035, 1)
  block([[-2.15, 0.6, -0.015], [-0.85, 0.66, -0.015], [-0.85, 0.66, 0.015], [-2.15, 0.6, 0.015], [-2.15, 0.98, -0.01], [-0.95, 0.89, -0.01], [-0.95, 0.89, 0.01], [-2.15, 0.98, 0.01]], 3)
  // Hốc gió trên mui
  block([[-0.12, 0.97, -0.12], [0.36, 0.96, -0.15], [0.36, 0.96, 0.15], [-0.12, 0.97, 0.12], [-0.12, 1.02, -0.08], [0.36, 1.09, -0.17], [0.36, 1.09, 0.17], [-0.12, 1.02, 0.08]], 3)
  quad([0.365, 0.975, -0.12], [0.365, 0.975, 0.12], [0.365, 1.065, 0.14], [0.365, 1.065, -0.14], 1)

  // Cánh gió sau, hai tấm chắn đầu cánh và trụ đỡ
  grid(8, 24, (u, v) => {
    const z = (v - 0.5) * 2
    return [-2.36 + u * 0.42, 1.04 - u * 0.05 + Math.sin(u * Math.PI) * 0.03 - z * z * 0.025, z]
  }, 1)
  tube([[-1.95, 0.99, -1], [-1.95, 0.99, 1]], 0.016, 3)
  for (const s of [1, -1]) {
    block([[-2.34, 0.66, s * 0.98], [-1.98, 0.74, s * 0.98], [-1.98, 0.74, s * 1.01], [-2.34, 0.66, s * 1.01], [-2.4, 1.08, s * 0.98], [-2.0, 1.03, s * 0.98], [-2.0, 1.03, s * 1.01], [-2.4, 1.08, s * 1.01]], 3)
    tube([[-1.95, 0.6, s * 0.36], [-2.14, 1.0, s * 0.36]], 0.028, 1)
    // Gương
    tube([[0.62, 0.72, s * 0.55], [0.66, 0.79, s * 0.84]], 0.018, 1)
    block([[0.56, 0.76, s * 0.8], [0.74, 0.76, s * 0.8], [0.74, 0.76, s * 0.98], [0.56, 0.76, s * 0.98], [0.6, 0.84, s * 0.82], [0.72, 0.84, s * 0.82], [0.72, 0.84, s * 0.96], [0.6, 0.84, s * 0.96]], 3)
    // Đèn hậu chữ X
    tube([[-2.235, 0.4, s * 0.3], [-2.235, 0.58, s * 0.66]], 0.018, 6, 6)
    tube([[-2.235, 0.58, s * 0.3], [-2.235, 0.4, s * 0.66]], 0.018, 6, 6)
    // Cánh gạt gió hai bên cản trước
    block([[2.0, 0.1, s * 0.86], [2.38, 0.1, s * 0.82], [2.36, 0.1, s * 0.98], [2.0, 0.1, s * 1.03], [2.0, 0.32, s * 0.94], [2.22, 0.24, s * 0.9], [2.22, 0.24, s * 0.93], [2.0, 0.32, s * 0.97]], 1)
  }
  // Chữ W16.4 trên cánh gió, đọc từ phía sau
  const ink = (z: number, x: number): V => [x, 1.04 - ((x + 2.36) / 0.42) * 0.05 + 0.045 - z * z * 0.025, z]
  const glyphs: [number, number][][][] = [
    [[[0, 1], [0.25, 0], [0.5, 0.7], [0.75, 0], [1, 1]]],
    [[[0.2, 0.75], [0.6, 1], [0.6, 0]]],
    [[[1, 1], [0, 0.5], [0, 0], [1, 0], [1, 0.5], [0, 0.5]]],
    [[[0.35, 0], [0.45, 0.02]]],
    [[[0.75, 0], [0.75, 1], [0, 0.3], [1, 0.3]]],
  ]
  glyphs.forEach((strokes, i) =>
    strokes.forEach((line) => tube(line.map(([u, v]) => ink(-0.36 + i * 0.155 + u * 0.11, -2.26 + v * 0.2)), 0.011, 5, 5)),
  )

  // Lưỡi chia gió trước và bộ khuếch tán sau
  block([[1.75, 0.07, -0.95], [2.48, 0.07, -0.66], [2.48, 0.07, 0.66], [1.75, 0.07, 0.95], [1.75, 0.12, -0.95], [2.46, 0.11, -0.66], [2.46, 0.11, 0.66], [1.75, 0.12, 0.95]], 1)
  block([[-2.42, 0.2, -0.8], [-1.8, 0.09, -0.8], [-1.8, 0.09, 0.8], [-2.42, 0.2, 0.8], [-2.42, 0.25, -0.8], [-1.8, 0.16, -0.8], [-1.8, 0.16, 0.8], [-2.42, 0.25, 0.8]], 1)
  for (const z of [-0.5, -0.17, 0.17, 0.5]) tube([[-2.4, 0.2, z], [-1.95, 0.12, z]], 0.022, 1, 5)

  // Lưới tản nhiệt hình móng ngựa: vòm trên tròn, đáy phẳng
  const arch: V[] = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * Math.PI
    return [2.4 - Math.sin(a) * 0.03, 0.22 + Math.pow(Math.sin(a), 0.75) * 0.19, Math.cos(a) * 0.21]
  })
  grid(16, 1, (u, v) => {
    const p = arch[Math.round(u * 16)]
    return [2.385 - (v ? 0.03 : 0), v ? p[1] : 0.15, p[2]]
  }, 1)
  tube([[2.4, 0.15, 0.2], ...arch, [2.4, 0.15, -0.2], [2.4, 0.15, 0.2]], 0.022, 4)
  grid(1, 16, (u, v) => {
    const a = v * Math.PI * 2
    return [2.405, 0.365 + Math.sin(a) * 0.04 * u, Math.cos(a) * 0.07 * u]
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
        const [r, z] = u ? b : a
        const t = v * Math.PI * 2
        return [Math.cos(t) * r, Math.sin(t) * r, z]
      }, m)
    })
  ring([[0.27, -0.15], [0.34, -0.17], [0.37, -0.12], [0.37, 0.12], [0.34, 0.17], [0.27, 0.16]], 7)
  ring([[0.27, 0.16], [0.24, 0.175], [0.16, 0.185], [0.07, 0.19], [0.001, 0.195]], 8)
  ring([[0.07, 0.192], [0.05, 0.215], [0.001, 0.22]], 4)
  ring([[0.27, -0.15], [0.001, -0.15]], 1)
  return done()
}

export const buildBolide = () => ({ body: car(), wheel: wheel() })
