// Dựng mô hình AK-47 rồi ghi ra src/assets/ak47/mesh.bin: node scripts/build-ak47.mjs
// Số đo vẽ theo ảnh chụp ngang một khẩu AK-47 thật (1280x496 px, nòng hướng trái).
// Toạ độ mô hình: nòng hướng -X, trên +Y, mặt nhìn thấy lúc đầu là +Z.
import { writeFileSync } from 'node:fs'

const S = 1 / 380
const X = (px) => (px - 640) * S
const Y = (py) => 0.255 + (157 - py) * S

// Vật liệu: phải khớp với shaders.ts
const RECEIVER = 0, COVER = 1, MAGAZINE = 2, BLUED = 3, BARREL = 4, BURNT = 5, WOOD = 6, GRIPWOOD = 7, BRIGHT = 8, DARK = 9

// Cùng thứ tự với PARTS trong src/components/ak47/parts.ts
const ORDER = ['receiver', 'magazine', 'cover', 'spring', 'carrier', 'bolt', 'pin', 'gasTube', 'handguard', 'rearSight', 'stock', 'grip', 'guard', 'trigger', 'release', 'rod', 'gasBlock', 'frontSight', 'muzzle', 'barrel']
const INNER = new Set(['spring', 'carrier', 'bolt', 'pin'])
const meshes = Object.fromEntries(ORDER.map((id) => [id, { v: [], t: [] }]))
let now = meshes.receiver

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a) => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1))

const vert = (p, n, mat, edge = 0, u = 0) => now.v.push({ p, n: norm(n), mat, edge, u }) - 1
/** Tam giác, tự đảo chiều cho khớp pháp tuyến */
const tri = (a, b, c) => {
  const [A, B, C] = [now.v[a], now.v[b], now.v[c]]
  const f = cross(sub(B.p, A.p), sub(C.p, A.p))
  if (Math.hypot(...f) < 1e-10) return
  if (dot(f, add(add(A.n, B.n), C.n)) < 0) now.t.push([a, c, b])
  else now.t.push([a, b, c])
}
const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d) }

// ---------- Khối đùn từ hình nhìn ngang, vát tròn mép ----------
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0) / 2
const earclip = (pts) => {
  const idx = pts.map((_, i) => i)
  const out = []
  const c2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  let guard = 2000
  while (idx.length > 3 && guard--) {
    let best = -1
    for (let i = 0; i < idx.length; i++) {
      const [ia, ib, ic] = [idx[(i + idx.length - 1) % idx.length], idx[i], idx[(i + 1) % idx.length]]
      const [a, b, c] = [pts[ia], pts[ib], pts[ic]]
      if (c2(a, b, c) <= 1e-12) continue
      if (idx.some((j) => j !== ia && j !== ib && j !== ic && c2(a, b, pts[j]) >= 0 && c2(b, c, pts[j]) >= 0 && c2(c, a, pts[j]) >= 0)) continue
      best = i
      break
    }
    if (best < 0) break
    out.push([idx[(best + idx.length - 1) % idx.length], idx[best], idx[(best + 1) % idx.length]])
    idx.splice(best, 1)
  }
  if (idx.length === 3) out.push([...idx])
  return out
}
/** poly theo pixel ảnh; z0 là tâm theo bề dày, half là nửa bề dày, b là bán kính vát (đều tính bằng pixel) */
const plate = (poly, half, mat, { bevel = 3, z = 0 } = {}) => {
  let p = poly.map(([x, y]) => [X(x), Y(y)])
  if (area(p) < 0) p = p.reverse()
  const b = Math.min(bevel, half * 0.9) * S
  const n = p.length
  const edgeN = p.map((a, i) => { const c = p[(i + 1) % n]; const d = [c[0] - a[0], c[1] - a[1]]; const l = Math.hypot(...d) || 1; return [d[1] / l, -d[0] / l] })
  // Pháp tuyến ở đỉnh: góc tù thì làm mượt, góc gắt thì giữ cạnh
  const corners = p.map((_, i) => {
    const a = edgeN[(i + n - 1) % n], c = edgeN[i]
    const m = [a[0] + c[0], a[1] + c[1]]
    const l = Math.hypot(...m) || 1
    const miter = [m[0] / l, m[1] / l]
    const k = Math.min(2.2, 1 / Math.max(0.2, miter[0] * c[0] + miter[1] * c[1]))
    return { a, c, miter, k, smooth: a[0] * c[0] + a[1] * c[1] > 0.8 }
  })
  const inset = p.map((q, i) => [q[0] - corners[i].miter[0] * corners[i].k * b, q[1] - corners[i].miter[1] * corners[i].k * b])
  const z0 = z * S, h = half * S
  // Hai mặt phẳng
  const faces = earclip(inset)
  for (const side of [1, -1]) {
    const ids = inset.map((q) => vert([q[0], q[1], z0 + side * h], [0, 0, side], mat, 0))
    for (const [i, j, k] of faces) tri(ids[i], ids[j], ids[k])
  }
  // Viền: vát trước, thành bên, vát sau
  const STEPS = 3
  const rings = []
  for (let s = 0; s <= STEPS; s++) rings.push({ t: (s / STEPS) * Math.PI / 2, side: 1 })
  for (let s = STEPS; s >= 0; s--) rings.push({ t: (s / STEPS) * Math.PI / 2, side: -1 })
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const cols = [i, j].map((q) => {
      const cr = corners[q]
      const dir = cr.smooth ? cr.miter : edgeN[i]
      return rings.map(({ t, side }) => {
        // t = 0: mép mặt phẳng, t = 90°: thành bên
        const out = Math.sin(t)
        const pos = [
          inset[q][0] + cr.miter[0] * cr.k * b * out,
          inset[q][1] + cr.miter[1] * cr.k * b * out,
          z0 + side * (h - b * (1 - Math.cos(t))),
        ]
        return vert(pos, [dir[0] * out, dir[1] * out, side * Math.cos(t)], mat, t > 0.3 && t < 1.3 ? 1 : 0)
      })
    })
    for (let r = 0; r + 1 < rings.length; r++) quad(cols[0][r], cols[1][r], cols[1][r + 1], cols[0][r + 1])
  }
}

// ---------- Khối nối các mặt cắt siêu elip: gỗ, băng đạn, nắp ----------
/** Mỗi mặt cắt: tâm c, trục u (cao), trục v (dày), nửa trục a, b, độ vuông n (trên) và m (dưới) */
const loft = (sections, mat, { sides = 40, caps = true, us } = {}) => {
  const ring = (s) => {
    const pts = []
    for (let k = 0; k < sides; k++) {
      const t = (k / sides) * Math.PI * 2
      const c = Math.cos(t), d = Math.sin(t)
      const n = c >= 0 ? s.n : (s.m ?? s.n)
      const cu = Math.sign(c) * Math.pow(Math.abs(c), 2 / n)
      const cv = Math.sign(d) * Math.pow(Math.abs(d), 2 / n)
      pts.push(add(s.c, add(mul(s.u, cu * s.a), mul(s.v, cv * s.b))))
    }
    return pts
  }
  const rings = sections.map(ring)
  const L = rings.length
  const ids = rings.map((r, i) => r.map((p, k) => {
    const along = sub(rings[Math.min(L - 1, i + 1)][k], rings[Math.max(0, i - 1)][k])
    const around = sub(r[(k + 1) % sides], r[(k + sides - 1) % sides])
    let nn = norm(cross(around, along))
    if (dot(nn, sub(p, sections[i].c)) < 0) nn = mul(nn, -1)
    return vert(p, nn, mat, 0, us ? us(k / sides) : 0)
  }))
  for (let i = 0; i + 1 < L; i++)
    for (let k = 0; k < sides; k++) quad(ids[i][k], ids[i + 1][k], ids[i + 1][(k + 1) % sides], ids[i][(k + 1) % sides])
  if (!caps) return
  for (const [i, other] of [[0, 1], [L - 1, L - 2]]) {
    const s = sections[i]
    let out = norm(cross(s.u, s.v))
    if (dot(out, sub(s.c, sections[other].c)) < 0) out = mul(out, -1)
    const mid = vert(s.c, out, mat, 0, us ? us(0.5) : 0)
    const edge = rings[i].map((p, k) => vert(p, out, mat, 1, us ? us(k / sides) : 0))
    for (let k = 0; k < sides; k++) tri(mid, edge[k], edge[(k + 1) % sides])
  }
}
/** Mặt cắt đứng tại x, từ top đến bot (pixel), dày 2*half */
const sec = (x, top, bot, half, n = 2.6, m) => ({ c: [X(x), (Y(top) + Y(bot)) / 2, 0], u: [0, 1, 0], v: [0, 0, 1], a: (Y(top) - Y(bot)) / 2, b: half * S, n, m })
/** Mặt cắt nằm giữa hai điểm của hình nhìn ngang */
const across = (f, k, half, n = 3) => {
  const F = [X(f[0]), Y(f[1]), 0], K = [X(k[0]), Y(k[1]), 0]
  const d = sub(K, F)
  return { c: mul(add(F, K), 0.5), u: norm(d), v: [0, 0, 1], a: Math.hypot(...d) / 2, b: half * S, n }
}

// ---------- Khối tròn xoay và ống ----------
/** Tiện quanh trục song song X (hoặc Z): profile là [vị trí dọc trục, bán kính] theo pixel */
const lathe = (profile, y, mat, { z = 0, sides = 32, axis = 'x', x = 0 } = {}) => {
  const at = (a, r, t) => axis === 'x'
    ? [X(a), Y(y) + Math.cos(t) * r * S, z * S + Math.sin(t) * r * S]
    : [X(x) + Math.cos(t) * r * S, Y(y) + Math.sin(t) * r * S, a * S]
  for (let i = 0; i + 1 < profile.length; i++) {
    const [a0, r0] = profile[i], [a1, r1] = profile[i + 1]
    const da = (a1 - a0), dr = r1 - r0
    const l = Math.hypot(da, dr)
    if (!l) continue
    const nr = Math.abs(da) / l, na = (-dr / l) * (Math.sign(da) || 1)
    const edge = l < 4 ? 1 : 0
    const ends = [[a0, r0], [a1, r1]].map(([a, r]) => Array.from({ length: sides }, (_, k) => {
      const t = (k / sides) * Math.PI * 2
      const n = axis === 'x' ? [na, Math.cos(t) * nr, Math.sin(t) * nr] : [Math.cos(t) * nr, Math.sin(t) * nr, na]
      return vert(at(a, r, t), n, mat, edge)
    }))
    for (let k = 0; k < sides; k++) quad(ends[0][k], ends[1][k], ends[1][(k + 1) % sides], ends[0][(k + 1) % sides])
  }
}
/** Thanh tròn có hai đầu vát */
const rod = (x0, x1, y, r, mat, opt) => lathe([[x0, 0], [x0, r * 0.7], [x0 + r * 0.3, r], [x1 - r * 0.3, r], [x1, r * 0.7], [x1, 0]], y, mat, opt)
/** Đinh tán, vít: chỏm tròn nhô ra trên mặt z */
const rivet = (x, y, r, z, mat = BARREL) => {
  const s = Math.sign(z)
  lathe([[z - s, r], [z + s * r * 0.25, r], [z + s * r * 0.55, r * 0.75], [z + s * r * 0.7, r * 0.4], [z + s * r * 0.75, 0]], y, mat, { axis: 'z', x, sides: 20 })
}
/** Ống chạy theo đường gấp khúc (điểm tính bằng pixel [x, y, z]); ry trong mặt nhìn ngang, rz theo bề dày */
const tube = (path, ry, mat, { rz = ry, sides = 12, closed = false } = {}) => {
  const p = path.map(([x, y, z = 0]) => [X(x), Y(y), z * S])
  const L = p.length
  const rings = p.map((c, i) => {
    const d = norm(sub(p[closed ? (i + 1) % L : Math.min(L - 1, i + 1)], p[closed ? (i + L - 1) % L : Math.max(0, i - 1)]))
    let u = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : norm(cross([0, 0, 1], d))
    const v = norm(cross(d, u))
    return Array.from({ length: sides }, (_, k) => {
      const t = (k / sides) * Math.PI * 2
      const n = add(mul(u, Math.cos(t) / ry), mul(v, Math.sin(t) / rz))
      return vert(add(c, add(mul(u, Math.cos(t) * ry * S), mul(v, Math.sin(t) * rz * S))), n, mat, 0)
    })
  })
  for (let i = 0; i + (closed ? 0 : 1) < L; i++) {
    const j = (i + 1) % L
    for (let k = 0; k < sides; k++) quad(rings[i][k], rings[j][k], rings[j][(k + 1) % sides], rings[i][(k + 1) % sides])
  }
  if (!closed) {
    for (const [i, o] of [[0, 1], [L - 1, L - 2]]) {
      const out = norm(sub(p[i], p[o]))
      const mid = vert(p[i], out, mat)
      const edge = rings[i].map((id) => vert(now.v[id].p, out, mat, 1))
      for (let k = 0; k < sides; k++) tri(mid, edge[k], edge[(k + 1) % sides])
    }
  }
}
const part = (id, build) => { now = meshes[id]; build() }
const both = (fn) => { fn(1); fn(-1) }

// ====================== Các bộ phận ======================
part('receiver', () => {
  plate([[545, 160], [895, 158], [895, 214], [760, 212], [712, 209], [698, 204], [545, 204]], 21, RECEIVER, { bevel: 3.5 })
  // Gờ trên và khối trước ôm chân nòng
  plate([[575, 159], [893, 158], [893, 166], [575, 167]], 23, RECEIVER, { bevel: 2 })
  plate([[545, 142], [578, 142], [590, 161], [545, 161]], 20.5, RECEIVER, { bevel: 3 })
  // Khối sau nối báng
  plate([[890, 156], [925, 159], [928, 166], [921, 214], [890, 216]], 22, BLUED, { bevel: 3 })
  both((s) => {
    // Khung dập lõm trên hông
    tube([[566, 179, s * 21], [654, 179, s * 21], [661, 183, s * 21], [663, 189, s * 21], [661, 195, s * 21], [654, 199, s * 21], [566, 199, s * 21], [561, 195, s * 21], [560, 189, s * 21], [561, 183, s * 21]], 2.4, RECEIVER, { closed: true, sides: 8 })
    for (const [x, y, r] of [[710, 195, 6.5], [730, 189, 6.5], [783, 201, 6.5], [815, 173, 5], [893, 175, 4], [566, 170, 3.4], [532 + 22, 152, 3.4], [873, 205, 3.4]]) rivet(x, y, r, s * 21)
    // Đường gân dập dọc thân
    tube([[668, 176, s * 21], [760, 177, s * 21], [884, 177, s * 21]], 1.6, RECEIVER, { sides: 8 })
  })
  // Lẫy gạt an toàn nằm bên phải súng
  plate([[690, 168], [704, 163], [822, 176], [852, 178], [856, 188], [846, 192], [818, 186], [704, 176]], 2.4, BLUED, { z: -25, bevel: 1.8 })
  rivet(838, 184, 8, -26, BLUED)
})

// Nắp hộp khoá nòng: lưng tròn, đuôi vát
part('cover', () => {
  loft([[577, 116], [581, 114], [640, 114], [720, 114.5], [800, 116], [840, 118], [866, 125], [884, 138], [893, 148], [896, 156]].map(([x, t]) => sec(x, t, 161, x < 580 || x > 894 ? 18 : 20.5, 3.4, 12)), COVER, { sides: 48 })
  both((s) => {
    tube([[590, 134, s * 20], [700, 134, s * 20], [835, 135, s * 20], [858, 140, s * 20]], 1.8, COVER, { sides: 8 })
    tube([[582, 150, s * 20], [884, 150, s * 20]], 2.2, COVER, { sides: 8 })
  })
  plate([[892, 148], [901, 150], [901, 160], [893, 161]], 8, DARK, { bevel: 2 })
})

part('spring', () => {
  rod(725, 885, 145, 2.5, BRIGHT)
  plate([[878, 137], [892, 138], [892, 158], [878, 158]], 9, BLUED, { bevel: 2 })
  const turns = 24, per = 14
  tube(Array.from({ length: turns * per + 1 }, (_, i) => {
    const t = (i / per) * Math.PI * 2
    return [725 + (i / (turns * per)) * 152, 145 + Math.cos(t) * 7, Math.sin(t) * 7]
  }), 1.4, BRIGHT, { sides: 6 })
})
part('carrier', () => {
  plate([[588, 130], [606, 124], [712, 128], [712, 149], [640, 149], [636, 153], [588, 152]], 12, BRIGHT, { bevel: 2.5 })
  plate([[700, 135], [724, 135], [724, 148], [700, 148]], 9, BRIGHT)
  // Cần kéo thò ra bên phải
  lathe([[-12, 0], [-12, 6], [-34, 5], [-38, 7], [-46, 6], [-48, 0]], 142, BRIGHT, { axis: 'z', x: 628, sides: 20 })
  // Thanh đẩy pít-tông
  rod(352, 594, 124, 4.5, BRIGHT)
  rod(340, 368, 124, 8, BRIGHT)
  for (const x of [372, 381, 390]) rod(x, x + 4, 124, 9, BRIGHT)
})
part('bolt', () => {
  rod(596, 690, 154, 7.5, BRIGHT)
  rod(594, 616, 154, 11, BRIGHT)
  plate([[598, 148], [612, 148], [612, 160], [598, 160]], 15, BRIGHT, { bevel: 2 })
  plate([[650, 142], [664, 142], [666, 150], [650, 150]], 4, BRIGHT, { bevel: 1.5 })
})
part('pin', () => {
  rod(612, 700, 154, 2.4, BRIGHT)
  rod(652, 704, 154, 4.2, BRIGHT)
  rod(600, 614, 154, 1.4, BRIGHT)
})

// Ống hơi (thép) và ốp gỗ trên
part('gasTube', () => {
  lathe([[250, 0], [250, 11.5], [262, 11.5], [263, 10], [336, 10], [337, 13], [346, 13], [347, 10], [486, 10], [490, 12], [494, 0]], 124, BLUED)
  loft([sec(345, 113, 136, 16, 2.4), sec(352, 109, 140, 19.5, 2.4, 5), sec(410, 108, 141, 21, 2.4, 5), sec(474, 108, 141, 21, 2.4, 5), sec(484, 111, 141, 19, 2.4, 5)], WOOD, { sides: 44 })
  plate([[340, 110], [350, 110], [350, 141], [340, 141]], 20, BLUED, { bevel: 3 })
  plate([[482, 110], [492, 110], [492, 142], [482, 142]], 20.5, BLUED, { bevel: 3 })
  // Lỗ thoát khí
  both((s) => { for (const x of [274, 286, 298, 310]) rivet(x, 120, 3.4, s * 9, DARK) })
})

part('handguard', () => {
  loft([[340, 144, 181, 21], [350, 143, 183, 23], [385, 143, 185, 27], [430, 143, 188, 26], [465, 143, 192, 26], [488, 144, 197, 27.5], [505, 145, 204, 28.5], [522, 146, 205, 27], [538, 147, 201, 23.5]]
    .map(([x, t, b, h]) => sec(x, t, b, h, 2.7)), WOOD, { sides: 48 })
  plate([[330, 141], [343, 142], [343, 184], [330, 182]], 22, BLUED, { bevel: 3 })
  plate([[537, 143], [548, 143], [548, 204], [537, 203]], 23.5, BRIGHT, { bevel: 2.5 })
  both((s) => {
    // Rãnh đỡ ngón dọc ốp
    tube([[360, 163, s * 24.5], [390, 162, s * 27], [440, 163, s * 26], [490, 167, s * 27], [520, 170, s * 26]], 3, WOOD, { rz: 2, sides: 10 })
    rivet(543, 158, 3, s * 23.5, BLUED)
  })
})

part('rearSight', () => {
  plate([[490, 119], [503, 110], [572, 110], [578, 118], [578, 145], [490, 145]], 19, BLUED, { bevel: 3.5 })
  both((s) => {
    plate([[500, 104], [522, 104], [524, 112], [500, 112]], 2.5, BLUED, { z: s * 10, bevel: 1.5 })
    rivet(506, 128, 5.5, s * 19, BLUED)
  })
  plate([[504, 101], [582, 95], [583, 101], [505, 108]], 7.5, DARK, { bevel: 1.6 })
  plate([[574, 89], [582, 89], [582, 96], [574, 96]], 7.5, DARK, { bevel: 1.2 })
  plate([[552, 92], [566, 91], [567, 104], [553, 105]], 10, BLUED, { bevel: 2 })
  both((s) => rivet(560, 98, 5, s * 10, BRIGHT))
  rod(504, 512, 106, 3, BRIGHT, { z: 0 })
})

part('stock', () => {
  const rows = [[921, 161, 214, 16], [940, 163, 226, 17], [967, 167, 243, 17.5], [1000, 172, 257, 18], [1013, 175, 262, 18.5], [1024, 168, 266, 19], [1036, 164, 271, 20], [1075, 170, 288, 21.5], [1113, 177, 303, 22.5], [1160, 186, 325, 23.5], [1182, 190, 334, 24]]
    .map(([x, t, b, h]) => sec(x, t, b, h, 2.8))
  // Đuôi báng cắt xiên
  rows.push(across([1198, 341], [1219, 197], 24, 3))
  loft(rows, WOOD, { sides: 52, caps: false })
  loft([across([1198, 341], [1219, 197], 24, 3), across([1203, 342], [1224, 198], 24, 3.4), across([1207, 340], [1228, 201], 22, 3.4)], DARK, { sides: 52 })
  rivet(1217, 215, 4, 16)
  // Đai sắt ở cổ báng và móc dây
  loft([sec(924, 160.5, 216, 17.5, 3), sec(936, 161.5, 223, 18, 3)], BLUED, { sides: 44 })
  plate([[950, 196], [990, 198], [990, 210], [950, 208]], 2.2, BLUED, { z: 19, bevel: 1.5 })
  rivet(982, 204, 4, 21)
  rivet(956, 202, 4, 21)
  tube([[964, 180], [972, 176], [977, 183], [971, 196], [962, 214], [951, 226], [942, 224], [941, 214], [950, 196]].map(([x, y]) => [x, y, 24]), 2.8, DARK, { closed: true, sides: 10 })
})

part('grip', () => {
  const g = [[[803, 222], [876, 219]], [[808, 232], [877, 232]], [[818, 252], [880, 250]], [[830, 278], [889, 279]], [[840, 305], [900, 308]], [[844, 325], [906, 326]], [[846, 338], [903, 340]], [[853, 347], [895, 346]]]
  loft(g.map(([f, k], i) => across(f, k, [13, 14, 15.5, 16, 16.5, 17, 16, 12][i], 2.5)), GRIPWOOD, { sides: 44 })
  plate([[800, 212], [879, 212], [878, 222], [802, 224]], 17, BLUED, { bevel: 2.5 })
  both((s) => rivet(855, 268, 4.5, s * 15, BLUED))
})

part('magazine', () => {
  // Cạnh trước và cạnh sau của băng đạn cong, từ miệng xuống đáy
  const front = [[620, 196], [616, 218], [610, 244], [599, 272], [585, 298], [567, 322], [547, 341], [524, 356], [507, 366]]
  const back = [[697, 197], [695, 224], [688, 250], [677, 280], [661, 310], [640, 345], [615, 376], [583, 407], [548, 431]]
  loft(front.map((f, i) => across(f, back[i], 16.5, 7)), MAGAZINE, { sides: 56, us: (k) => 0.5 - 0.5 * Math.cos(k * Math.PI * 2) })
  const lerp = (a, b, t) => a + (b - a) * t
  const along = (t, z) => front.map((f, i) => [lerp(f[0], back[i][0], t), lerp(f[1], back[i][1], t), z])
  both((s) => {
    for (const t of [0.22, 0.38, 0.54, 0.7, 0.86]) {
      const line = along(t, s * 16.2).slice(0, -1)
      const start = now.v.length
      tube(line, 3.1, MAGAZINE, { rz: 2.4, sides: 10 })
      for (let i = start; i < now.v.length; i++) now.v[i].u = t
    }
    // Hai gân ngang ở chóp
    for (const [a, b] of [[[514, 362], [553, 425]], [[527, 354], [566, 417]]]) tube([[...a, s * 17], [...b, s * 17]], 2.6, MAGAZINE, { rz: 2, sides: 8 })
  })
  plate([[504, 363], [510, 361], [551, 428], [546, 434]], 18.5, MAGAZINE, { bevel: 2 })
})

part('guard', () => {
  tube([[731, 210], [731, 236], [735, 248], [746, 254], [786, 254], [798, 249], [806, 237], [813, 213]], 2.6, BLUED, { rz: 9, sides: 12 })
})
part('trigger', () => {
  plate([[771, 206], [787, 206], [789, 219], [785, 230], [776, 238], [765, 242], [762, 238], [771, 232], [777, 222], [777, 214]], 4, BLUED, { bevel: 2 })
})
part('release', () => {
  plate([[705, 209], [730, 210], [730, 236], [723, 240], [720, 261], [712, 263], [713, 241], [706, 231]], 8, BLUED, { bevel: 2.5 })
  both((s) => rivet(716, 226, 5, s * 8, DARK))
})

part('rod', () => {
  rod(98, 552, 177, 3.1, BRIGHT)
  rod(94, 106, 177, 5, BLUED)
})

part('gasBlock', () => {
  plate([[190, 171], [190, 147], [205, 143], [229, 117], [239, 111], [262, 111], [262, 138], [245, 140], [238, 149], [241, 171]], 13.5, BLUED, { bevel: 4 })
  lathe([[189, 12], [191, 15], [239, 15], [241, 12]], 157, BLUED)
  plate([[220, 170], [236, 170], [233, 181], [224, 181]], 6, BLUED, { bevel: 2 })
  both((s) => { rivet(216, 157, 4, s * 14.5, DARK); rivet(251, 124, 3.6, s * 13.5, DARK) })
  // Khâu giữ thông nòng sát ốp
  lathe([[316, 10], [318, 15], [336, 15], [338, 12]], 157, BLUED)
  plate([[317, 165], [336, 165], [336, 183], [319, 183]], 7, BLUED, { bevel: 2.5 })
})

part('frontSight', () => {
  lathe([[69, 10], [71, 14], [80, 14], [82, 12.5], [106, 12.5], [108, 14.5], [114, 14]], 157, BLUED)
  plate([[71, 148], [77, 137], [75, 112], [74, 104], [93, 101], [93, 111], [99, 118], [103, 137], [111, 148]], 7, BLUED, { bevel: 2.5 })
  plate([[79, 127], [96, 126], [99, 141], [79, 142]], 7.6, DARK, { bevel: 1 })
  plate([[74, 166], [100, 166], [110, 172], [106, 181], [78, 181]], 6.5, BLUED, { bevel: 2 })
  // Hai tai che đầu ruồi
  both((s) => {
    tube([[83, 110, s * 4], [82, 101, s * 10], [81, 93, s * 11.5], [81, 86, s * 9], [82, 83, s * 5]], 5.5, BLUED, { rz: 2.4, sides: 12 })
    rivet(84, 111, 5.5, s * 7, DARK)
  })
  tube([[84, 104], [84, 88]], 2.2, BRIGHT, { sides: 12 })
})

part('muzzle', () => {
  lathe([[52, 0], [52, 5], [50.5, 6.5], [52, 9.5], [54, 11.5], [58, 11.5], [59, 9.2], [61.5, 9.2], [62.5, 12], [70, 12], [71, 10]], 157, BURNT)
  rivet(52, 157, 0.1, 0.1, DARK)
})

part('barrel', () => {
  lathe([[62, 8], [64, 9.5], [188, 9.5], [190, 10.5], [318, 10.5], [320, 11.5], [600, 11.5], [600, 0]], 157, BARREL)
  lathe([[52.5, 0], [52.5, 4.2]], 157, DARK)
})

// ====================== Chia nhỏ, nướng bóng đổ khe kẽ, ghi tệp ======================
const MAX_EDGE = 22 * S
const subdivide = (m) => {
  for (let pass = 0; pass < 6; pass++) {
    const mids = new Map()
    const mid = (a, b) => {
      const A = m.v[a], B = m.v[b]
      if (Math.hypot(...sub(A.p, B.p)) <= MAX_EDGE) return -1
      const key = a < b ? `${a},${b}` : `${b},${a}`
      let id = mids.get(key)
      if (id === undefined) {
        id = m.v.push({ p: mul(add(A.p, B.p), 0.5), n: norm(add(A.n, B.n)), mat: A.mat, edge: (A.edge + B.edge) / 2, u: (A.u + B.u) / 2 }) - 1
        mids.set(key, id)
      }
      return id
    }
    const out = []
    for (const [a, b, c] of m.t) {
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a)
      const cut = (ab >= 0) + (bc >= 0) + (ca >= 0)
      if (!cut) out.push([a, b, c])
      else if (cut === 3) out.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca])
      else {
        // Xoay cho cạnh ab là cạnh bị chia, và khi chia hai thì thêm bc
        let r = [[a, b, c, ab, bc, ca], [b, c, a, bc, ca, ab], [c, a, b, ca, ab, bc]]
          .find(([, , , x, y, z]) => (cut === 1 ? x >= 0 : x >= 0 && y >= 0 && z < 0))
        const [p, q, s, x, y] = r
        if (cut === 1) out.push([p, x, s], [x, q, s])
        else out.push([x, q, y], [p, x, y], [p, y, s])
      }
    }
    m.t = out
    if (!mids.size) break
  }
}
ORDER.forEach((id) => subdivide(meshes[id]))

// Lưới ô để dò tia che khuất
const CELL = 0.035
const REACH = 0.065
const grid = new Map()
const key = (x, y, z) => ((x + 64) << 14) | ((y + 64) << 7) | (z + 64)
const tris = []
for (const id of ORDER) {
  if (INNER.has(id)) continue
  const m = meshes[id]
  for (const t of m.t) {
    const [a, b, c] = t.map((i) => m.v[i].p)
    const i = tris.push([a, sub(b, a), sub(c, a)]) - 1
    const lo = [0, 1, 2].map((k) => Math.floor(Math.min(a[k], b[k], c[k]) / CELL))
    const hi = [0, 1, 2].map((k) => Math.floor(Math.max(a[k], b[k], c[k]) / CELL))
    for (let x = lo[0]; x <= hi[0]; x++)
      for (let y = lo[1]; y <= hi[1]; y++)
        for (let z = lo[2]; z <= hi[2]; z++) {
          const k = key(x, y, z)
          if (!grid.has(k)) grid.set(k, [])
          grid.get(k).push(i)
        }
  }
}
const RAYS = 24
const dirs = Array.from({ length: RAYS }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / RAYS), t = i * 2.399963
  return [Math.cos(t) * r, Math.sin(t) * r, Math.sqrt(1 - r * r)]
})
// Dữ liệu tam giác phẳng để vòng dò tia không cấp phát gì
const T = new Float64Array(tris.length * 9)
tris.forEach((t, i) => T.set(t.flat(), i * 9))
const seen = new Int32Array(tris.length)
const near = new Int32Array(tris.length)
const known = new Map()
let stamp = 0
const occlusion = (p, n) => {
  const memo = [...p, ...n].map((c) => Math.round(c * 400)).join()
  if (known.has(memo)) return known.get(memo)
  const u = norm(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n))
  const v = cross(n, u)
  const ox = p[0] + n[0] * 0.004, oy = p[1] + n[1] * 0.004, oz = p[2] + n[2] * 0.004
  let count = 0
  stamp++
  for (let x = Math.floor((ox - REACH) / CELL); x <= Math.floor((ox + REACH) / CELL); x++)
    for (let y = Math.floor((oy - REACH) / CELL); y <= Math.floor((oy + REACH) / CELL); y++)
      for (let z = Math.floor((oz - REACH) / CELL); z <= Math.floor((oz + REACH) / CELL); z++) {
        const list = grid.get(key(x, y, z))
        if (list) for (const i of list) if (seen[i] !== stamp) { seen[i] = stamp; near[count++] = i }
      }
  let blocked = 0
  for (const [a, b, c] of dirs) {
    const dx = u[0] * a + v[0] * b + n[0] * c, dy = u[1] * a + v[1] * b + n[1] * c, dz = u[2] * a + v[2] * b + n[2] * c
    let best = REACH
    for (let k = 0; k < count; k++) {
      const j = near[k] * 9
      const ax = T[j + 3], ay = T[j + 4], az = T[j + 5], bx = T[j + 6], by = T[j + 7], bz = T[j + 8]
      const px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx
      const det = ax * px + ay * py + az * pz
      if (det > -1e-10 && det < 1e-10) continue
      const sx = ox - T[j], sy = oy - T[j + 1], sz = oz - T[j + 2]
      const s = (sx * px + sy * py + sz * pz) / det
      if (s < 0 || s > 1) continue
      const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax
      const w = (dx * qx + dy * qy + dz * qz) / det
      if (w < 0 || s + w > 1) continue
      const t = (bx * qx + by * qy + bz * qz) / det
      if (t > 0.002 && t < best) best = t
    }
    blocked += 1 - best / REACH
  }
  const ao = Math.max(0.15, 1 - (blocked / RAYS) * 1.5)
  known.set(memo, ao)
  return ao
}

let vCount = 0, iCount = 0
const ranges = []
for (const id of ORDER) {
  const m = meshes[id]
  ranges.push([iCount, m.t.length * 3])
  iCount += m.t.length * 3
  vCount += m.v.length
}
const wide = vCount > 65535
const head = 12 + ORDER.length * 8
const vertBytes = vCount * 13
const pad = (4 - ((head + vertBytes) % 4)) % 4
const out = new DataView(new ArrayBuffer(head + vertBytes + pad + iCount * (wide ? 4 : 2)))
out.setUint32(0, vCount, true)
out.setUint32(4, iCount, true)
out.setUint32(8, ORDER.length, true)
ranges.forEach(([s, c], i) => { out.setUint32(12 + i * 8, s, true); out.setUint32(16 + i * 8, c, true) })
let o = head
const verts = ORDER.flatMap((id) => meshes[id].v.map((v) => ({ ...v, inner: INNER.has(id) })))
for (const v of verts) for (const c of v.p) { out.setInt16(o, Math.round(c * 16000), true); o += 2 }
for (const v of verts) for (const c of v.n) out.setInt8(o++, Math.round(c * 127))
for (const v of verts) {
  out.setUint8(o++, v.mat)
  out.setUint8(o++, Math.round(255 * (v.inner ? 1 : occlusion(v.p, v.n))))
  out.setUint8(o++, Math.round(255 * v.edge))
  out.setUint8(o++, Math.round(255 * Math.max(0, Math.min(1, v.u))))
}
o += pad
let base = 0
for (const id of ORDER) {
  for (const t of meshes[id].t) for (const i of t) {
    if (wide) { out.setUint32(o, base + i, true); o += 4 } else { out.setUint16(o, base + i, true); o += 2 }
  }
  base += meshes[id].v.length
}
writeFileSync(new URL('../src/assets/ak47/mesh.bin', import.meta.url), new Uint8Array(out.buffer))
console.log({ vCount, tris: iCount / 3, kB: Math.round(out.byteLength / 1024) })
