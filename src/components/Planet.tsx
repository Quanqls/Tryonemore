// Hành tinh 3D lấp vào đĩa tối ở đầu trang. Đổi trang thì hành tinh cũ lướt ra sau lưng,
// hành tinh mới từ xa bay tới. Kéo để xoay, bấm để nghe tên tiếng Anh.
import React, { useId, useLayoutEffect, useRef } from 'react'
import { PLANETS, type PlanetId } from '@/components/planets'
import { openScreen, runScreen, type Screen } from '@/services/gl'
import { canSpeak, speak } from '@/services/speech'

const FRAGMENT = `
uniform vec2 uSize;
uniform float uBody;   // bán kính hành tinh, tính theo nửa khung
uniform vec3 uTurn;    // nghiêng trục, cúi, tự quay (vòng)
uniform vec3 uAir;
uniform vec3 uLook;    // gồ ghề, độ sáng, hiện dần
uniform vec3 uKind;    // là Mặt Trời, là Sao Thổ, là Trái Đất
uniform vec2 uSide;    // nắng chếch ra trước, là Sao Thiên Vương
uniform float uTime;
uniform sampler2D uMap;

#define LIGHT normalize(vec3(0.62, 0.58, uSide.x))

// Từ hướng nhìn về toạ độ gắn với hành tinh
vec3 local(vec3 n) {
  float c = cos(uTurn.x), s = sin(uTurn.x);
  n.xy = vec2(c * n.x + s * n.y, c * n.y - s * n.x);
  c = cos(uTurn.y); s = sin(uTurn.y);
  n.yz = vec2(c * n.y + s * n.z, c * n.z - s * n.y);
  return n;
}
vec3 axis() {
  vec3 n = vec3(0.0, cos(uTurn.y), sin(uTurn.y));
  float c = cos(uTurn.x), s = sin(uTurn.x);
  return vec3(c * n.x - s * n.y, c * n.y + s * n.x, n.z);
}
vec2 place(vec3 q) { return vec2(atan(q.x, q.z) / 6.28318 + uTurn.z, asin(clamp(q.y, -1.0, 1.0)) / 3.14159 + 0.5); }
vec3 ground(vec2 uv) { vec3 c = texture2D(uMap, vec2(fract(uv.x), uv.y)).rgb; return c * c; }
float high(vec2 uv) { return dot(texture2D(uMap, vec2(fract(uv.x), uv.y)).rgb, vec3(0.34)); }

// Vành Sao Thổ: độ dày theo khoảng cách tới tâm
float band(float a, float b, float x) { return smoothstep(a, a + 0.015, x) * smoothstep(b + 0.015, b, x); }
float ring(float x) {
  float groove = 0.72 + 0.28 * noise(vec2(x * 70.0, 3.0)) - 0.24 * noise(vec2(x * 190.0, 9.0));
  return (band(1.24, 1.52, x) * 0.24 + band(1.53, 1.94, x) * 0.95 + band(2.03, 2.26, x) * 0.66 * (1.0 - 0.8 * band(2.19, 2.205, x))) * groove;
}

void main() {
  vec2 p = (gl_FragCoord.xy / uSize * 2.0 - 1.0) / uBody;
  float px = 2.0 / (uSize.x * uBody);
  float r = length(p);
  float inside = smoothstep(1.0 + px, 1.0 - px, r);
  vec3 n = vec3(p, sqrt(max(1.0 - r * r, 0.0)));
  vec3 col = vec3(0.0);
  float alpha = inside;
  float sunny = smoothstep(-0.55, 0.9, dot(p / max(r, 0.001), normalize(LIGHT.xy)));

  if (uKind.x > 0.5) {
    // Mặt Trời: mặt lửa cuộn chậm, quầng sáng thở quanh rìa
    vec3 q = local(n);
    vec2 uv = place(q);
    vec2 flow = vec2(noise(q.xy * 5.0 + uTime * 0.16), noise(q.yz * 5.0 - uTime * 0.13)) - 0.5;
    float heat = high(uv + flow * 0.022) * 0.75 + 0.35 * fbm(q.xy * 6.0 + flow * 1.6 + uTime * 0.05);
    heat *= 0.62 + 0.55 * pow(1.0 - n.z, 1.4);
    col = mix(vec3(0.16, 0.012, 0.0), vec3(0.95, 0.24, 0.02), smoothstep(0.12, 0.62, heat));
    col = mix(col, vec3(1.0, 0.74, 0.3), smoothstep(0.55, 1.05, heat)) * inside;
    col += vec3(1.0, 0.56, 0.2) * pow(1.0 - n.z, 3.0) * inside * 0.9;
    vec2 dir = p / max(r, 0.001);
    float tongue = fbm(dir * 3.2 + vec2(uTime * 0.05, -uTime * 0.04) + r * 0.6);
    float glow = exp(-max(r - 1.0, 0.0) * mix(17.0, 6.0, tongue)) * (1.0 - inside) * smoothstep(1.58, 1.2, r);
    col += vec3(0.95, 0.3, 0.05) * glow * (0.1 + tongue * 0.8);
  } else {
    if (r < 1.0 + px) {
      vec3 q = local(n);
      vec2 uv = place(q);
      vec3 up = axis();
      vec3 bump = n;
      if (uLook.x > 0.0) {
        vec3 east = normalize(cross(up, n) + vec3(0.0001));
        vec2 e = vec2(0.0013, 0.0026);
        vec2 slope = vec2(high(uv + vec2(e.x, 0.0)) - high(uv - vec2(e.x, 0.0)), high(uv + vec2(0.0, e.y)) - high(uv - vec2(0.0, e.y)));
        bump = normalize(n - uLook.x * (slope.x * east + slope.y * cross(n, east)));
      }
      float face = dot(bump, LIGHT);
      float day = smoothstep(-0.1, 0.22, dot(n, LIGHT)) * max(face, 0.0);
      vec3 skin = ground(uv);
      // Ảnh Sao Thiên Vương gần như trơn: thêm dải mây mảnh và chỏm cực sáng
      if (uSide.y > 0.5) skin *= 0.7 + 0.42 * fbm(vec2(q.y * 9.0, uv.x * 1.6)) + 0.5 * smoothstep(0.35, 1.0, q.y);
      // Vành hắt bóng lên thân Sao Thổ
      if (uKind.y > 0.5) {
        float t = -dot(n, up) / dot(LIGHT, up);
        if (t > 0.0) day *= 1.0 - 0.78 * ring(length(n + LIGHT * t));
      }
      col = skin * (day * 2.1 * uLook.y * vec3(1.0, 0.95, 0.87) + vec3(0.018, 0.024, 0.05));
      // Nắng loé trên mặt biển
      if (uKind.z > 0.5) {
        float sea = smoothstep(0.02, 0.1, skin.b - skin.r) * smoothstep(0.35, 0.1, skin.r);
        col += sea * day * pow(max(dot(reflect(-LIGHT, n), vec3(0.0, 0.0, 1.0)), 0.0), 26.0) * vec3(1.0, 0.86, 0.62) * 0.7;
      }
      float edge = 1.0 - n.z;
      col += uAir * (pow(edge, 2.6) * 0.62 + pow(edge, 9.0) * 0.6) * sunny;
      col *= inside;
    }
    // Khí quyển toả ra ngoài rìa
    col += uAir * exp(-max(r - 1.0, 0.0) * 17.0) * (1.0 - inside) * sunny * 0.55 * smoothstep(1.34, 1.15, r);

    if (uKind.y > 0.5) {
      vec3 up = axis();
      vec3 at = vec3(p, -dot(p, up.xy) / up.z);
      float d = length(at);
      float thick = ring(d);
      if (thick > 0.001 && (at.z > 0.0 || r > 1.0)) {
        float along = dot(at, LIGHT);
        float dark = along < 0.0 ? smoothstep(1.03, 0.96, length(at - along * LIGHT)) : 0.0;
        vec3 ice = mix(vec3(0.5, 0.38, 0.25), vec3(0.95, 0.84, 0.66), noise(vec2(d * 34.0, 1.0)));
        ice *= ice * (1.0 - dark * 0.93) * 1.1;
        col = mix(col, ice, thick);
        alpha = max(alpha, thick);
      }
    }
  }
  col = pow(col / (1.0 + col * 0.28), vec3(0.5));
  // Ngoài rìa không có gì che, nên ánh sáng cộng thẳng vào nền trời
  float shine = alpha > 0.0 ? alpha : 0.0;
  gl_FragColor = vec4(col, shine) * uLook.z;
}`

/** Canvas và chương trình dùng lại giữa các trang, mỗi bề mặt chỉ tải một lần */
let spare: { canvas: HTMLCanvasElement; screen: Screen } | null = null
const maps = new Map<string, { gl: WebGLRenderingContext; tex: Promise<WebGLTexture | null> }>()
/** Hành tinh vừa rời đi, giữ lại một tấm hình để bay tiếp ra ngoài khung */
let gone: { id: PlanetId; ghost: HTMLCanvasElement | null } | null = null

const take = () => {
  const kept = spare
  spare = null
  if (kept && !kept.screen.gl.isContextLost()) return kept
  const canvas = document.createElement('canvas')
  const screen = openScreen(canvas, FRAGMENT, true)
  return screen && { canvas, screen }
}

/** `need`: số điểm ảnh một vòng xích đạo cần có. Đĩa nhỏ thì thu ảnh lại trước cho khỏi lấm tấm. */
const mapOf = (gl: WebGLRenderingContext, id: PlanetId, need: number) => {
  const img = new Image()
  const half = need < 384 ? 4 : need < 768 ? 2 : 1
  const key = `${id} ${half}`
  const kept = maps.get(key)
  if (kept?.gl === gl) return kept.tex
  img.src = PLANETS[id].map
  const tex = img.decode().then(() => {
    const small = document.createElement('canvas')
    small.width = img.width / half
    small.height = img.height / half
    const pen = small.getContext('2d')!
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(img, 0, 0, small.width, small.height)
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, small)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }).catch(() => {
    maps.delete(key)
    return null
  })
  maps.set(key, { gl, tex })
  return tex
}

export const Planet: React.FC<{ id: PlanetId }> = ({ id }) => {
  const look = PLANETS[id]
  const ref = useRef<HTMLButtonElement>(null)
  const arc = useId()

  useLayoutEffect(() => {
    const button = ref.current!
    const frame = button.querySelector<HTMLElement>('.planet-view')!
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scene = take()
    if (!scene) {
      // Không có WebGL thì dùng ảnh phẳng, CSS đánh khối cho tròn
      frame.style.backgroundImage = `url(${look.map})`
      return
    }
    const { canvas, screen } = scene
    const { gl } = screen
    const fresh = gone?.id !== id
    const way = gone && PLANETS[gone.id].order > look.order ? -1 : 1
    const fly = fresh && !calm
    frame.style.setProperty('--way', String(way))
    canvas.className = ''
    frame.append(canvas)
    if (fly && gone?.ghost) {
      const { ghost } = gone
      ghost.className = 'ghost'
      ghost.addEventListener('animationend', () => ghost.remove())
      frame.append(ghost)
    }

    let tex: WebGLTexture | null = null
    let born = 0
    let alive = true
    const sharp = Math.min(window.devicePixelRatio || 1, 2)
    void mapOf(gl, id, button.clientWidth * sharp * look.body * Math.PI).then((t) => {
      if (!alive) return
      tex = t
      born = performance.now()
      if (fly) canvas.className = 'come'
    })

    // Kéo ngang để xoay, kéo dọc để cúi; thả tay thì còn trôi một đoạn
    const held = { x: 0, y: 0, far: 0, on: false }
    const turn = { spin: 0, nod: 0, speed: 0 }
    let drawn = ''
    let was = performance.now()
    const rad = Math.PI / 180
    const stop = runScreen(canvas, screen, sharp, (now, w) => {
      const dt = Math.min(0.1, (now - was) / 1000)
      was = now
      if (!held.on) {
        turn.spin += turn.speed * dt
        turn.speed *= Math.exp(-dt * 2.2)
        turn.nod *= Math.exp(-dt * 1.6)
      }
      const key = `${w} ${tex ? 1 : 0} ${turn.spin} ${turn.nod}`
      if (calm && key === drawn) return
      drawn = key
      const age = (now - born) / 1000
      // Lúc bay tới thì quay nhanh rồi chậm dần
      const rush = fly ? 0.34 * way * Math.exp(-age * 2.6) : 0
      gl.bindTexture(gl.TEXTURE_2D, tex)
      screen.set('uBody', look.body / look.box)
      screen.set('uTurn', look.roll * rad, look.nod * rad + turn.nod, 0.1 * look.order - (calm ? 0 : (now / 1000) * look.spin) + rush + turn.spin)
      screen.set('uAir', ...look.air)
      screen.set('uLook', look.relief, look.light, tex ? (calm || !fresh ? 1 : Math.min(1, age * 5)) : 0)
      screen.set('uKind', +(id === 'sun'), +(id === 'saturn'), +(id === 'earth'))
      screen.set('uSide', look.front, +(id === 'uranus'))
      screen.set('uTime', calm ? 20 : now / 1000)
      screen.draw()
    })

    const down = (e: PointerEvent) => {
      held.on = true
      held.x = e.clientX
      held.y = e.clientY
      held.far = 0
      turn.speed = 0
      button.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!held.on) return
      const dx = e.clientX - held.x
      const dy = e.clientY - held.y
      held.x = e.clientX
      held.y = e.clientY
      held.far += Math.abs(dx) + Math.abs(dy)
      const size = button.clientWidth
      turn.spin -= (dx / size) * 0.36
      turn.speed = (-dx / size) * 0.36 * 22
      turn.nod = Math.max(-0.6, Math.min(0.6, turn.nod + (dy / size) * 1.6))
    }
    const up = () => { held.on = false }
    // detail = 0 là bấm bằng bàn phím
    const click = (e: MouseEvent) => { if ((held.far < 8 || !e.detail) && canSpeak) speak(look.en, 0.8) }
    button.addEventListener('pointerdown', down)
    button.addEventListener('pointermove', move)
    button.addEventListener('pointerup', up)
    button.addEventListener('pointercancel', up)
    button.addEventListener('click', click)
    return () => {
      alive = false
      let ghost: HTMLCanvasElement | null = null
      if (tex && !calm && canvas.width) {
        screen.draw()
        ghost = document.createElement('canvas')
        ghost.width = canvas.width
        ghost.height = canvas.height
        ghost.getContext('2d')?.drawImage(canvas, 0, 0)
      }
      gone = { id, ghost }
      stop()
      canvas.remove()
      spare = scene
      button.removeEventListener('pointerdown', down)
      button.removeEventListener('pointermove', move)
      button.removeEventListener('pointerup', up)
      button.removeEventListener('pointercancel', up)
      button.removeEventListener('click', click)
    }
  }, [id, look])

  return (
    <button ref={ref} type="button" className="planet" aria-label={`${look.en}, ${look.vi}. Bấm để nghe đọc`}>
      <span className="planet-view" style={{ '--box': look.box } as React.CSSProperties} aria-hidden="true" />
      {/* Tên chạy cong dưới đĩa như chữ khắc trên vành đồng hồ */}
      <svg className="planet-name" viewBox="-110 -110 220 220" aria-hidden="true">
        <path id={arc} d="M-129 0A129 129 0 0 0 129 0" />
        <text textAnchor="middle"><textPath href={`#${arc}`} startOffset="50%"><tspan lang="en">{look.en}</tspan> <tspan className="vi" dx="0.35em">{look.vi}</tspan></textPath></text>
      </svg>
    </button>
  )
}
