// Các bộ phận của khẩu AK-47: đoạn tam giác trong mesh.bin, hướng tách ra và thứ tự tháo.
// mesh.bin đã xếp tam giác theo đúng thứ tự này. Toạ độ: nòng hướng -X, trên +Y.

/** 0: thép nhuộm đen · 1: gỗ vân dọc thân · 2: gỗ vân dọc tay cầm · 3: thép sáng */
type Kind = 0 | 1 | 2 | 3
type V = readonly [number, number, number]

export interface Part {
  id: string
  /** [tam giác đầu tiên × 3, số chỉ số]; bộ phận bên trong thì do buildInside dựng */
  range?: readonly [number, number]
  kind: Kind
  move: V
  /** Lúc bắt đầu và lúc rời hẳn, theo đoạn cuộn 0 đến 1 */
  from: number
  /** Điểm đặt nhãn khi súng còn nguyên */
  at: V
  vi?: string
  en?: string
}

/** Đủ để một bộ phận rời hẳn ra */
const TRAVEL = 0.2

export const PARTS: Part[] = [
  { id: 'receiver', range: [804, 276], kind: 0, move: [0, 0, 0], from: 0, at: [0.6, 0.2, 0.06], vi: 'Hộp khoá nòng', en: 'receiver' },
  { id: 'magazine', range: [6828, 612], kind: 0, move: [-0.05, -0.42, 0], from: 0.06, at: [-0.06, -0.2, 0.04], vi: 'Băng đạn', en: 'magazine' },
  { id: 'cover', range: [474, 330], kind: 0, move: [0.2, 0.7, 0], from: 0.12, at: [0.4, 0.4, 0.03], vi: 'Nắp hộp khoá nòng', en: 'dust cover' },
  { id: 'spring', kind: 3, move: [0.45, 0.44, 0], from: 0.17, at: [0.6, 0.335, 0], vi: 'Lò xo đẩy về', en: 'recoil spring' },
  { id: 'carrier', range: [6330, 498], kind: 3, move: [0.1, 0.52, 0], from: 0.22, at: [0, 0.37, 0], vi: 'Khung khoá nòng', en: 'bolt carrier' },
  { id: 'bolt', kind: 3, move: [0.02, 0.3, 0], from: 0.27, at: [-0.05, 0.28, 0.02], vi: 'Khoá nòng', en: 'bolt' },
  { id: 'pin', kind: 3, move: [0.46, 0.3, 0], from: 0.31, at: [0.1, 0.28, 0], vi: 'Kim hoả', en: 'firing pin' },
  { id: 'gasTube', range: [3450, 834], kind: 1, move: [-0.4, 0.34, 0], from: 0.34, at: [-0.5, 0.42, 0.03], vi: 'Ống hơi, ốp trên', en: 'gas tube' },
  { id: 'handguard', range: [2664, 786], kind: 1, move: [-0.3, -0.36, 0], from: 0.38, at: [-0.5, 0.25, 0.085], vi: 'Ốp lót tay', en: 'handguard' },
  { id: 'rearSight', range: [1944, 720], kind: 0, move: [-0.1, 0.2, 0], from: 0.42, at: [-0.2, 0.42, 0.04], vi: 'Thước ngắm', en: 'rear sight' },
  { id: 'stock', range: [0, 474], kind: 1, move: [0.42, 0, 0], from: 0.45, at: [1.3, 0.1, 0.06], vi: 'Báng súng', en: 'stock' },
  { id: 'grip', range: [1080, 510], kind: 2, move: [0.14, -0.34, 0], from: 0.48, at: [0.65, -0.1, 0.03], vi: 'Tay cầm', en: 'pistol grip' },
  { id: 'guard', range: [5214, 264], kind: 0, move: [0.02, -0.3, 0], from: 0.5, at: [0.42, 0.06, 0.02] },
  { id: 'trigger', range: [1794, 150], kind: 0, move: [0, -0.16, 0], from: 0.52, at: [0.44, 0.1, 0.01], vi: 'Cò súng', en: 'trigger' },
  { id: 'release', range: [1590, 204], kind: 0, move: [0, -0.16, 0], from: 0.53, at: [0.28, 0.1, 0.03] },
  { id: 'rod', range: [4710, 48], kind: 3, move: [-0.35, -0.24, 0], from: 0.54, at: [-1.1, 0.23, 0], vi: 'Thông nòng', en: 'cleaning rod' },
  { id: 'gasBlock', range: [4758, 456], kind: 0, move: [-0.42, 0.14, 0], from: 0.56, at: [-1, 0.37, 0.03], vi: 'Khâu trích khí', en: 'gas block' },
  { id: 'frontSight', range: [5478, 852], kind: 0, move: [-0.36, 0.3, 0], from: 0.58, at: [-1.37, 0.43, 0.02], vi: 'Đầu ruồi', en: 'front sight' },
  { id: 'muzzle', range: [4284, 162], kind: 0, move: [-0.72, 0, 0], from: 0.6, at: [-1.48, 0.27, 0.03], vi: 'Bộ phận giảm giật', en: 'muzzle brake' },
  { id: 'barrel', range: [4446, 264], kind: 0, move: [-0.36, 0, 0], from: 0.62, at: [-0.85, 0.27, 0.03], vi: 'Nòng súng', en: 'barrel' },
]

/** Mượt ở hai đầu */
const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t))
  return c * c * (3 - 2 * c)
}
/** Bộ phận đã rời ra bao nhiêu (0 đến 1) khi cuộn tới `progress` */
export const apart = (part: Part, progress: number) => smooth((progress - part.from) / TRAVEL)

/** Các chi tiết nằm trong thân súng mà mô hình gốc không có: dựng bằng hình trụ, hộp và lò xo */
export function buildInside() {
  const pos: number[] = []
  const norm: number[] = []
  const idx: number[] = []
  const ranges: Record<string, [number, number][]> = {}

  const tube = (path: V[], radius: number, sides: number) => {
    const start = pos.length / 3
    path.forEach((p, i) => {
      const a = path[Math.max(0, i - 1)]
      const b = path[Math.min(path.length - 1, i + 1)]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      const d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len, (b[2] - a[2]) / len]
      // Hai trục vuông góc với đường tâm
      const up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
      const s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]
      const sl = Math.hypot(s[0], s[1], s[2])
      const u = s.map((n) => n / sl)
      const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]]
      for (let k = 0; k < sides; k++) {
        const t = (k / sides) * Math.PI * 2
        const n = [0, 1, 2].map((j) => u[j] * Math.cos(t) + v[j] * Math.sin(t))
        norm.push(...n)
        pos.push(p[0] + n[0] * radius, p[1] + n[1] * radius, p[2] + n[2] * radius)
      }
      if (i) {
        for (let k = 0; k < sides; k++) {
          const q = start + (i - 1) * sides
          const k2 = (k + 1) % sides
          idx.push(q + k, q + k2, q + sides + k, q + k2, q + sides + k2, q + sides + k)
        }
      }
    })
  }
  const disc = (x: number, y: number, r: number, side: number) => {
    const c = pos.length / 3
    pos.push(x, y, 0)
    norm.push(side, 0, 0)
    for (let k = 0; k < 20; k++) {
      const t = (k / 20) * Math.PI * 2
      pos.push(x, y + Math.cos(t) * r, Math.sin(t) * r)
      norm.push(side, 0, 0)
      idx.push(c, c + 1 + k, c + 1 + ((k + 1) % 20))
    }
  }
  const rod = (x0: number, x1: number, y: number, r: number) => {
    tube([[x0, y, 0], [x1, y, 0]], r, 20)
    disc(x0, y, r, -1)
    disc(x1, y, r, 1)
  }
  const box = (x0: number, x1: number, y0: number, y1: number, z: number) => {
    const faces: [V, V[]][] = [
      [[0, 0, 1], [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]],
      [[0, 0, -1], [[x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z]]],
      [[0, 1, 0], [[x0, y1, z], [x1, y1, z], [x1, y1, -z], [x0, y1, -z]]],
      [[0, -1, 0], [[x0, y0, -z], [x1, y0, -z], [x1, y0, z], [x0, y0, z]]],
      [[1, 0, 0], [[x1, y0, z], [x1, y0, -z], [x1, y1, -z], [x1, y1, z]]],
      [[-1, 0, 0], [[x0, y0, -z], [x0, y0, z], [x0, y1, z], [x0, y1, -z]]],
    ]
    for (const [n, quad] of faces) {
      const c = pos.length / 3
      for (const p of quad) {
        pos.push(...p)
        norm.push(...n)
      }
      idx.push(c, c + 1, c + 2, c, c + 2, c + 3)
    }
  }
  const part = (id: string, build: () => void) => {
    const start = idx.length
    build()
    ;(ranges[id] ??= []).push([start, idx.length - start])
  }

  part('carrier', () => {
    box(-0.07, 0.3, 0.325, 0.372, 0.034)
    box(-0.07, 0.1, 0.3, 0.326, 0.026)
    rod(-0.62, -0.06, 0.36, 0.011)
    rod(-0.68, -0.6, 0.36, 0.021)
    for (const x of [-0.665, -0.645, -0.625]) rod(x, x + 0.007, 0.36, 0.024)
  })
  part('bolt', () => {
    rod(-0.13, 0.07, 0.275, 0.018)
    rod(-0.135, -0.085, 0.275, 0.029)
    box(-0.12, -0.09, 0.262, 0.29, 0.042)
  })
  part('pin', () => {
    rod(-0.08, 0.14, 0.275, 0.006)
    rod(0.02, 0.15, 0.275, 0.0105)
    rod(-0.11, -0.08, 0.275, 0.003)
  })
  part('spring', () => {
    rod(0.3, 0.68, 0.335, 0.006)
    box(0.66, 0.7, 0.31, 0.36, 0.022)
    tube(Array.from({ length: 24 * 14 + 1 }, (_, i): V => {
      const t = (i / 14) * Math.PI * 2
      return [0.3 + (i / (24 * 14)) * 0.35, 0.335 + Math.cos(t) * 0.017, Math.sin(t) * 0.017]
    }), 0.0032, 6)
  })
  // Đoạn nòng nằm trong ốp lót tay
  part('barrel', () => rod(-0.74, -0.13, 0.275, 0.024))
  return { pos, norm, idx, ranges }
}
