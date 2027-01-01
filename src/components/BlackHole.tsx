// Hố đen ở đầu trang Giáo trình. Đĩa khí nóng quay quanh vùng tối, ánh sáng bị bẻ cong nên thấy cả
// phần đĩa nằm sau lưng; các hạt sáng trong khung, kể cả từ con trỏ, xoáy dần rồi rơi vào trong.
import React, { useLayoutEffect, useRef } from 'react'
import { PlanetName } from '@/components/Planet'
import { PLANETS } from '@/components/planets'
import { holdable, release, snap, stage } from '@/components/planetStage'
import { openScreen, runScreen, type Screen } from '@/services/gl'
import { canSpeak, speak } from '@/services/speech'

// Đơn vị độ dài là khối lượng hố đen M: vùng tối nhìn từ xa có bán kính 3√3 M
const SHADOW = 5.196
const FRAGMENT = `
uniform vec2 uSize;
uniform float uSpan; // nửa khung rộng bao nhiêu M
uniform vec3 uTurn;  // nghiêng khung, góc nhìn so với trục đĩa, quay thêm
uniform float uTime;
uniform float uShow;

const float INNER = 5.3;
const float OUTER = 13.5;

// Đi dọc đường cong của tia sáng quanh hố đen: u = 1/r, u'' = 3u² - u
void walk(inout vec2 s, float span) {
  float h = span / 14.0;
  for (int i = 0; i < 14; i++) {
    if (s.x < 0.0 || s.x > 0.5) break;
    s.y += h * 0.5 * (3.0 * s.x * s.x - s.x);
    s.x += h * s.y;
    s.y += h * 0.5 * (3.0 * s.x * s.x - s.x);
  }
}

// Khí trong đĩa: càng gần tâm quay càng nhanh và trôi dần vào trong. Hai lớp nối nhau nên không bao giờ xoắn rối
float gas(vec2 q, float r, float fine) {
  float v = 0.0;
  for (int k = 0; k < 2; k++) {
    float f = fract(uTime / 7.0 + float(k) * 0.5);
    float age = (f - 0.5) * 7.0;
    float a = uTurn.z + 13.0 * (age + 40.0 * float(k)) / pow(r, 1.5);
    vec2 dir = mat2(cos(a), -sin(a), sin(a), cos(a)) * q / r;
    float rr = r + age * 0.16;
    float n = noise(dir * 2.4 + rr * vec2(1.3, 1.1)) * 0.56 + noise(dir * 5.5 + rr * vec2(3.1, -2.6) + 9.0) * 0.3 * fine + noise(vec2(rr * 7.0, 4.0)) * 0.2 * fine + 0.22 * (1.0 - fine);
    v += n * (1.0 - abs(f * 2.0 - 1.0));
  }
  return v;
}

vec3 heat(float t) {
  vec3 c = mix(vec3(0.32, 0.035, 0.01), vec3(1.0, 0.36, 0.07), smoothstep(0.15, 0.6, t));
  c = mix(c, vec3(1.0, 0.77, 0.4), smoothstep(0.5, 0.95, t));
  return mix(c, vec3(0.94, 0.96, 1.0), smoothstep(0.95, 1.6, t));
}

void main() {
  vec2 p = (gl_FragCoord.xy / uSize * 2.0 - 1.0) * uSpan;
  float px = 2.0 * uSpan / uSize.x;
  float fine = smoothstep(0.34, 0.12, px);
  float c = cos(uTurn.x), s = sin(uTurn.x);
  p = vec2(c * p.x + s * p.y, c * p.y - s * p.x);
  float b = max(length(p), 0.05);
  vec2 e = p / b;
  float ci = cos(uTurn.y), si = sin(uTurn.y);

  vec3 col = vec3(0.0);
  float through = 1.0;
  float phi = atan(ci, -e.y * si);
  vec2 ray = vec2(0.0, 1.0 / b);
  // Tia sáng có thể cắt mặt đĩa nhiều lần: mặt trước, phần sau lưng bị bẻ cong lên trên, rồi vòng sáng sát vùng tối
  for (int k = 0; k < 3; k++) {
    walk(ray, k == 0 ? phi : 3.14159);
    if (ray.x <= 0.0 || ray.x > 0.5) break;
    float r = 1.0 / ray.x;
    if (r > INNER && r < OUTER) {
      vec2 q = r * vec2(sin(phi) * e.x, sin(phi) * e.y * ci - cos(phi) * si);
      // Bên khí lao về phía mình thì sáng và trắng hơn, bên kia tối và đỏ hơn
      float g = sqrt(1.0 - 3.0 / r) / (1.0 + p.x * si / pow(r, 1.5));
      float n = gas(q, r, fine);
      float body = smoothstep(INNER, INNER + 0.7, r) * smoothstep(OUTER, OUTER - 6.0, r);
      float power = body * pow(INNER / r, 1.5) * (0.25 + 1.9 * n * n) * pow(g, 2.4) * 3.2;
      col += through * heat(g * pow(INNER / r, 0.7) * (0.72 + 0.75 * n)) * power;
      through *= 1.0 - body * clamp(0.35 + n, 0.0, 0.93);
    }
    phi += 3.14159;
  }
  float dark = smoothstep(SHADOW + px, SHADOW - px, b);
  float alpha = 1.0 - through * (1.0 - dark);
  // Quầng sáng mềm quanh vòng photon và dọc theo đĩa
  float off = max(b - SHADOW, 0.0);
  col += through * (1.0 - dark) * (vec3(1.0, 0.7, 0.36) * exp(-off * 1.1) * 0.2 + vec3(0.55, 0.42, 1.0) * exp(-off * 0.32) * 0.05);
  col += vec3(1.0, 0.56, 0.22) * exp(-abs(p.y) * 0.75 - p.x * p.x / 90.0) * 0.07;
  col = pow(col / (1.0 + col * 0.34), vec3(0.5));
  float edge = smoothstep(uSpan, uSpan * 0.72, b);
  gl_FragColor = vec4(col * edge, alpha) * uShow;
}`.replaceAll('SHADOW', String(SHADOW))

let spare: { canvas: HTMLCanvasElement; screen: Screen } | null = null
const take = () => {
  const kept = spare
  spare = null
  if (kept && !kept.screen.gl.isContextLost()) return kept
  const canvas = document.createElement('canvas')
  const screen = openScreen(canvas, FRAGMENT, true)
  return screen && { canvas, screen }
}

interface Photon { r: number; a: number; trail: number[]; gold: boolean; wide: number }

/** Các hạt sáng rơi xoáy vào tâm, vẽ phủ cả đầu trang. Trả về hàm vẽ một khung và hàm thả thêm hạt */
const makeFall = (sky: HTMLElement, disc: HTMLElement) => {
  const canvas = document.createElement('canvas')
  canvas.className = 'fall'
  const pen = canvas.getContext('2d')
  const sharp = Math.min(window.devicePixelRatio || 1, 1.5)
  let all: Photon[] = []
  const at = { x: 0, y: 0, hole: 1, w: 0, h: 0 }
  const measure = () => {
    const a = sky.getBoundingClientRect()
    const b = disc.getBoundingClientRect()
    Object.assign(at, { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, hole: (b.width / 2) * PLANETS.hole.body, w: a.width, h: a.height })
  }
  const drop = (x: number, y: number, gold: boolean) => {
    if (all.length < 130) all.push({ r: Math.hypot(x - at.x, y - at.y) / at.hole, a: Math.atan2(y - at.y, x - at.x), trail: [], gold, wide: 0.7 + Math.random() * 1.1 })
  }
  // Rải đều trong khung để vừa mở trang đã thấy ánh sáng đang rơi
  const scatter = () => drop(Math.random() * at.w * 1.1 - at.w * 0.05, Math.random() * at.h, Math.random() < 0.5)
  return {
    canvas,
    measure,
    drop: (clientX: number, clientY: number) => {
      const a = sky.getBoundingClientRect()
      drop(clientX - a.left, clientY - a.top, true)
    },
    /** Bấm vào hố đen: cả một vòng ánh sáng ập vào */
    gulp: () => { for (let i = 0; i < 44; i++) drop(at.x + Math.cos(i) * at.hole * (3 + (i % 7) * 0.55), at.y + Math.sin(i) * at.hole * (3 + (i % 7) * 0.55), true) },
    draw: (dt: number) => {
      if (!pen) return
      measure()
      const w = Math.round(at.w * sharp)
      const h = Math.round(at.h * sharp)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      for (let want = Math.min(4, Math.round(at.w / 17) - all.length); want > 0; want--) scatter()
      pen.setTransform(sharp, 0, 0, sharp, 0, 0)
      pen.clearRect(0, 0, at.w, at.h)
      pen.globalCompositeOperation = 'lighter'
      pen.lineCap = 'round'
      all = all.filter((f) => {
        // Chia nhỏ bước để khi sát tâm, quay rất nhanh, vệt vẫn cong mượt
        for (let i = 0; i < 3; i++) {
          f.r -= (dt / 3) * (0.34 + 2.3 / f.r)
          f.a -= (dt / 3) * (6.4 / (f.r + 0.25) ** 1.5)
          f.trail.push(at.x + Math.cos(f.a) * f.r * at.hole, at.y + Math.sin(f.a) * f.r * at.hole * (0.72 + 0.28 * Math.min(1, f.r / 5)))
        }
        if (f.trail.length > 54) f.trail.splice(0, f.trail.length - 54)
        const near = Math.max(0, Math.min(1, 1.5 - f.r / 6))
        const n = f.trail.length / 2
        pen.strokeStyle = f.gold ? `rgb(255 ${196 + 40 * near} ${120 + 90 * near})` : `rgb(${196 + 50 * near} ${188 + 50 * near} ${192 + 44 * near})`
        for (let i = 3; i < n; i += 3) {
          pen.globalAlpha = (i / n) ** 2 * (0.3 + 0.65 * near)
          pen.lineWidth = f.wide * (0.5 + 0.9 * (i / n)) * (0.8 + 0.7 * near)
          pen.beginPath()
          pen.moveTo(f.trail[2 * i - 6], f.trail[2 * i - 5])
          for (let j = i - 2; j <= i; j++) pen.lineTo(f.trail[2 * j], f.trail[2 * j + 1])
          pen.stroke()
        }
        return f.r > 0.9
      })
      pen.globalAlpha = 1
    },
  }
}

export const BlackHole: React.FC = () => {
  const look = PLANETS.hole
  const ref = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    const button = ref.current!
    const frame = button.querySelector<HTMLElement>('.planet-view')!
    const sky = button.closest<HTMLElement>('.sky')!
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scene = take()
    if (!scene) return
    const { canvas, screen } = scene
    const { gone } = stage
    const fresh = gone?.id !== 'hole' && !calm
    canvas.className = fresh ? 'open' : ''
    frame.append(canvas)
    // Hành tinh của trang trước bị hút vào trong
    if (fresh && gone?.ghost) release(frame, gone.ghost, 'eaten')

    const fall = calm ? null : makeFall(sky, button)
    if (fall) {
      sky.querySelector('.night')?.append(fall.canvas)
      fall.measure()
    }
    const hand = holdable(button, () => {
      fall?.gulp()
      if (canSpeak) speak(look.en, 0.8)
    })
    const rad = Math.PI / 180
    let drawn = ''
    let was = performance.now()
    const stop = runScreen(canvas, screen, Math.max(1.5, Math.min(window.devicePixelRatio || 1, 2)), (now, w) => {
      const dt = Math.min(0.1, (now - was) / 1000)
      was = now
      hand.step(dt)
      const { spin, nod } = hand.turn
      const key = `${w} ${spin} ${nod}`
      if (calm && key === drawn) return
      drawn = key
      screen.set('uSpan', (SHADOW / look.body) * look.box)
      screen.set('uTurn', look.roll * rad, Math.min(1.53, Math.PI / 2 - (look.nod * rad + nod * 0.9)), spin * 6.28)
      screen.set('uTime', calm ? 20 : 20 + now / 1000)
      screen.set('uShow', 1)
      screen.draw()
      fall?.draw(dt)
    })
    // Rê chuột trong đầu trang thì con trỏ toả ra các đốm sáng, chúng cũng bị hút đi
    let last = 0
    const move = (e: PointerEvent) => {
      if (e.timeStamp - last < 45) return
      last = e.timeStamp
      fall?.drop(e.clientX, e.clientY)
    }
    sky.addEventListener('pointermove', move)
    return () => {
      let ghost: HTMLCanvasElement | null = null
      if (!calm && canvas.width) {
        screen.draw()
        ghost = snap(canvas)
      }
      stage.gone = { id: 'hole', ghost }
      stop()
      canvas.remove()
      fall?.canvas.remove()
      spare = scene
      hand.stop()
      sky.removeEventListener('pointermove', move)
    }
  }, [look])

  return (
    <button ref={ref} type="button" className="planet hole" aria-label={`${look.en}, ${look.vi}. Bấm để nghe đọc`}>
      <span className="planet-view" style={{ '--box': look.box } as React.CSSProperties} aria-hidden="true" />
      <PlanetName id="hole" />
    </button>
  )
}
