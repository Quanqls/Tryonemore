// Hiệu ứng âm thanh tổng hợp bằng Web Audio; riêng tiếng AK-47 là bản thu thật.
import akUrl from '@/assets/sounds/ak47.wav'

const KEY = 'tom_sound'

let ctx: AudioContext | null = null
const audio = () => {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export const isSoundOn = () => {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}

export const setSoundOn = (on: boolean) => {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    /* bỏ qua */
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.18) {
  const a = audio()
  if (!a) return
  const t = a.currentTime + start
  const osc = a.createOscillator()
  const g = a.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(a.destination)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

/** Một loạt nhiễu tắt dần, dùng cho tiếng nổ */
function noise(dur: number, cutoff: number, gain: number) {
  const a = audio()
  if (!a) return
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
  const src = a.createBufferSource()
  const filter = a.createBiquadFilter()
  const g = a.createGain()
  src.buffer = buf
  filter.type = 'lowpass'
  filter.frequency.value = cutoff
  g.gain.value = gain
  src.connect(filter).connect(g).connect(a.destination)
  src.start()
}

/** Lúc nổ của 9 phát trong bản thu, tính bằng giây; sau phát cuối là tiếng vang */
const BEATS = [0.03, 0.122, 0.212, 0.305, 0.397, 0.487, 0.576, 0.668, 0.758].map((t) => t - 0.004)
const ECHO = BEATS[BEATS.length - 1]
/** Mỗi phát lấy chừng này của bản thu, ngắn hơn khoảng cách hai phát để không dính phát sau */
const CUT = 0.086
const FADE = 0.008
let ak: AudioBuffer | null = null
let loading = false
let beat = 0
let lastShot = -1
let echo: GainNode | null = null

/** Tải sẵn tiếng AK để phát đầu tiên không bị trễ. Chưa tải xong thì dùng tiếng tổng hợp. */
export const loadShot = () => {
  if (loading || ak || typeof OfflineAudioContext === 'undefined') return
  loading = true
  fetch(akUrl)
    .then((r) => r.arrayBuffer())
    .then((data) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data))
    .then((buf) => { ak = buf })
    .catch(() => { loading = false })
}

/** Phát một đoạn của bản thu, vào và ra êm để không nghe tiếng tách */
function clip(a: AudioContext, buf: AudioBuffer, at: number, from: number, dur: number, rise: number) {
  const src = a.createBufferSource()
  const g = a.createGain()
  src.buffer = buf
  g.gain.setValueAtTime(rise ? 0 : AK_GAIN, at)
  if (rise) g.gain.linearRampToValueAtTime(AK_GAIN, at + rise)
  g.gain.setValueAtTime(AK_GAIN, at + dur - FADE)
  g.gain.linearRampToValueAtTime(0, at + dur)
  src.connect(g).connect(a.destination)
  src.start(at, from, dur)
  return g
}
const AK_GAIN = 0.5

export const sfx = {
  /** Một phát AK-47. Bắn liên tiếp thì nối các phát trong bản thu, ngừng bắn thì nghe tiếng vang. */
  shot() {
    if (!isSoundOn()) return
    const a = audio()
    if (ak && a) {
      const now = a.currentTime + 0.005
      // Còn bắn tiếp nên bỏ tiếng vang của phát trước
      echo?.gain.cancelScheduledValues(now)
      echo?.gain.setTargetAtTime(0, now, 0.006)
      beat = now - lastShot < 0.25 ? (beat + 1) % BEATS.length : 0
      lastShot = now
      clip(a, ak, now, BEATS[beat], CUT, 0)
      echo = clip(a, ak, now + CUT - FADE, ECHO + CUT - FADE, ak.duration - ECHO - CUT, FADE)
      return
    }
    loadShot()
    noise(0.16, 2600, 0.32)
    tone(110, 0, 0.09, 'square', 0.12)
  },
  /** Thẻ chuỗi ngày lật sang số mới */
  kill(n: number) {
    if (!isSoundOn()) return
    tone(270 + n * 68, 0, 0.22, 'triangle', 0.12)
    tone(1500 + n * 85, 0, 0.05, 'square', 0.04)
    if (n >= 5) [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.05 + i * 0.045, 0.5, 'triangle', 0.07))
  },
  /** Đúng — càng combo cao càng lên tông */
  correct(combo = 1) {
    if (!isSoundOn()) return
    const up = Math.min(combo - 1, 6) * 60
    tone(660 + up, 0, 0.12, 'triangle')
    tone(990 + up, 0.08, 0.18, 'triangle')
  },
  wrong() {
    if (!isSoundOn()) return
    tone(220, 0, 0.16, 'square', 0.08)
    tone(160, 0.1, 0.22, 'square', 0.08)
  },
  flip() {
    if (!isSoundOn()) return
    tone(520, 0, 0.05, 'sine', 0.08)
  },
  /** Siêu xe vút qua: tiếng máy rồ lên rồi tụt cao độ khi đã qua mặt, kèm tiếng gió */
  car() {
    if (!isSoundOn()) return
    const a = audio()
    if (!a) return
    const t = a.currentTime
    const filter = a.createBiquadFilter()
    const g = a.createGain()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(500, t)
    filter.frequency.exponentialRampToValueAtTime(2800, t + 0.45)
    filter.frequency.exponentialRampToValueAtTime(350, t + 1.05)
    g.gain.setValueAtTime(0.001, t)
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.42)
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.05)
    filter.connect(g).connect(a.destination)
    // Hai dao động lệch nhau nửa quãng tám cho tiếng máy dày
    for (const ratio of [1, 1.51]) {
      const o = a.createOscillator()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(72 * ratio, t)
      o.frequency.exponentialRampToValueAtTime(215 * ratio, t + 0.46)
      o.frequency.exponentialRampToValueAtTime(96 * ratio, t + 0.72)
      o.connect(filter)
      o.start(t)
      o.stop(t + 1.1)
    }
    window.setTimeout(() => noise(0.45, 1800, 0.14), 330)
    // Lốp rít và bụi đường cuộn theo sau
    window.setTimeout(() => noise(0.9, 900, 0.16), 620)
  },
  tap() {
    if (!isSoundOn()) return
    tone(800, 0, 0.04, 'sine', 0.06)
  },
  complete() {
    if (!isSoundOn()) return
    ;[523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.16))
  },
  levelUp() {
    if (!isSoundOn()) return
    ;[784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.09, 0.35, 'sine', 0.16))
  },
}
