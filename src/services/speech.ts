// Đọc tiếng Anh bằng giọng của trình duyệt, ưu tiên giọng neural / Google nghe tự nhiên hơn.
export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

const norm = (lang: string) => lang.replace('_', '-').toLowerCase()

/** Điểm càng nhỏ càng tốt. App dạy phiên âm giọng Mỹ nên ưu tiên en-US. */
function rank(v: SpeechSynthesisVoice): number {
  const accent = norm(v.lang) === 'en-us' ? 0 : 10
  if (/natural|neural/i.test(v.name)) return accent
  if (/google/i.test(v.name)) return accent + 1
  if (/premium|enhanced|siri|samantha/i.test(v.name)) return accent + 2
  return accent + 5
}

const bestVoice = () =>
  window.speechSynthesis
    .getVoices()
    .filter((v) => norm(v.lang).startsWith('en'))
    .sort((a, b) => rank(a) - rank(b))[0]

export function speak(text: string, rate = 0.95, onEnd?: () => void) {
  if (!canSpeak) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.rate = rate
  const v = bestVoice()
  if (v) u.voice = v
  if (onEnd) u.onend = u.onerror = onEnd
  window.speechSynthesis.speak(u)
}

/** Đọc và đợi đọc xong. Có hạn giờ vì có máy không báo khi đọc xong, hoặc không có giọng nào. */
export const say = (text: string, rate = 0.95) =>
  new Promise<void>((done) => {
    const limit = window.setTimeout(done, canSpeak ? 2500 + (text.length * 110) / rate : 700)
    speak(text, rate, () => {
      window.clearTimeout(limit)
      done()
    })
  })

export const stopSpeaking = () => {
  if (canSpeak) window.speechSynthesis.cancel()
}

// Chrome nạp danh sách giọng không đồng bộ: gọi sớm để lần bấm đầu tiên đã có đủ giọng
if (canSpeak) window.speechSynthesis.getVoices()
