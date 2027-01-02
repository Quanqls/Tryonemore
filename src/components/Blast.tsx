// Vụ nổ sau lưng người lính ở trang chủ: cứ 10 ngày chuỗi thì lên một bậc, màu rực hơn và to hơn
import React, { useEffect, useRef } from 'react'
import { useLight } from '@/hooks/useTheme'
import { openScreen, runScreen } from '@/services/gl'

type Color = [number, number, number]

/** Mỗi bậc: màu khói lửa ngoài, thân lửa, lõi nóng. Bậc 5 trở đi thân lửa chuyển đủ bảy màu */
const TIERS: [Color, Color, Color][] = [
  [[0.34, 0.13, 0.09], [0.78, 0.36, 0.18], [0.96, 0.72, 0.45]],
  [[0.56, 0.11, 0.02], [1.0, 0.43, 0.07], [1.0, 0.85, 0.38]],
  [[0.55, 0.02, 0.17], [1.0, 0.16, 0.25], [1.0, 0.74, 0.3]],
  [[0.38, 0.03, 0.58], [1.0, 0.14, 0.64], [1.0, 0.8, 0.42]],
  [[0.3, 0.05, 0.86], [0.08, 0.72, 1.0], [0.93, 1.0, 0.72]],
  [[0.5, 0.05, 0.75], [1.0, 0.3, 0.5], [1.0, 0.95, 0.7]],
]

const FRAGMENT = `
uniform vec2 uSize;
uniform vec2 uCenter; // tâm nổ, tính theo chiều cao khung
uniform float uTime;
uniform float uAge;   // giây kể từ lúc nổ
uniform float uPower; // 0 đến 1
uniform float uPrism;
uniform float uWide;
uniform float uPaper; // 1: nền trắng, khói thành làn màu chứ không đen
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uHot;

// Cụm khói tròn như súp lơ: giữa cụm sáng, khe giữa các cụm tối
float puffs(vec2 p) {
  float v = 0.0, a = 0.56;
  for (int i = 0; i < 5; i++) { v += a * abs(noise(p) * 2.0 - 1.0); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 5.7; a *= 0.5; }
  return v;
}
// Hai lớp nở ra nối nhau để khói toả mãi từ tâm mà không thấy chỗ lặp
float cloud(vec2 p, float freq) {
  float t = uTime * 0.13;
  float a = fract(t), b = fract(t + 0.5);
  vec2 bend = vec2(fbm(p * 2.2 + 1.7), fbm(p * 2.2 + 8.3)) - 0.5;
  p += bend * 0.16;
  float x = puffs(p * freq * (1.45 - 0.6 * a) + floor(t) * 7.3);
  float y = puffs(p * freq * (1.45 - 0.6 * b) + floor(t + 0.5) * 7.3 + 31.0);
  return mix(x, y, abs(a * 2.0 - 1.0));
}
vec3 rainbow(float h) { return 0.5 + 0.5 * cos(6.2832 * (h + vec3(0.0, 0.33, 0.67))); }

void main() {
  vec2 p = gl_FragCoord.xy / uSize.y - uCenter;
  p.x /= uWide;
  // Nền trắng: thu đám khói lại cho vừa bề ngang, không bị cắt vuông ở mép điện thoại
  p *= mix(1.0, max(1.0, uSize.y * 1.25 / uSize.x), uPaper);
  float grow = 1.0 - exp(-uAge * 3.2);
  float radius = (0.43 + 0.04 * smoothstep(0.0, 0.2, uPower) + 0.15 * uPower) * grow * (1.0 + 0.025 * sin(uTime * 1.3));
  float r = length(p);
  float ang = atan(p.y, p.x);

  float zoom = 5.2 / max(grow, 0.25);
  float n = cloud(p, zoom);
  vec2 dir = p / max(r, 0.001);
  // Mặt quay về tâm nổ được lửa hắt sáng, mặt ngoài chìm trong khói
  float lit = clamp(0.5 + (n - cloud(p + dir * 0.03, zoom)) * 3.2, 0.0, 1.0);

  // Khói đen bao ngoài
  float outer = radius * 1.2 + (n - 0.42) * 0.55 - r;
  float smoke = smoothstep(-0.02, 0.13, outer);
  // Lửa bên trong: nóng nhất ở tâm, tắt dần ở khe và ở rìa
  float heat = 1.13 + 0.1 * smoothstep(0.0, 0.2, uPower) + 0.16 * uPower - r / max(radius, 0.05) * 1.02 + (n - 0.44) * 1.55;

  float hue = ang / 6.2832 + r * 0.8 - uTime * 0.04;
  vec3 mid = mix(uMid, mix(uMid, rainbow(hue) * vec3(1.2, 1.0, 1.25), 0.85), uPrism);
  vec3 deep = mix(uDeep, rainbow(hue + 0.12) * 0.6, uPrism * 0.8);
  vec3 col = mix(vec3(0.03, 0.03, 0.07), mix(vec3(0.2, 0.19, 0.27), deep, 0.55), lit * 0.75 + n * 0.2);
  col = mix(col, deep * (0.75 + lit * 0.7), smoothstep(0.05, 0.34, heat));
  col = mix(col, mid * (0.8 + lit * 0.4), smoothstep(0.26, 0.55, heat));
  col = mix(col, uHot, smoothstep(0.55, 0.9, heat));
  col = mix(col, vec3(1.0, 0.99, 0.94), smoothstep(0.9, 1.3, heat) * (0.5 + 0.5 * uPower));
  float alpha = smoke * mix(0.78, 0.96, max(uPower, smoothstep(0.1, 0.4, heat)));
  // Trên giấy trắng: bột màu tung lên, rìa tan vào nền, khe giữa các cụm đậm màu hơn
  float body = smoothstep(-0.05, 0.5, heat);
  float fold = smoothstep(0.1, 0.85, n + lit * 0.35);
  vec3 dye = mix(mix(mid, vec3(1.0), 0.5), mix(mix(deep, mid, 0.6), mix(mid, vec3(1.0), 0.18), fold), smoothstep(0.05, 0.55, heat));
  dye = mix(dye, mix(uHot, mid, 0.18 * (1.0 - fold)), smoothstep(0.42, 0.95, heat));
  dye = mix(dye, vec3(1.0, 0.97, 0.88), smoothstep(1.0, 1.45, heat) * 0.7);
  col = mix(col, dye, uPaper);
  alpha = mix(alpha, smoke * body * (0.8 + 0.2 * lit), uPaper);

  // Phần sáng cộng thêm, không che nền
  vec3 glow = mid * exp(-max(r - radius * 0.55, 0.0) * 4.6) * (0.16 + 0.5 * uPower) * grow;
  // Sóng xung kích: một vòng lúc vừa nổ, bậc cao thì cứ vài giây lại toả thêm
  float beat = uAge < 1.4 ? uAge / 1.4 : (uPower > 0.15 ? fract((uAge - 1.4) / 5.5) * 3.4 : 2.0);
  float ring = exp(-pow((r - beat * 1.05) * mix(34.0, 12.0, min(beat, 1.0)), 2.0)) * max(0.0, 1.0 - beat);
  glow += mix(uHot, vec3(1.0), 0.4) * ring * (0.5 + 0.4 * uPower);
  // Tàn lửa bắn ra theo tia, bậc càng cao càng dày
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float lanes = 26.0 + k * 17.0;
    float a = (ang / 6.2832 + 0.5) * lanes;
    float id = floor(a) + k * 57.0;
    float h = hash(vec2(id, 4.0 + k));
    float go = fract(uTime * (0.1 + 0.16 * h) + h * 7.0);
    float far = mix(0.14, 1.15, 1.0 - pow(1.0 - go, 2.2)) * min(1.0, grow * 1.1);
    float across = (fract(a) - 0.5) / lanes * 6.2832 * r;
    float along = r - far;
    float dot_ = exp(-pow(across * 190.0, 2.0)) * smoothstep(-0.075 * (1.0 - go) - 0.012, 0.0, along) * smoothstep(0.008, 0.0, along);
    vec3 tint = mix(uHot, rainbow(h * 3.0), uPrism * 0.7);
    glow += tint * dot_ * (1.0 - go) * step(hash(vec2(id, 9.0)), 0.25 + 0.65 * uPower) * 1.7;
  }
  // Tia sáng dài ngắn khác nhau xuyên qua khói
  float spikes = pow(noise(dir * 6.0 + 2.0) * 0.6 + noise(dir * 15.0 + uTime * 0.08) * 0.4, 3.0);
  glow += uHot * spikes * exp(-r * 2.3) * (0.35 + 1.1 * uPower) * grow;
  // Chớp sáng lúc vừa nổ
  float flash = exp(-uAge * 7.0);
  glow += mix(uHot, vec3(1.0), 0.6) * flash * exp(-r * 2.4) * 1.3;

  glow *= 1.0 - 0.72 * uPaper;
  vec3 light = col * alpha + glow * (1.0 - alpha * 0.5);
  // Mờ dần về phía chữ
  float side = smoothstep(uWide < 1.0 ? 0.14 : 0.0, uWide < 1.0 ? 0.56 : 0.42, gl_FragCoord.x / uSize.x);
  // Nền trắng: tan đều ở hai mép, chữ nằm ngoài vùng khói
  float x = gl_FragCoord.x / uSize.x;
  side = mix(side, smoothstep(0.0, 0.12, x) * smoothstep(1.0, 0.88, x), uPaper);
  float a_ = clamp(alpha + max(glow.r, max(glow.g, glow.b)) * 0.55, 0.0, 1.0);
  gl_FragColor = vec4(min(light, 1.0), a_) * side;
}`

export const Blast: React.FC<{ streak: number }> = ({ streak }) => {
  const ref = useRef<HTMLCanvasElement>(null)
  const level = Math.floor(streak / 10)
  const light = useLight()

  useEffect(() => {
    const canvas = ref.current!
    const screen = openScreen(canvas, FRAGMENT, true)
    if (!screen) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const [deep, mid, hot] = TIERS[Math.min(level, TIERS.length - 1)]
    screen.set('uDeep', ...deep)
    screen.set('uMid', ...mid)
    screen.set('uHot', ...hot)
    // Từ bậc 5 đủ màu rồi thì tiếp tục to và sáng thêm tới bậc 10
    screen.set('uPower', level < 5 ? (level ? 0.08 + level * 0.14 : 0) : Math.min(1, 0.75 + (level - 5) * 0.05))
    screen.set('uPrism', level >= 5 ? 1 : 0)
    screen.set('uPaper', light ? 1 : 0)
    let start = 0
    let drawn = ''
    return runScreen(canvas, screen, 0.9, (now, w, h) => {
      const key = `${w} ${h}`
      if (calm && key === drawn) return
      drawn = key
      start ||= now
      // Tâm nổ nằm sau ngực người lính, ở cỡ màn hình nào cũng vậy
      const man = canvas.closest('.sky')?.querySelector('.soldier')?.getBoundingClientRect()
      const box = canvas.getBoundingClientRect()
      screen.set('uCenter', man ? (man.left + man.width / 2 - box.left) / h : w / h / 2, man ? 1 - (man.top + man.height * 0.46 - box.top) / h : 0.5)
      screen.set('uWide', w < 620 || (light && innerWidth <= 860) ? 1 : 1.28)
      screen.set('uTime', calm ? 8 : 8 + now / 1000)
      screen.set('uAge', calm ? 3 : (now - start) / 1000)
      screen.draw()
    })
  }, [level, light])

  return <canvas key={light ? 'day' : 'night'} ref={ref} className="blast" data-level={Math.min(level, 10)} aria-hidden="true" />
}
