/**
 * Đăng ký service worker và cập nhật bản mới. App đã cài hiếm khi tải lại trang, nên mỗi lần mở lại app
 * và mỗi 30 phút phải tự hỏi xem có bản mới không. Vừa mở lại mà có bản mới thì tải lại luôn,
 * còn đang học dở thì chỉ báo, để người học tự bấm.
 */
let ready = false
const listeners = new Set<() => void>()
export const isUpdateReady = () => ready
export function subscribeUpdate(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export const applyUpdate = () => window.location.reload()

const CHECK_EVERY = 30 * 60_000
const JUST_OPENED = 10_000
/** Đang làm bài: tải lại là mất phần đang làm */
const isBusy = () => !!document.querySelector('.focus, .drill, .questions, dialog[open]')

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const sw = navigator.serviceWorker
  // Lần cài đầu tiên cũng bắn controllerchange, không phải bản mới
  const hadOld = !!sw.controller
  let openedAt = Date.now()
  sw.addEventListener('controllerchange', () => {
    if (!hadOld || ready) return
    if (!isBusy() && (Date.now() - openedAt < JUST_OPENED || document.visibilityState === 'hidden')) return applyUpdate()
    ready = true
    listeners.forEach((fn) => fn())
  })
  window.addEventListener('load', () => {
    sw.register('/sw.js', { updateViaCache: 'none' }).then(
      (reg) => {
        const check = () => void reg.update().catch(() => {})
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState !== 'visible') return
          openedAt = Date.now()
          if (ready && !isBusy()) applyUpdate()
          else check()
        })
        window.setInterval(check, CHECK_EVERY)
      },
      () => {},
    )
  })
}
