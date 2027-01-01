// Vẽ chiếc Bolide bằng WebGL thuần, trên một canvas phủ màn hình
import { WHEELS, WHEEL_Y, buildBolide, type Mesh } from './model.ts'
import type { Puff } from './smoke.ts'

const VERTEX = `
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec2 aMat;
uniform mat4 uMVP;
uniform mat4 uModel;
varying vec3 vObj;
varying vec3 vWorld;
varying vec3 vNorm;
varying vec2 vMat;
void main() {
  vObj = aPos;
  vWorld = (uModel * vec4(aPos, 1.0)).xyz;
  vNorm = (uModel * vec4(aNorm, 0.0)).xyz;
  vMat = aMat;
  gl_Position = uMVP * vec4(aPos, 1.0);
}`

const FRAGMENT = `
precision highp float;
varying vec3 vObj;
varying vec3 vWorld;
varying vec3 vNorm;
varying vec2 vMat;
uniform vec3 uCam;

float seg(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a;
  return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0));
}
const vec3 BLUE = vec3(0.003, 0.16, 0.66);
const vec3 CARBON = vec3(0.014, 0.017, 0.024);

void main() {
  vec3 V = normalize(uCam - vWorld);
  vec3 N = normalize(vNorm);
  if (dot(N, V) < 0.0) N = -N;
  float m = floor(vMat.x + 0.5);

  vec3 albedo = CARBON;
  float gloss = 0.55;
  float metal = 0.25;
  float glow = 0.0;
  if (m == 0.0) {
    float s = vMat.y;
    float x = vObj.x;
    float z = abs(vObj.z);
    // Mũi và vòm trước xanh, sống giữa và phần dưới carbon, đuôi có dải xanh chạy trên vòm sau
    float front = step(0.18 - s * 0.16, x) * step(0.75, s) * step(s, 6.1 - smoothstep(1.2, 0.2, x) * 1.9);
    float rear = step(x, -0.55 - (s - 2.4) * 0.22) * step(2.5, s) * step(s, 4.9);
    float sill = step(5.7, s) * step(s, 6.35) * step(x, 0.9) * step(-0.9, x);
    float paint = max(max(front, rear), sill);
    // Hốc hút gió đen trên mũi và bên sườn
    float vent = step(length((vec2(x, z) - vec2(1.93, 0.36)) * vec2(2.6, 6.4) + vec2(0.0, (x - 1.93) * 1.6)), 1.0) * step(s, 4.0);
    float intake = step(length((vec2(x, vObj.y) - vec2(-0.5, 0.42)) * vec2(2.4, 5.0)), 1.0) * step(3.5, s);
    paint *= (1.0 - vent) * (1.0 - intake);
    albedo = mix(CARBON, BLUE, paint);
    gloss = mix(0.6, 0.95, paint);
    metal = mix(0.22, 0.5, paint);
    // Đèn pha chữ X trên hai vòm trước
    vec2 q = vec2(x, z);
    float cross = min(seg(q, vec2(1.5, 0.56), vec2(1.98, 0.8)), seg(q, vec2(1.62, 0.84), vec2(1.86, 0.52)));
    if (s < 5.5 && vObj.y > 0.4 && cross < 0.022) { albedo = vec3(0.9, 0.97, 1.0); glow = 1.0; }
    gloss *= 1.0 - 0.6 * max(vent, intake);
    if (s > 8.5) { albedo = CARBON * 0.4; gloss = 0.1; }
  } else if (m == 2.0) {
    albedo = vec3(0.004, 0.008, 0.016); gloss = 0.8; metal = 0.15;
  } else if (m == 3.0) {
    albedo = BLUE; gloss = 0.95; metal = 0.5;
  } else if (m == 4.0) {
    albedo = vec3(0.72, 0.74, 0.8); gloss = 0.85; metal = 0.95;
  } else if (m == 5.0) {
    albedo = vec3(0.9, 0.95, 1.0); glow = 1.0;
  } else if (m == 6.0) {
    albedo = vec3(0.75, 0.01, 0.015); glow = 0.45;
  } else if (m == 7.0) {
    albedo = vec3(0.008); gloss = 0.15; metal = 0.0;
  } else if (m == 8.0) {
    float r = length(vObj.xy);
    float a = atan(vObj.y, vObj.x);
    albedo = vec3(0.016, 0.02, 0.03); gloss = 0.75;
    // Vòng xanh và khe ốp bánh để thấy bánh đang quay
    float band = step(0.215, r) * step(r, 0.243);
    float slot = step(0.09, r) * step(r, 0.18) * step(0.86, cos(a * 3.0));
    albedo = mix(albedo, BLUE * 1.3, band);
    albedo = mix(albedo, vec3(0.55, 0.6, 0.7), slot);
  }

  vec3 R = reflect(-V, N);
  // Phòng chụp: trời sáng, hai dải đèn trên cao, sàn tối
  vec3 env = mix(vec3(0.07, 0.08, 0.11), vec3(0.42, 0.52, 0.72), smoothstep(-0.15, 0.6, R.y));
  env += vec3(1.5) * smoothstep(0.5, 0.62, R.y) * (1.0 - smoothstep(0.78, 0.9, R.y));
  env += vec3(0.9, 0.75, 0.5) * exp(-pow((R.y - 0.08) * 11.0, 2.0)) * 0.7;
  vec3 L = normalize(vec3(-0.35, 0.8, 0.5));
  float diff = max(dot(N, L), 0.0);
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), mix(8.0, 90.0, gloss));
  float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  vec3 tint = mix(vec3(1.0), albedo * 2.2 + 0.08, metal);
  vec3 col = albedo * (0.4 + diff * 0.95)
    + env * tint * gloss * (0.07 + metal * 0.16 + fres * 0.65)
    + vec3(spec * gloss * 0.65)
    + vec3(0.25, 0.55, 1.0) * fres * 0.35;
  col = mix(col, albedo * 1.25, glow);
  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`

const PUFF_VERTEX = `
attribute vec2 aCorner;
uniform vec2 uCenter;
uniform vec2 uHalf;
uniform vec2 uView;
varying vec2 vAt;
void main() {
  vAt = aCorner;
  vec2 p = (uCenter + aCorner * uHalf) / uView;
  gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
}`

const PUFF_FRAGMENT = `
precision mediump float;
varying vec2 vAt;
uniform vec3 uColor;
uniform float uAlpha, uSeed, uSpark;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  float d = length(vAt);
  float a;
  vec3 col = uColor;
  if (uSpark > 0.5) {
    a = smoothstep(1.0, 0.1, d);
    col = mix(col, vec3(1.0), smoothstep(0.5, 0.0, d));
  } else {
    float n = noise(vAt * 2.3 + uSeed) * 0.65 + noise(vAt * 5.1 + uSeed * 1.7) * 0.35;
    a = smoothstep(1.0, 0.15, d + (n - 0.5) * 0.85);
    // Mặt trên hứng sáng, mặt dưới tối hơn
    col *= 0.72 + 0.4 * n - vAt.y * 0.18;
  }
  a *= uAlpha;
  gl_FragColor = vec4(col * a, a);
}`

/** Máy quay đứng cách xe chừng này mét, canvas cao thấp gì phối cảnh vẫn vậy */
const ZOOM = 14
const mul = (a: Float32Array, b: Float32Array) => {
  const o = new Float32Array(16)
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
  return o
}
/** Phối cảnh sao cho ở khoảng cách ZOOM một mét bằng `unit` pixel */
const persp = (w: number, h: number, unit: number, n = 0.5, f = 60) => {
  const nf = 1 / (n - f)
  return new Float32Array([(2 * unit * ZOOM) / w, 0, 0, 0, 0, (2 * unit * ZOOM) / h, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0])
}
const trans = (x: number, y: number, z: number) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1])
const rotX = (a: number) => new Float32Array([1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1])
const rotY = (a: number) => new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1])
const rotZ = (a: number) => new Float32Array([Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])

export interface CarPose {
  /** Tâm xe, theo pixel CSS của canvas */
  x: number
  y: number
  /** Số pixel cho một mét (xe dài chừng 4,8 m) */
  unit: number
  yaw: number
  pitch: number
  /** Góc bánh đã quay (radian) */
  spin: number
}

const carMatrix = ({ yaw, pitch }: CarPose) => mul(rotX(pitch), mul(rotY(yaw), trans(0, -0.5, 0)))
// Dời tâm sau phép chiếu nên xe ở đâu trên màn hình cũng cùng một góc nhìn
const cameraFor = ({ x, y, unit }: CarPose, w: number, h: number) =>
  mul(mul(trans((x / w) * 2 - 1, 1 - (y / h) * 2, 0), persp(w, h, unit)), trans(0, 0, -ZOOM))

/** Một điểm trên xe nằm ở đâu trên canvas (pixel CSS) */
export const project = (pose: CarPose, [px, py, pz]: readonly [number, number, number], w: number, h: number) => {
  const m = mul(cameraFor(pose, w, h), carMatrix(pose))
  const c = [0, 1, 3].map((r) => m[r] * px + m[4 + r] * py + m[8 + r] * pz + m[12 + r])
  return { x: (c[0] / c[2] / 2 + 0.5) * w, y: (0.5 - c[1] / c[2] / 2) * h }
}

export interface CarView {
  canvas: HTMLCanvasElement
  draw: (pose: CarPose, back?: Puff[], front?: Puff[]) => void
}

/** Trả về null khi máy không có WebGL */
export const createCarView = (): CarView | null => {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true })
  const prog = gl?.createProgram()
  if (!gl || !prog) return null
  for (const [type, src] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    gl.attachShader(prog, shader)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null

  const smoke = gl.createProgram()!
  for (const [type, src] of [[gl.VERTEX_SHADER, PUFF_VERTEX], [gl.FRAGMENT_SHADER, PUFF_FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    gl.attachShader(smoke, shader)
  }
  gl.bindAttribLocation(smoke, 0, 'aCorner')
  gl.linkProgram(smoke)
  if (!gl.getProgramParameter(smoke, gl.LINK_STATUS)) return null
  const corners = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, corners)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const [uCenter, uHalf, uView, uColor, uAlpha, uSeed, uSpark] = ['uCenter', 'uHalf', 'uView', 'uColor', 'uAlpha', 'uSeed', 'uSpark'].map((n) => gl.getUniformLocation(smoke, n))
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.enableVertexAttribArray(0)

  const puffs = (list: Puff[], w: number, h: number) => {
    gl.useProgram(smoke)
    gl.disable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND)
    gl.bindBuffer(gl.ARRAY_BUFFER, corners)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.uniform2f(uView, w, h)
    for (const p of list) {
      gl.uniform2f(uCenter, p.x, p.y)
      gl.uniform2f(uHalf, p.w, p.h)
      gl.uniform3f(uColor, ...p.color)
      gl.uniform1f(uAlpha, p.alpha)
      gl.uniform1f(uSeed, p.seed)
      gl.uniform1f(uSpark, p.spark ? 1 : 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    gl.useProgram(prog)
    gl.disable(gl.BLEND)
    gl.enable(gl.DEPTH_TEST)
  }

  const attrs = (['aPos', 'aNorm', 'aMat'] as const).map((name) => {
    const at = gl.getAttribLocation(prog, name)
    gl.enableVertexAttribArray(at)
    return at
  })
  const upload = (mesh: Mesh) => {
    const buffers = [mesh.pos, mesh.norm, mesh.mat].map((data) => {
      const b = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
      return b
    })
    const index = gl.createBuffer()
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW)
    return (mvp: Float32Array, model: Float32Array) => {
      buffers.forEach((b, i) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, b)
        gl.vertexAttribPointer(attrs[i], i === 2 ? 2 : 3, gl.FLOAT, false, 0, 0)
      })
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index)
      gl.uniformMatrix4fv(uMVP, false, mvp)
      gl.uniformMatrix4fv(uModel, false, model)
      gl.drawElements(gl.TRIANGLES, mesh.idx.length, gl.UNSIGNED_SHORT, 0)
    }
  }
  const uMVP = gl.getUniformLocation(prog, 'uMVP')
  const uModel = gl.getUniformLocation(prog, 'uModel')
  const uCam = gl.getUniformLocation(prog, 'uCam')
  const meshes = buildBolide()
  const drawBody = upload(meshes.body)
  const drawWheel = upload(meshes.wheel)

  gl.useProgram(prog)
  gl.enable(gl.DEPTH_TEST)

  return {
    canvas,
    draw(pose, back = [], front = []) {
      const { spin } = pose
      const w = canvas.clientWidth || 1
      const h = canvas.clientHeight || 1
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr)
        canvas.height = Math.floor(h * dpr)
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)

      const camera = cameraFor(pose, w, h)
      const car = carMatrix(pose)
      puffs(back, w, h)
      gl.uniform3f(uCam, 0, 0, ZOOM)
      drawBody(mul(camera, car), car)
      for (const wheel of WHEELS) {
        const side = wheel.z > 0 ? 0 : Math.PI
        const model = mul(car, mul(trans(wheel.x, WHEEL_Y, wheel.z), mul(rotY(side), rotZ(wheel.z > 0 ? -spin : spin))))
        drawWheel(mul(camera, model), model)
      }
      puffs(front, w, h)
    },
  }
}
