/**
 * Cài app lên máy. Chrome, Edge, Android báo bằng sự kiện beforeinstallprompt (có thể tới trước khi React chạy,
 * nên main.tsx nạp file này đầu tiên). iPhone, iPad không có sự kiện đó, phải hướng dẫn bấm Chia sẻ.
 */
interface InstallEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
/** prompt: mở được hộp thoại cài · ios: chỉ hướng dẫn được · null: đã cài hoặc trình duyệt không cho cài */
export type InstallMode = 'prompt' | 'ios' | null

let waiting: InstallEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((fn) => fn())

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  waiting = e as InstallEvent
  notify()
})
window.addEventListener('appinstalled', () => {
  installed = true
  waiting = null
  notify()
})

export const installMode = (): InstallMode => (installed || isStandalone() ? null : waiting ? 'prompt' : isIos() ? 'ios' : null)

export async function promptInstall() {
  const e = waiting
  if (!e) return
  await e.prompt()
  if ((await e.userChoice).outcome === 'accepted') installed = true
  waiting = null // sự kiện chỉ dùng được một lần
  notify()
}

export function subscribeInstall(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
