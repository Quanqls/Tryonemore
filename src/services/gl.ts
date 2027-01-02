// Khung chạy shader phủ kín một canvas, dùng cho cảnh nhật thực và vụ nổ
const VERTEX = 'attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }'

/** Nhiễu dùng chung cho mọi shader nền */
export const NOISE = `
precision highp float;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; }
  return v;
}`

export interface Screen {
  gl: WebGLRenderingContext
  /** Đặt giá trị cho một uniform: 1 đến 3 số */
  set: (name: string, ...v: number[]) => void
  draw: () => void
}

const build = (canvas: HTMLCanvasElement, fragment: string, alpha: boolean) => {
  const gl = canvas.getContext('webgl', { antialias: false, alpha, powerPreference: 'low-power' })
  const prog = gl?.createProgram()
  if (!gl || !prog) return null
  for (const [type, src] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, NOISE + fragment]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    gl.attachShader(prog, shader)
  }
  gl.linkProgram(prog)
  return { gl, prog }
}

/** Trả về null khi máy không có WebGL, lúc đó nền chuyển sắc trong CSS lo phần còn lại */
export const openScreen = (canvas: HTMLCanvasElement, fragment: string, alpha: boolean): Screen | null => {
  const made = build(canvas, fragment, alpha)
  return made && ready(made.gl, made.prog)
}

/** Như trên, cho shader nặng: để máy biên dịch ngầm, trang không khựng lại chờ */
export const openScreenLater = async (canvas: HTMLCanvasElement, fragment: string, alpha: boolean): Promise<Screen | null> => {
  const made = build(canvas, fragment, alpha)
  if (!made) return null
  const { gl, prog } = made
  const ext = gl.getExtension('KHR_parallel_shader_compile')
  for (let i = 0; ext && i < 200 && !gl.isContextLost() && !gl.getProgramParameter(prog, ext.COMPLETION_STATUS_KHR); i++) await new Promise((r) => setTimeout(r, 25))
  return ready(gl, prog)
}

const ready = (gl: WebGLRenderingContext, prog: WebGLProgram): Screen | null => {
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(prog, 'aPos')
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  const spots = new Map<string, WebGLUniformLocation | null>()
  return {
    gl,
    set(name, ...v) {
      if (!spots.has(name)) spots.set(name, gl.getUniformLocation(prog, name))
      const to = spots.get(name)!
      if (v.length === 1) gl.uniform1f(to, v[0])
      else if (v.length === 2) gl.uniform2f(to, v[0], v[1])
      else gl.uniform3f(to, v[0], v[1], v[2])
    },
    draw: () => gl.drawArrays(gl.TRIANGLES, 0, 3),
  }
}

/**
 * Chạy `draw` chừng 30 khung mỗi giây khi canvas còn trên màn hình.
 * Máy yếu thì `detail` tự giảm để nền mờ bớt chứ không giật.
 */
export const runScreen = (canvas: HTMLCanvasElement, screen: Screen, sharp: number, draw: (now: number, w: number, h: number) => void) => {
  let frame = 0
  let last = 0
  let slow = 0
  let detail = sharp
  let visible = true
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    if (!visible || now - last < 30) return
    slow = now - last > 55 && now - last < 400 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 20 && detail > 0.35) {
      detail *= 0.7
      slow = 0
    }
    last = now
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    const width = Math.floor(w * detail)
    const height = Math.floor(h * detail)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      screen.gl.viewport(0, 0, width, height)
    }
    screen.set('uSize', width, height)
    draw(now, w, h)
  }
  const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
  seen.observe(canvas)
  // Vẽ ngay khung đầu để lúc chuyển trang không bị chớp đen
  tick(performance.now())
  return () => {
    cancelAnimationFrame(frame)
    seen.disconnect()
  }
}
