// Nền sau khẩu AK-47: nhật thực trên mặt hồ trong sương đêm, vẽ bằng một shader phủ kín khung.
// Ở trang giới thiệu, vành sáng nằm sau khẩu súng và đi theo khi súng ra giữa khung.
// Nơi khác thì truyền `around`: đĩa tối nằm đúng vào phần tử đó, CSS lo chỗ đứng.
import React, { useLayoutEffect, useRef } from 'react'
import { WIDE, placeFor } from '@/components/ak47/place'
import { openScreen, runScreen, type Screen } from '@/services/gl'

// Toạ độ tính theo chiều cao khung: y từ 0 (đáy) đến 1 (đỉnh), x từ 0 đến tỉ lệ ngang/dọc
const FRAGMENT = `
uniform vec2 uSize;
uniform float uTall; // chiều cao của cảnh, khung thấp thì chỉ thấy phần dưới của cảnh
uniform vec3 uSun;   // tâm x, y và bán kính của đĩa tối
uniform vec2 uEye;   // con trỏ lệch khỏi giữa khung
uniform float uTime;
uniform float uLake; // đường chân trời
uniform float uPull; // 1: đĩa tối là hố đen, hút và bẻ cong ánh sáng quanh nó
uniform float uNoir; // 1: trời khói đen của các trang trong app, chỉ quầng sáng giữ màu vàng

float ridge(float x, float seed) {
  float v = 0.0, a = 0.5, s = 1.0;
  for (int i = 0; i < 5; i++) { v += a * (1.0 - abs(noise(vec2(x * s, seed)) * 2.0 - 1.0)); s *= 2.1; a *= 0.48; }
  return v;
}

const vec3 GOLD = vec3(1.0, 0.76, 0.42);
const vec3 BLUE = vec3(0.24, 0.42, 1.0);
const vec3 VIOLET = vec3(0.46, 0.25, 0.92);

vec3 world(vec2 p) {
  float up = max(p.y - uLake, 0.0);
  vec2 d = p - uSun.xy;
  float r = length(d);
  vec2 dir = d / max(r, 0.001);
  float out_ = max(r - uSun.z, 0.0);

  // Trời đêm, sáng dần về chân trời
  vec3 col = mix(vec3(0.045, 0.06, 0.17), vec3(0.008, 0.011, 0.035), smoothstep(0.0, 0.75, up));
  // Hố đen bẻ cong nền trời: sao và tinh vân ở gần bị kéo dãn thành vòng quanh nó
  vec2 sky = p;
  float deep = log(max(r, 0.001) / uSun.z);
  float whirl = 1.9 * deep;
  vec2 arm = mat2(cos(whirl), -sin(whirl), sin(whirl), cos(whirl)) * dir;
  if (uPull > 0.5) sky = uSun.xy + dir * (r - 1.7 * uSun.z * uSun.z / max(r, uSun.z * 0.7));
  // Tinh vân uốn lượn, chỉ hiện rõ ở phần được vành sáng soi tới
  vec2 q = sky * 1.5 + uEye * 0.05;
  float warp = fbm(q + uTime * 0.012);
  float cloud = fbm(q * 1.35 + warp * 2.1 - vec2(uTime * 0.016, 0.0));
  float lit = exp(-out_ * 2.3);
  // Quanh hố đen, tinh vân xoáy thành cánh và trôi dần vào trong
  if (uPull > 0.5) cloud = mix(cloud, fbm(arm * 1.7 + deep * vec2(1.1, 0.8) + uTime * vec2(0.17, 0.12)) * 1.06, exp(-out_ * 1.5));
  col += mix(BLUE, VIOLET, warp * 1.3) * pow(cloud, 2.4) * (0.16 + 0.95 * lit);

  // Sao
  vec2 g = (sky + uEye * 0.02) * 46.0, c = floor(g);
  float k = hash(c);
  float star = smoothstep(0.16, 0.0, length(fract(g) - 0.5 - (vec2(hash(c + 7.0), hash(c + 3.0)) - 0.5) * 0.6));
  col += vec3(0.8, 0.88, 1.0) * star * step(0.93, k) * (0.45 + 0.55 * sin(uTime * (0.6 + k) + k * 90.0)) * smoothstep(0.05, 0.4, up) * (1.0 - cloud);

  // Quầng sáng: tia dài ngắn khác nhau toả quanh đĩa
  float rays = fbm(dir * 2.6 + uTime * 0.03) * 0.75 + noise(dir * 9.0 - uTime * 0.05) * 0.25;
  float corona = exp(-out_ * mix(17.0, 5.0, rays)) * (0.35 + rays);
  float spark = pow(max(dot(dir, normalize(vec2(0.62 + uEye.x, 0.78))), 0.0), 7.0);
  float shade = smoothstep(uSun.z - 0.004, uSun.z + 0.003, r);
  if (uPull > 0.5) {
    // Ánh sáng bị hút thành những sợi mảnh, chạy theo cánh xoáy vào tâm rồi tắt hẳn
    float thread = pow(noise(arm * 8.0 + 3.0) * 0.62 + noise(arm * 21.0) * 0.38, 3.2);
    float pulse = 0.35 + 1.3 * smoothstep(0.45, 0.8, noise(vec2(deep * 2.6 + uTime * 0.85, noise(arm * 4.0) * 8.0)));
    col *= smoothstep(0.0, 0.16, out_) * 0.75 + 0.25;
    col += shade * thread * pulse * mix(BLUE * 1.1 + VIOLET * 0.5, GOLD * 1.25, exp(-out_ * 5.0)) * exp(-out_ * 3.2) * 1.4;
    corona = exp(-out_ * 8.0) * 0.2;
    spark = 0.0;
  }
  col *= mix(0.1, 1.0, shade);
  col += shade * corona * mix(BLUE * 0.75 + VIOLET * 0.35, GOLD, exp(-out_ * 13.0)) * (0.62 + spark * 0.7);
  // Viền mảnh và điểm loé như nhẫn kim cương
  float rim = exp(-abs(r - uSun.z) * 300.0) * (1.0 - uPull);
  col += mix(vec3(0.75, 0.84, 1.0), GOLD * 1.25, 0.6) * rim * (0.5 + spark * 2.2);
  col += GOLD * exp(-abs(r - uSun.z) * 46.0) * pow(spark, 2.6) * 0.95;

  // Ba lớp núi, càng xa càng chìm trong sương
  float glow = exp(-abs(p.x - uSun.x) * 1.5);
  for (int i = 0; i < 3; i++) {
    float n = float(i);
    float x = p.x * (0.95 + n * 0.45) + uEye.x * (0.03 + n * 0.035) + n * 7.3;
    float top = uLake + (0.4 - n * 0.125) * (ridge(x, 2.0 + n * 9.0) - 0.26) * (0.62 + 0.38 * smoothstep(0.0, 0.5, abs(p.x - uSun.x)));
    float in_ = smoothstep(0.0025, -0.0025, p.y - top);
    float haze = smoothstep(top, uLake - 0.02, p.y);
    vec3 rock = mix(vec3(0.032, 0.045, 0.13), vec3(0.007, 0.01, 0.03), n / 2.0);
    rock += mix(BLUE * 0.3, GOLD * 0.42, 0.45) * exp(-(top - p.y) * 75.0) * glow * (1.0 - n * 0.24);
    rock += mix(BLUE, VIOLET, 0.4) * haze * (0.07 + 0.25 * glow) * (1.0 - n * 0.27);
    col = mix(col, rock, in_);
  }
  return col;
}

void main() {
  vec2 p = gl_FragCoord.xy / uTall;
  float deep = uLake - p.y;
  vec3 col;
  if (deep > 0.0) {
    // Mặt hồ soi lại cảnh phía trên, gợn dần khi lại gần
    float far = 1.0 / (deep + 0.035);
    float wave = noise(vec2(p.x * 3.0 + uTime * 0.12, far * 2.6 + uTime * 0.55)) - 0.5;
    float small = noise(vec2(p.x * 16.0 - uTime * 0.2, far * 6.0 + uTime * 0.9)) - 0.5;
    vec2 m = vec2(p.x + (wave * 0.1 + small * 0.03) * smoothstep(0.0, 0.2, deep), uLake + deep * 1.45 + wave * 0.03);
    col = world(m) * mix(0.72, 0.3, smoothstep(0.0, uLake, deep)) * vec3(0.8, 0.9, 1.1);
    float path = exp(-pow((p.x - uSun.x) * mix(7.0, 3.2, smoothstep(0.0, 0.2, deep)), 2.0));
    col += GOLD * path * smoothstep(0.12, 0.42, wave + small * 0.6) * 0.34;
  } else {
    col = world(p);
  }

  // Sương là là trên mặt hồ
  float mist = fbm(vec2(p.x * 1.7 - uTime * 0.03, p.y * 6.0 + uTime * 0.015) + uEye * 0.1);
  float band = exp(-pow((p.y - uLake - 0.045) * 7.5, 2.0));
  float near = exp(-abs(p.x - uSun.x) * 1.3);
  col += mix(vec3(0.2, 0.28, 0.72), vec3(0.72, 0.6, 0.72), near * 0.55) * band * smoothstep(0.22, 0.75, mist) * (0.42 + 0.55 * near);

  // Bụi vàng bay lên chậm, lớp gần to và mờ hơn
  for (int i = 0; i < 2; i++) {
    float n = float(i);
    vec2 g = (p + uEye * (0.05 + n * 0.07)) * (9.0 - n * 4.5) + vec2(sin(uTime * 0.14 + n) * 0.5, -uTime * (0.11 + n * 0.05));
    vec2 c = floor(g);
    float k = hash(c + n * 31.0);
    float dust = length(fract(g) - 0.5 - (vec2(hash(c + 2.0), hash(c + 5.0)) - 0.5) * 0.7);
    col += GOLD * smoothstep(0.032 + n * 0.012, 0.0, dust) * step(0.62, k) * (0.3 + 0.3 * sin(uTime * (0.5 + k) + k * 50.0)) * (1.0 - n * 0.45);
  }

  // Ánh xanh tím lắng thành khói mận, gần nhật thực ngả đồng, sắc vàng của nhật thực giữ nguyên
  if (uNoir > 0.5) {
    float warm = clamp((col.r - col.b) / max(col.r, 0.001) * 1.7, 0.0, 1.0);
    float by = exp(-max(length(gl_FragCoord.xy / uTall - uSun.xy) - uSun.z, 0.0) * 2.6);
    vec3 smoke = dot(col, vec3(0.34, 0.42, 0.24)) * mix(vec3(1.03, 0.9, 0.98), vec3(1.2, 0.94, 0.74), by);
    col = mix(mix(smoke, col, 0.1) * 0.78, col, warm);
  }

  // Tối dần về mép để chữ dễ đọc, thêm hạt mịn cho khỏi sọc màu
  vec2 v = gl_FragCoord.xy / uSize - 0.5;
  col *= 1.0 - dot(v, v) * 0.75;
  col = col / (1.0 + col * 0.35) * 1.22;
  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.014;
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(0.88)), 1.0);
}`

/** Tâm và bán kính đĩa tối, tính bằng px trong canvas */
const behindGun = (w: number, h: number, open: number) => {
  const { x, y } = placeFor(w, h, open)
  return { x, y, r: (w >= WIDE ? 0.3 : Math.min(0.3, (w / h) * 0.34)) * (1 + open * 0.28) * h }
}
const within = (canvas: HTMLElement, el: HTMLElement) => {
  const a = canvas.getBoundingClientRect()
  const b = el.getBoundingClientRect()
  return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, r: b.width / 2 }
}

/** Khung thấp hơn mức này thì cắt bớt trời chứ không thu nhỏ núi và sao */
const TALL = 460

/** Trang nào cũng có cảnh này, nên đổi trang thì dùng lại canvas cũ cho khỏi dựng shader lần nữa */
let spare: { canvas: HTMLCanvasElement; screen: Screen } | null = null
const take = () => {
  const kept = spare
  spare = null
  if (kept && !kept.screen.gl.isContextLost()) return kept
  const canvas = document.createElement('canvas')
  const screen = openScreen(canvas, FRAGMENT, false)
  return screen && { canvas, screen }
}

/** Lần trước đứng ở hành tinh thứ mấy, để đổi trang thì trời sao lướt theo đúng chiều bay */
let stood = 0

export const NightScene: React.FC<{ around?: React.RefObject<HTMLElement | null>; stop?: number; size?: number; pull?: boolean }> = ({ around, stop: at = 0, size = 1, pull = false }) => {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const frame = ref.current!
    const host = frame.parentElement!
    const section = frame.closest<HTMLElement>('.ak-scroll')
    const scene = take()
    if (!scene) return
    const { canvas, screen } = scene
    frame.append(canvas)
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const aim = { x: 0, y: 0 }
    const eye = { x: calm ? 0 : Math.sign(at - stood) * 1.5, y: 0 }
    stood = at
    let drawn = ''
    const stop = runScreen(canvas, screen, 0.8, (now, w, h) => {
      const open = Number(section?.style.getPropertyValue('--open')) || 0
      const sun = around?.current ? within(canvas, around.current) : behindGun(w, h, open)
      const key = `${w} ${h} ${sun.x} ${sun.y} ${sun.r}`
      if (calm && key === drawn) return
      drawn = key
      eye.x += (aim.x - eye.x) * 0.06
      eye.y += (aim.y - eye.y) * 0.06
      // Có phần tử nằm trong đĩa thì đĩa đứng yên cho khớp, chỉ cảnh xung quanh nhích theo con trỏ
      const sway = around ? 0 : 1
      const tall = around ? Math.max(h, TALL) : h
      screen.set('uTall', (canvas.height * tall) / h)
      screen.set('uSun', (sun.x - eye.x * 14 * sway) / tall, (h - sun.y + eye.y * 10 * sway) / tall, (sun.r * size) / tall)
      screen.set('uEye', eye.x, -eye.y)
      screen.set('uTime', calm ? 20 : 20 + now / 1000)
      screen.set('uPull', +pull)
      screen.set('uNoir', around ? 1 : 0)
      screen.set('uLake', w >= WIDE ? 0.17 : 0.12)
      screen.draw()
    })
    const move = (e: PointerEvent) => {
      if (calm) return
      const r = canvas.getBoundingClientRect()
      aim.x = (e.clientX - r.left) / r.width - 0.5
      aim.y = (e.clientY - r.top) / r.height - 0.5
    }
    const leave = () => { aim.x = aim.y = 0 }
    host.addEventListener('pointermove', move)
    host.addEventListener('pointerleave', leave)
    return () => {
      stop()
      canvas.remove()
      spare = scene
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', leave)
    }
  }, [around, at, size, pull])

  return <div ref={ref} className="night" aria-hidden="true" />
}
