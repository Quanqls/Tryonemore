// Làn gió xanh quanh siêu xe: một sắc xanh cùng màu xe, sợi gió rẽ theo dáng xe như trong hầm gió
import { openScreen, type Screen } from '@/services/gl'

const FRAGMENT = `
uniform vec2 uSize;
uniform float uTime, uFade, uWipe, uPx;
uniform vec3 uCar; // x, mặt đất (từ trên xuống), bề dài xe

// Cùng một sắc xanh với xe, chỉ khác đậm nhạt
const vec3 DEEP = vec3(0.012, 0.06, 0.2);
const vec3 BLUE = vec3(0.03, 0.3, 0.86);
const vec3 LIGHT = vec3(0.5, 0.78, 1.0);

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uPx;
  vec2 size = uSize / uPx;
  float L = uCar.z;
  float mid = uCar.y - L * 0.11;
  float run = uTime * 1100.0;
  // Gió rẽ ra khi gặp thân xe, như trong hầm gió
  float near = exp(-pow((p.x - uCar.x) / (L * 0.5), 2.0));
  float off = p.y - mid;
  float bend = off - sign(off) * near * L * 0.13 * exp(-abs(off) / (L * 0.24));
  float y = mid + bend + sin(p.x / 150.0 - uTime * 7.0) * 5.0 + (noise(vec2((p.x - run) / 260.0, p.y / 70.0)) - 0.5) * 18.0;

  float glow = exp(-pow(off / (L * 0.34), 2.0));
  vec3 col = mix(DEEP, BLUE * 0.72, glow * (0.45 + 0.55 * exp(-pow((p.x - uCar.x) / (L * 0.9), 2.0))));
  // Ba tầng sợi gió: dải rộng mờ, sợi vừa, tia mảnh sáng
  col += BLUE * smoothstep(0.42, 0.85, noise(vec2((p.x - run * 0.7) / 300.0, y / 17.0))) * 0.6;
  col += LIGHT * smoothstep(0.62, 0.92, noise(vec2((p.x - run) / 210.0, y / 6.0 + 31.0))) * 0.42;
  col += LIGHT * smoothstep(0.74, 0.95, noise(vec2((p.x - run * 1.5) / 150.0, y / 2.2 + 7.0))) * 0.7;
  // Mấy dải lụa gió chạy liền, ôm theo dáng xe
  for (int i = 0; i < 5; i++) {
    float k = float(i);
    float lane = mid + (k - 2.0) * L * 0.13 - L * 0.02;
    float d = y - lane - sin(p.x / (90.0 + k * 23.0) - uTime * (9.0 + k) + k * 2.1) * 7.0;
    float pulse = smoothstep(0.25, 0.8, noise(vec2((p.x - run * (1.0 + k * 0.12)) / 190.0, k * 9.0)));
    col += LIGHT * (1.4 / (1.0 + d * d * 0.55) + 0.18 * exp(-d * d / 160.0)) * pulse;
  }
  // Bóng xe
  vec2 s = (p - vec2(uCar.x, uCar.y)) / vec2(L * 0.46, L * 0.055);
  col *= 1.0 - 0.7 * exp(-dot(s, s) * 1.5);
  col = min(col, vec3(0.93, 0.97, 1.0));

  // Mép trên dưới tan mềm, không thành khung chữ nhật
  float soft = smoothstep(0.0, 54.0, min(p.y, size.y - p.y) + (noise(vec2((p.x - run * 0.6) / 120.0, 2.0)) - 0.5) * 34.0);
  float ragged = (fbm(vec2((p.x - run * 0.3) / 150.0, p.y / 22.0)) - 0.5) * L * 0.5;
  float keep = 1.0 - smoothstep(-L * 0.18, L * 0.18, p.x + ragged - uWipe);
  float a = keep * uFade * soft;
  gl_FragColor = vec4(col * a, a);
}`

export interface Backdrop {
  canvas: HTMLCanvasElement
  draw: (state: { time: number; fade: number; wipe: number; x: number; ground: number; length: number }) => void
}

export const createBackdrop = (): Backdrop | null => {
  const canvas = document.createElement('canvas')
  canvas.className = 'flyby-scene'
  const screen: Screen | null = openScreen(canvas, FRAGMENT, true)
  if (!screen) return null
  return {
    canvas,
    draw({ time, fade, wipe, x, ground, length }) {
      const px = Math.min(window.devicePixelRatio || 1, 1.5)
      const width = Math.floor(canvas.clientWidth * px)
      const height = Math.floor(canvas.clientHeight * px)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      screen.gl.viewport(0, 0, width, height)
      screen.set('uSize', width, height)
      screen.set('uPx', px)
      screen.set('uTime', time)
      screen.set('uFade', fade)
      screen.set('uWipe', wipe)
      screen.set('uCar', x, ground, length)
      screen.draw()
    },
  }
}
