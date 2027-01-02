// Lịch ôn là một chuỗi ngọc: từ mới là viên đá thô, mỗi lần nhớ đúng thì được mài thêm,
// tới nấc 60 ngày thành kim cương. Sáu viên vẽ bằng một shader dò tia khúc xạ qua từng mặt mài.
import React, { useLayoutEffect, useRef, useState } from 'react'
import { Volume2 } from 'lucide-react'
import { GEMS } from '@/components/gemCuts'
import { openScreenLater, runScreen, type Screen } from '@/services/gl'
import { canSpeak, speak } from '@/services/speech'
import { SRS_INTERVALS } from '@/services/srs'
import type { Word } from '@/types'

const FRAGMENT = `
uniform vec2 uSize;
uniform vec3 uAt;     // góc dưới trái và cạnh của ô vẽ, tính bằng px
uniform vec4 uFace[57];
uniform float uCount;
uniform vec3 uTint;
uniform vec3 uOptics; // chiết suất, tách màu, nhám
uniform vec3 uPose;   // cúi, nghiêng, tự quay
uniform vec3 uGlow;   // hiện dần, loé khi bấm, còn mờ khi chưa có từ
uniform vec2 uEye;
uniform float uFit;
uniform float uTime;

mat3 turn() {
  float a = cos(uPose.z), b = sin(uPose.z), c = cos(uPose.x), d = sin(uPose.x), e = cos(uPose.y), f = sin(uPose.y);
  return mat3(a, 0.0, -b, 0.0, 1.0, 0.0, b, 0.0, a) * mat3(1.0, 0.0, 0.0, 0.0, c, -d, 0.0, d, c) * mat3(e, -f, 0.0, f, e, 0.0, 0.0, 0.0, 1.0);
}

// Phòng chụp trang sức: trần xanh đêm, vài hộp đèn trắng, một đèn vàng phía sau
vec3 studio(vec3 d) {
  d.xy += uEye * 0.5;
  d = normalize(d);
  vec3 c = mix(vec3(0.012, 0.016, 0.06), vec3(0.2, 0.27, 0.62), smoothstep(-0.5, 1.0, d.y));
  c += vec3(1.0, 0.98, 0.95) * 3.4 * smoothstep(0.86, 0.91, dot(d, vec3(0.43, 0.76, 0.49)));
  c += vec3(0.86, 0.92, 1.0) * 2.2 * smoothstep(0.9, 0.94, dot(d, vec3(-0.66, 0.42, 0.62)));
  c += vec3(1.0, 0.74, 0.38) * 2.6 * smoothstep(0.87, 0.93, dot(d, vec3(-0.35, 0.3, -0.89)));
  c += vec3(0.7, 0.8, 1.0) * 1.5 * smoothstep(0.07, 0.03, abs(d.x - 0.62 * d.z + 0.12)) * step(0.0, d.y);
  c += vec3(1.0, 0.95, 0.9) * 2.4 * smoothstep(0.78, 0.9, noise(d.xy * 7.0 + d.z * 5.0));
  return c;
}

float leave(vec3 o, vec3 d, out vec3 n) {
  float far = 1e5;
  n = vec3(0.0, 1.0, 0.0);
  for (int i = 0; i < 57; i++) {
    if (float(i) >= uCount) break;
    float k = dot(uFace[i].xyz, d);
    if (k > 0.0001) {
      float t = (uFace[i].w - dot(uFace[i].xyz, o)) / k;
      if (t < far) { far = t; n = uFace[i].xyz; }
    }
  }
  return max(far, 0.0);
}

void main() {
  vec2 p = ((gl_FragCoord.xy - uAt.xy) / uAt.z * 2.0 - 1.0) * uFit * 1.16 / max(uGlow.x, 0.05);
  mat3 m = turn();
  mat3 back = mat3(m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]);
  vec3 o = m * vec3(p, 4.0), d = m * vec3(0.0, 0.0, -1.0);
  float near = -1e5, far = 1e5;
  vec3 n = vec3(0.0);
  for (int i = 0; i < 57; i++) {
    if (float(i) >= uCount) break;
    float k = dot(uFace[i].xyz, d), t = (uFace[i].w - dot(uFace[i].xyz, o)) / k;
    if (k < 0.0) { if (t > near) { near = t; n = uFace[i].xyz; } } else far = min(far, t);
  }
  float body = smoothstep(0.0, 0.05, far - near);
  vec3 col = vec3(0.0);
  if (body > 0.0) {
    vec3 at = o + d * near;
    // Đá thô: mặt sần, gần như đục
    if (uOptics.z > 0.0) n = normalize(n + uOptics.z * 0.55 * (vec3(noise(at.xy * 5.0), noise(at.yz * 5.0 + 4.0), noise(at.zx * 5.0 + 9.0)) - 0.5));
    float face = max(-dot(n, d), 0.0);
    float shine = 0.06 + 0.94 * pow(1.0 - face, 5.0);
    vec3 gloss = studio(back * reflect(d, n)) * shine * 1.5;
    vec3 in_ = refract(d, n, 1.0 / uOptics.x);
    vec3 left = vec3(1.0 - shine);
    vec3 fire = vec3(0.0);
    vec3 from = at;
    float deep = 0.0;
    for (int b = 0; b < 5; b++) {
      vec3 wall;
      float t = leave(from + in_ * 0.0005, in_, wall);
      from += in_ * t;
      left *= pow(uTint, vec3(t * 0.85));
      vec3 outG = refract(in_, -wall, uOptics.x);
      if (dot(outG, outG) > 0.001) {
        float k = pow(1.0 - clamp(dot(in_, wall), 0.0, 1.0), 4.0);
        // Ba màu lệch nhau một chút khi ra khỏi đá nên kim cương có ánh cầu vồng
        vec3 outR = refract(in_, -wall, uOptics.x * (1.0 - uOptics.y)), outB = refract(in_, -wall, uOptics.x * (1.0 + uOptics.y));
        vec3 seen = vec3(studio(back * (dot(outR, outR) > 0.001 ? outR : outG)).r, studio(back * outG).g, studio(back * (dot(outB, outB) > 0.001 ? outB : outG)).b);
        fire += left * seen * (1.0 - k);
        left *= 0.12 + k;
      }
      in_ = reflect(in_, wall);
    }
    fire += left * studio(back * in_) * 0.6;
    vec3 clear = fire * 1.25 + uTint * uTint * 0.05 + gloss;
    // Đá thô thì nhận sáng như đá thường, chỉ vài chỗ lóng lánh
    vec3 world = back * n;
    float lamp = max(dot(world, vec3(0.43, 0.62, 0.65)), 0.0);
    vec3 dull = uTint * (0.07 + 0.62 * lamp) * (0.7 + 0.6 * fbm(at.xy * 4.0 + at.z * 3.0)) + gloss * 0.35 + vec3(1.0, 0.85, 0.6) * 0.16 * max(dot(world, vec3(-0.8, 0.2, -0.3)), 0.0);
    col = mix(clear, dull, smoothstep(0.5, 1.0, uOptics.z));
    col *= 1.0 + uGlow.y * 1.6;
    col *= mix(0.3, 1.0, uGlow.z);
    col = pow(col / (1.0 + col * 0.42), vec3(0.62));
  }
  // Tia loé bốn cánh, lúc ẩn lúc hiện
  float twinkle = 0.0;
  for (int i = 0; i < 2; i++) {
    float s = float(i);
    vec2 q = p / uFit - vec2(0.34 - s * 0.74, 0.34 - s * 0.16);
    float beat = pow(max(sin(uTime * (0.75 + s * 0.28) + uFit * 31.0 + s * 2.6), 0.0), 14.0) + uGlow.y * 0.7;
    twinkle += beat * (exp(-abs(q.x) * 62.0 - abs(q.y) * 9.0) + exp(-abs(q.y) * 62.0 - abs(q.x) * 9.0) + 0.5 * exp(-dot(q, q) * 420.0));
  }
  twinkle *= (1.0 - 0.8 * uOptics.z) * uGlow.z * smoothstep(1.1, 0.85, max(abs(p.x), abs(p.y)) / (uFit * 1.16));
  gl_FragColor = vec4(col * body + vec3(1.0, 0.95, 0.86) * twinkle, body) * smoothstep(0.0, 0.3, uGlow.x);
}`

const RAD = Math.PI / 180
const easeOut = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3

/** Vẽ sáu viên ngọc vào đúng chỗ của sáu nút */
const useGems = (row: React.RefObject<HTMLDivElement | null>, counts: number[], chosen: React.RefObject<{ at: number; when: number }>) => {
  const full = counts.map((c) => +(c > 0)).join('')
  useLayoutEffect(() => {
    const frame = row.current!.querySelector<HTMLElement>('.gems-view')!
    const spots = [...row.current!.querySelectorAll<HTMLElement>('.gem-spot')]
    const canvas = document.createElement('canvas')
    frame.append(canvas)
    let stop = () => {}
    let alive = true
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const aim = { x: 0, y: 0 }
    const eye = { x: 0, y: 0 }
    const spin = GEMS.map(() => 0)
    const start = (screen: Screen) => {
      const { gl } = screen
      const faces = gl.getUniformLocation(gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram, 'uFace')
      const born = performance.now()
      let drawn = ''
      let was = born
      stop = runScreen(canvas, screen, Math.min(window.devicePixelRatio || 1, 2), (now, w) => {
        const box = canvas.getBoundingClientRect()
        const key = `${w} ${box.height} ${chosen.current.at}`
        if (calm && key === drawn) return
        drawn = key
        const dt = Math.min(0.1, (now - was) / 1000)
        was = now
        eye.x += (aim.x - eye.x) * 0.08
        eye.y += (aim.y - eye.y) * 0.08
        const scale = canvas.width / w
        screen.set('uEye', eye.x, eye.y)
        screen.set('uTime', calm ? 1.4 : now / 1000)
        spots.forEach((spot, i) => {
          const gem = GEMS[i]
          const r = spot.getBoundingClientRect()
          const size = r.width * scale
          const x = (r.left - box.left) * scale
          const y = (box.bottom - r.bottom) * scale
          // Viên vừa chọn quay nhanh rồi chậm dần và loé lên một lần
          const since = chosen.current.at === i && chosen.current.when ? (now - chosen.current.when) / 1000 : 9
          if (!calm) spin[i] += dt * (0.32 + 7 * Math.exp(-since * 2.4))
          gl.viewport(x, y, size, size)
          gl.uniform4fv(faces, gem.faces)
          screen.set('uAt', x, y, size)
          screen.set('uCount', gem.count)
          screen.set('uTint', ...gem.tint)
          screen.set('uOptics', ...gem.optics)
          screen.set('uPose', gem.pose[0] * RAD, gem.pose[1] * RAD, 0.35 + i + spin[i])
          screen.set('uGlow', calm ? 1 : easeOut((now - born) / 620 - 0.5 - i * 0.16), calm ? 0 : Math.exp(-since * 4), +full[i])
          screen.set('uFit', gem.fit)
          screen.draw()
        })
      })
    }
    void openScreenLater(canvas, FRAGMENT, true).then((screen) => {
      if (!alive) return
      if (screen) start(screen)
      else host.dataset.flat = ''
    })
    const host = row.current!
    const move = (e: PointerEvent) => {
      if (calm) return
      const r = host.getBoundingClientRect()
      aim.x = (e.clientX - r.left) / r.width - 0.5
      aim.y = 0.5 - (e.clientY - r.top) / r.height
    }
    const out = () => { aim.x = aim.y = 0 }
    host.addEventListener('pointermove', move)
    host.addEventListener('pointerleave', out)
    return () => {
      alive = false
      stop()
      canvas.remove()
      canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext()
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', out)
    }
  }, [row, full, chosen])
}

/** stages[i] là các từ đang ở nấc thứ i, từ sắp đến hạn đứng trước */
export const MemoryGems: React.FC<{ stages: Word[][] }> = ({ stages }) => {
  const row = useRef<HTMLDivElement>(null)
  const counts = stages.map((s) => s.length)
  const [at, setAt] = useState(() => Math.max(0, counts.findLastIndex((c) => c > 0)))
  const chosen = useRef({ at, when: 0 })
  useGems(row, counts, chosen)
  const days = SRS_INTERVALS.slice(1)
  const gem = GEMS[at]
  const next = GEMS[at + 1]
  const pick = (i: number) => {
    chosen.current = { at: i, when: performance.now() }
    setAt(i)
  }
  return (
    <section className="gems" aria-label="Chuỗi ngọc trí nhớ">
      <div className="gems-row" ref={row}>
        <div className="gems-chain" aria-hidden="true">{[...days, 0].map((d, i) => <i key={d} style={{ '--i': i } as React.CSSProperties} />)}</div>
        <div className="gems-view" aria-hidden="true" />
        {days.map((d, i) => (
          <button key={d} type="button" aria-pressed={i === at} onClick={() => pick(i)} style={{ '--i': i } as React.CSSProperties}>
            <span className="gem-spot" style={{ '--tint': `rgb(${GEMS[i].tint.map((t) => Math.round(t * 255)).join(' ')})` } as React.CSSProperties} />
            <b>{counts[i].toLocaleString('vi-VN')} từ</b>
            <span>{d} ngày</span>
          </button>
        ))}
      </div>
      <div className="gems-say">
        <p aria-live="polite">
          <b>{gem.vi[0].toUpperCase() + gem.vi.slice(1)}</b> <button type="button" lang="en" className="gem-en" disabled={!canSpeak} onClick={() => speak(gem.en, 0.85)}><Volume2 size={15} aria-hidden /> {gem.en}</button>{' '}
          {counts[at] ? (at ? `Nhớ đúng ${at + 1} lần liền, ${days[at]} ngày sau mới hỏi lại. ` : 'Vừa nhớ đúng lần đầu, ngày mai hỏi lại. ') : `Nhớ đúng ${at ? `${at + 1} lần liền` : 'lần đầu'} là từ lên tới nấc này. `}
          {next ? `Đúng thêm một lần thì mài thành ${next.vi}.` : 'Đây là nấc cao nhất.'}
        </p>
        {counts[at] > 0 && (
          <ul aria-label={`Từ ở nấc ${days[at]} ngày`}>
            {stages[at].slice(0, 4).map((w) => <li key={w.id}><button type="button" className="chip" lang="en" data-hint={w.vi} disabled={!canSpeak} onClick={() => speak(w.en)}>{w.en}</button></li>)}
          </ul>
        )}
      </div>
    </section>
  )
}
