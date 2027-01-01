// Đường đua đêm quanh siêu xe: trời, đèn pha, khán đài, rào chắn, lề sơn và mặt đường trôi nhanh, cùng màu với cảnh nhật thực
import { openScreen, type Screen } from '@/services/gl'

const FRAGMENT = `
uniform vec2 uSize;
uniform float uTime, uFade, uWipe, uPx;
uniform vec3 uCar; // x, mặt đất (từ trên xuống), bề dài xe

const vec3 GOLD = vec3(1.0, 0.77, 0.42);
const vec3 BLUE = vec3(0.07, 0.36, 0.95);

float lamp(vec2 d, float r) { return r * r / (dot(d, d) + r * r); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uPx;
  vec2 size = uSize / uPx;
  float L = uCar.z;
  float ground = uCar.y;
  float hor = ground - L * 0.2;
  // Máy quay lia theo xe nên cảnh trôi sang phải
  float run = uTime * 900.0;
  vec3 col;
  if (p.y < hor) {
    float up = (hor - p.y) / max(hor, 1.0);
    col = mix(vec3(0.09, 0.11, 0.29), vec3(0.015, 0.02, 0.07), smoothstep(0.0, 0.8, up));
    col += GOLD * 0.34 * exp(-up * 7.0);
    // Vệt sáng kéo dài vì tốc độ
    float streak = noise(vec2((p.x - run * 1.6) / 190.0, p.y / 3.2));
    col += mix(BLUE, GOLD, step(0.5, noise(vec2(p.y / 11.0, 3.0)))) * smoothstep(0.68, 0.95, streak) * 0.55;
    // Khán đài có ô đèn
    float tall = L * 0.1 + L * 0.09 * noise(vec2(floor((p.x - run * 0.45) / 74.0), 7.0));
    float h = hor - p.y;
    if (h < tall) {
      vec2 cell = vec2((p.x - run * 0.45) / 26.0, h / 7.0);
      float on = step(0.62, noise(floor(cell) * 1.7));
      col = vec3(0.025, 0.03, 0.08) + mix(GOLD, vec3(0.75, 0.85, 1.0), step(0.6, hash(floor(cell)))) * on * 0.42 * step(0.45, fract(cell.y));
    }
    // Dàn đèn pha
    float gap = max(210.0, L * 0.7);
    float fx = mod(p.x - run * 0.55, gap) - gap * 0.5;
    vec2 d = vec2(fx, p.y - (hor - L * 0.36));
    col += vec3(0.85, 0.9, 1.0) * (lamp(d * vec2(1.0, 2.4), 7.0) + lamp(d * vec2(0.22, 3.0), 4.0) * 0.6 + lamp(d, 40.0) * 0.12);
    // Rào chắn sơn xanh trắng
    if (h < L * 0.055) {
      float block = step(0.5, fract((p.x - run * 0.8) / 120.0));
      col = mix(BLUE * 0.6, vec3(0.62, 0.66, 0.76), block) * (0.55 + 0.45 * smoothstep(0.0, L * 0.055, h));
      col += GOLD * smoothstep(2.0, 0.0, abs(h - L * 0.055));
    }
  } else {
    float deep = (p.y - hor) / max(size.y - hor, 1.0);
    col = mix(vec3(0.05, 0.065, 0.14), vec3(0.016, 0.02, 0.05), deep);
    // Nhựa đường nhoè theo chiều chạy
    float grain = noise(vec2((p.x - run * (1.0 + deep)) / 130.0, p.y / 1.6));
    col += (grain - 0.5) * 0.09;
    // Lề đường vằn vàng và xanh
    float kerb = p.y - hor;
    if (kerb < L * 0.04) {
      float tile = step(0.5, fract((p.x + (p.y - hor) * 1.4 - run) / 96.0));
      col = mix(GOLD * 0.9, BLUE * 0.75, tile);
    }
    float dash = step(0.45, fract((p.x - run * 1.7) / 240.0)) * smoothstep(3.0, 1.0, abs(p.y - (ground + L * 0.11)));
    col += vec3(0.85, 0.88, 1.0) * dash * 0.7;
    // Bóng xe và ánh xanh hắt xuống đường
    vec2 d = (p - vec2(uCar.x, ground)) / vec2(L * 0.5, L * 0.075);
    col += BLUE * 0.5 * exp(-dot(d * 0.72, d * 0.72));
    col *= 1.0 - 0.85 * exp(-dot(d, d) * 1.6);
  }
  // Hai đường viền vàng mảnh ở mép trên và dưới
  float edge = min(p.y, size.y - p.y);
  col += GOLD * smoothstep(1.6, 0.2, abs(edge - 5.0));
  // Phía sau xe, cảnh tan dần như bị cuốn đi, để lộ mặt đáp án
  float ragged = (fbm(vec2(p.x - run * 0.2, p.y) / 46.0) - 0.5) * L * 0.34;
  float keep = 1.0 - smoothstep(-L * 0.16, L * 0.16, p.x + ragged - uWipe);
  float a = keep * uFade;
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
