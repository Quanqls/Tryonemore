import { useCallback, useEffect, useRef, useState } from 'react'
import { stopSpeaking } from '@/services/speech'

/**
 * Bấm mic để nói tiếng Anh. Có nhận giọng nói (Chrome, Edge, Safari) thì trả về chữ để chấm;
 * không có thì chỉ thu âm để người học nghe lại và tự so. Trên máy tính làm được cả hai cùng lúc,
 * trên điện thoại micro chỉ cho một bên dùng nên ưu tiên nhận giọng.
 */

interface SpeechResult { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }
interface Recognizer {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  onresult: ((e: SpeechResult) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognizerClass = new () => Recognizer

const findRecognizer = () => {
  const w = window as unknown as { SpeechRecognition?: RecognizerClass; webkitSpeechRecognition?: RecognizerClass }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}
export const canRecognize = typeof window !== 'undefined' && !!findRecognizer()
const canRecord = typeof window !== 'undefined' && 'MediaRecorder' in window && !!navigator.mediaDevices
const isPhone = typeof navigator !== 'undefined' && (/android|iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))

const ERRORS: Record<string, string> = {
  'no-speech': 'Mình chưa nghe thấy gì. Bấm mic rồi nói to, rõ hơn nhé.',
  'audio-capture': 'Không tìm thấy micro trên máy này.',
  'not-allowed': 'App chưa được dùng micro. Bấm biểu tượng cạnh địa chỉ web để cho phép, hoặc gõ câu trả lời.',
  'service-not-allowed': 'Máy này không cho app nhận giọng nói. Thử mở bằng Chrome hoặc Safari, hoặc gõ câu trả lời.',
  network: 'Chấm giọng nói cần có mạng. Kiểm tra kết nối, hoặc gõ câu trả lời.',
}

export function useMic(onHeard: (heard: string[]) => void) {
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')
  const [audio, setAudio] = useState<string | null>(null)
  const sr = useRef<Recognizer | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const url = useRef<string | null>(null)
  const alive = useRef(true)
  const heardRef = useRef(onHeard)
  useEffect(() => {
    heardRef.current = onHeard
  })

  const setClip = (blob: Blob | null) => {
    if (url.current) URL.revokeObjectURL(url.current)
    url.current = blob && URL.createObjectURL(blob)
    setAudio(url.current)
  }

  /** Thu âm; trả về false nếu không mở được micro */
  const record = useCallback(async (still: () => boolean) => {
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      return false
    }
    const off = () => stream.getTracks().forEach((t) => t.stop())
    if (!still()) {
      off()
      return true
    }
    const chunks: Blob[] = []
    const r = new MediaRecorder(stream)
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    r.onstop = () => {
      off()
      if (alive.current && chunks.length) setClip(new Blob(chunks, { type: r.mimeType }))
    }
    r.start()
    recorder.current = r
    return true
  }, [])

  const stopRecorder = () => {
    if (recorder.current?.state === 'recording') recorder.current.stop()
    recorder.current = null
  }

  const start = useCallback(async () => {
    stopSpeaking()
    setError('')
    setInterim('')
    setClip(null)
    const Recognizer = findRecognizer()
    if (!Recognizer) {
      if (canRecord && (await record(() => alive.current))) setListening(true)
      else setError(ERRORS['not-allowed'])
      return
    }
    const r = new Recognizer()
    r.lang = 'en-US'
    r.interimResults = true
    r.maxAlternatives = 5
    let heard: string[] = []
    let failed = false
    r.onresult = (e) => {
      const parts = Array.from(e.results)
      const text = parts.map((p) => p[0].transcript).join(' ').trim()
      setInterim(text)
      // Câu một đoạn thì lấy cả các cách nghe khác; nhiều đoạn thì chỉ ghép cách tốt nhất
      heard = parts.length === 1 ? Array.from(parts[0]).map((a) => a.transcript) : [text]
    }
    r.onerror = (e) => {
      if (e.error === 'aborted') return
      failed = true
      setError(ERRORS[e.error] ?? 'Không nghe được. Thử lại nhé.')
    }
    r.onend = () => {
      if (sr.current !== r) return
      sr.current = null
      stopRecorder()
      setListening(false)
      setInterim('')
      if (heard.some((h) => h.trim())) {
        setError('')
        heardRef.current(heard)
      } else if (!failed) setError(ERRORS['no-speech'])
    }
    sr.current = r
    try {
      r.start()
      setListening(true)
    } catch {
      sr.current = null
      setError('Không bật được micro. Thử lại nhé.')
      return
    }
    if (canRecord && !isPhone) void record(() => sr.current === r)
  }, [record])

  const stop = useCallback(() => {
    if (sr.current) sr.current.stop()
    else {
      stopRecorder()
      setListening(false)
    }
  }, [])

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      const r = sr.current
      sr.current = null
      r?.abort()
      stopRecorder()
      if (url.current) URL.revokeObjectURL(url.current)
      url.current = null
    }
  }, [])

  return { listening, interim, error, audio, start, stop }
}
