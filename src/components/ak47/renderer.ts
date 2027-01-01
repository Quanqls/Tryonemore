// Vẽ khẩu AK-47 bằng WebGL thuần, tách được thành từng bộ phận
import meshUrl from '@/assets/ak47/mesh.bin?url'
import { PARTS, apart } from './parts.ts'
import { FRAGMENT_SHADER, VERTEX_SHADER } from './shaders.ts'

/** Đầu nòng trong toạ độ mô hình (nòng hướng -X, báng +X) */
const MUZZLE = [-1.553, 0.255, 0] as const
const FOV = 0.56

export interface Pose {
  yaw: number
  pitch: number
  /** Giật: súng lùi về phía báng */
  kick: number
  /** Giật: nòng hếch lên (radian) */
  climb: number
}

/** Chỗ đặt súng trong khung, theo pixel CSS */
export interface Place {
  x: number
  y: number
  /** Số pixel cho một đơn vị mô hình (cả khẩu dài 3,1) */
  unit: number
  /** Xoay cả khẩu trong mặt phẳng màn hình (radian) */
  roll: number
  /** Đoạn cuộn 0 đến 1: súng nguyên đến tháo rời hết */
  progress: number
}

export interface Shown {
  muzzle: { x: number; y: number; dx: number; dy: number }
  /** Vị trí từng bộ phận trên màn hình, cùng thứ tự với PARTS */
  spots: { x: number; y: number }[]
}

export interface GunView {
  draw: (pose: Pose, place: Place, time: number) => Shown
  dispose: () => void
}

const mul = (a: Float32Array, b: Float32Array) => {
  const o = new Float32Array(16)
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
  return o
}
const persp = (aspect: number, n = 0.1, f = 25) => {
  const k = 1 / Math.tan(FOV / 2)
  const nf = 1 / (n - f)
  return new Float32Array([k / aspect, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0])
}
const trans = (x: number, y: number, z: number) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1])
const rotX = (a: number) => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1])
const rotY = (a: number) => new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1])
const rotZ = (a: number) => new Float32Array([Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])

/** Tệp do scripts/build-ak47.mjs ghi ra */
function decodeMesh(buf: ArrayBuffer) {
  const dv = new DataView(buf)
  const vCount = dv.getUint32(0, true)
  const iCount = dv.getUint32(4, true)
  const nParts = dv.getUint32(8, true)
  const ranges = Array.from({ length: nParts }, (_, i) => [dv.getUint32(12 + i * 8, true), dv.getUint32(16 + i * 8, true)] as const)
  let o = 12 + nParts * 8
  const pos = new Float32Array(vCount * 3)
  for (let i = 0; i < pos.length; i++, o += 2) pos[i] = dv.getInt16(o, true) / 16000
  const norm = new Float32Array(vCount * 3)
  for (let i = 0; i < norm.length; i++) norm[i] = dv.getInt8(o++) / 127
  // Mỗi đỉnh: vật liệu, độ che khuất, mép vát, toạ độ ngang băng đạn
  const info = new Float32Array(vCount * 4)
  for (let i = 0; i < info.length; i++) info[i] = i % 4 ? dv.getUint8(o++) / 255 : dv.getUint8(o++)
  o = Math.ceil(o / 4) * 4
  const idx = new Uint16Array(iCount)
  for (let i = 0; i < iCount; i++, o += 2) idx[i] = dv.getUint16(o, true)
  return { pos, norm, info, idx, ranges }
}

/** Ném lỗi khi máy không có WebGL hoặc tải hỏng, để nơi gọi hiện hình thay thế */
export async function createGunView(canvas: HTMLCanvasElement): Promise<GunView> {
  const buf = await fetch(meshUrl).then((r) => {
    if (!r.ok) throw new Error('mesh')
    return r.arrayBuffer()
  })
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true })
  if (!gl) throw new Error('webgl')

  const prog = gl.createProgram()
  const shaders = ([[gl.VERTEX_SHADER, VERTEX_SHADER], [gl.FRAGMENT_SHADER, FRAGMENT_SHADER]] as const).map(([type, src]) => {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    gl.attachShader(prog, sh)
    return sh
  })
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'shader')
  gl.useProgram(prog)
  const u = (name: string) => gl.getUniformLocation(prog, name)

  const mesh = decodeMesh(buf)
  const buffers = ([['aPos', mesh.pos, 3], ['aNorm', mesh.norm, 3], ['aInfo', mesh.info, 4]] as const).map(([name, values, size]) => {
    const b = gl.createBuffer()
    const at = gl.getAttribLocation(prog, name)
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0)
    return b
  })
  const indices = gl.createBuffer()
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW)

  gl.enable(gl.DEPTH_TEST)

  const uMVP = u('uMVP')
  const uModel = u('uModel')
  const uCamPos = u('uCamPos')
  const uTime = u('uTime')
  const uGlow = u('uGlow')

  return {
    draw({ yaw, pitch, kick, climb }, { x, y, unit, roll, progress }, time) {
      const w = canvas.clientWidth || 1
      const h = canvas.clientHeight || 1
      // Màn hình thường cũng vẽ dày hơn cho nét
      const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2)
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr)
        canvas.height = Math.floor(h * dpr)
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)

      const zoom = h / 2 / Math.tan(FOV / 2) / unit
      // Tháo rời thì khối hình dài và cao hơn, nên dời tâm theo
      const open = Math.min(1, progress / 0.8)
      const turn = mul(rotZ(roll), mul(rotX(pitch), rotY(yaw)))
      const gun = mul(turn, mul(trans(kick + 0.14 * open, -0.1 - 0.12 * open, 0), rotZ(-climb)))
      const camera = mul(mul(trans((x / w) * 2 - 1, 1 - (y / h) * 2, 0), persp(w / h)), trans(0, 0, -zoom))
      gl.uniform3f(uCamPos, 0, 0, zoom)
      gl.uniform1f(uTime, time)

      const project = (m: Float32Array, [px, py, pz]: readonly number[]) => {
        const c = [0, 1, 3].map((r) => m[r] * px + m[4 + r] * py + m[8 + r] * pz + m[12 + r])
        return { x: (c[0] / c[2] / 2 + 0.5) * w, y: (0.5 - c[1] / c[2] / 2) * h }
      }

      let muzzle = camera
      const spots = PARTS.map((part, i) => {
        const e = apart(part, progress)
        const mid = Math.sin(Math.PI * e)
        // Vừa rời ra vừa lắc nhẹ quanh tâm mình, rời hẳn rồi thì lơ lửng
        const float = e * 0.012 * Math.sin(time * 1.3 + i * 1.7)
        const [cx, cy, cz] = part.at
        const spin = mul(trans(cx, cy, cz), mul(rotX(mid * (i % 2 ? 0.55 : -0.55)), mul(rotZ(mid * 0.1), trans(-cx, -cy, -cz))))
        const model = mul(gun, mul(trans(part.move[0] * e, part.move[1] * e + float, part.move[2] * e), spin))
        const mvp = mul(camera, model)
        if (part.id === 'muzzle') muzzle = mvp
        gl.uniformMatrix4fv(uModel, false, model)
        gl.uniformMatrix4fv(uMVP, false, mvp)
        gl.uniform1f(uGlow, mid * 0.9)
        // Súng còn nguyên thì các chi tiết bên trong bị che hết, khỏi vẽ
        const [start, count] = mesh.ranges[i]
        if (!part.inner || progress > 0) gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, start * 2)
        return project(mvp, part.at)
      })

      const a = project(muzzle, MUZZLE)
      const b = project(muzzle, [MUZZLE[0] - 0.3, MUZZLE[1], MUZZLE[2]])
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1
      return { muzzle: { x: a.x, y: a.y, dx: (b.x - a.x) / len, dy: (b.y - a.y) / len }, spots }
    },
    dispose() {
      ;[...buffers, indices].forEach((b) => gl.deleteBuffer(b))
      shaders.forEach((s) => gl.deleteShader(s))
      gl.deleteProgram(prog)
    },
  }
}
