import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { EMPTY_PROGRESS } from '@/services/progress'
import { cloudErrorMessage, isFirebaseConfigured } from '@/services/firebaseConfig'
import { isDirty, syncOnce } from '@/services/sync'
import type { CloudUser } from '@/services/firebase'
import type { StoredProgress } from '@/types'

export type SyncStatus = 'syncing' | 'synced' | 'offline' | 'error'

interface CloudValue {
  configured: boolean
  /** Đã biết có đăng nhập hay không (tránh nháy nút "Đăng nhập" lúc mới mở) */
  ready: boolean
  user: CloudUser | null
  status: SyncStatus
  lastSync: number | null
  error: string | null
  signIn: () => Promise<void>
  /** Trả về false nếu còn thay đổi chưa lên được tài khoản; `force` thì bỏ các thay đổi đó */
  signOut: (force?: boolean) => Promise<boolean>
  syncNow: () => void
}

const Ctx = createContext<CloudValue | null>(null)

/** Gom các câu trả lời liên tiếp vào một lần ghi */
const SAVE_DELAY = 2000
const SIGN_OUT_WAIT = 8000

type Sdk = typeof import('@/services/firebase')
let sdk: Promise<Sdk> | null = null
const loadSdk = () =>
  (sdk ??= import('@/services/firebase').catch((e: unknown) => {
    sdk = null // mất mạng lúc nạp thì lần sau nạp lại
    throw e
  }))

interface Engine {
  run: () => Promise<boolean>
  schedule: () => void
}

export const CloudProvider: React.FC<{
  stored: StoredProgress
  setStored: (fn: (cur: StoredProgress) => StoredProgress) => void
  children: React.ReactNode
}> = ({ stored, setStored, children }) => {
  const [user, setUser] = useState<CloudUser | null>(null)
  const [ready, setReady] = useState(!isFirebaseConfigured)
  const [online, setOnline] = useState(() => navigator.onLine)
  const [status, setStatus] = useState<SyncStatus>('syncing')
  const [lastSync, setLastSync] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const engine = useRef<Engine | null>(null)
  const storedRef = useRef(stored)
  const uid = user?.uid

  useEffect(() => {
    storedRef.current = stored
  }, [stored])

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  // Theo dõi đăng nhập. Có mạng lại mà SDK chưa nạp được thì thử lại.
  useEffect(() => {
    if (!isFirebaseConfigured) return
    let stop: (() => void) | undefined
    let cancelled = false
    loadSdk().then(
      (fb) => {
        if (cancelled) return
        stop = fb.watchUser((u) => {
          setUser(u)
          setReady(true)
        })
      },
      () => !cancelled && setReady(true),
    )
    return () => {
      cancelled = true
      stop?.()
    }
  }, [online])

  // Đang đăng nhập: đồng bộ ngay, rồi nghe thay đổi từ máy khác
  useEffect(() => {
    if (!uid) return
    let stopped = false
    let timer: number | undefined
    let running: Promise<boolean> | null = null
    let again = false
    let unwatch: (() => void) | undefined

    // Dữ liệu trên máy là của tài khoản khác (vd phiên cũ hết hạn): không được gộp vào tài khoản này
    if (storedRef.current.sync && storedRef.current.sync.uid !== uid) {
      storedRef.current = EMPTY_PROGRESS
      setStored(() => EMPTY_PROGRESS)
    }

    const fail = (e: unknown) => {
      if (stopped) return
      setStatus('error')
      setError(cloudErrorMessage(e))
    }
    // Cập nhật ref ngay, không đợi React vẽ lại: lượt đồng bộ kế tiếp có thể chạy liền sau đó
    const update = (fn: (cur: StoredProgress) => StoredProgress) => {
      storedRef.current = fn(storedRef.current)
      setStored(fn)
    }
    const run = (): Promise<boolean> => {
      window.clearTimeout(timer)
      timer = undefined
      if (running) {
        again = true
        return running
      }
      setStatus('syncing')
      running = (async () => {
        try {
          const doc = (await loadSdk()).userDoc(uid)
          do {
            again = false
            await syncOnce(uid, doc, () => storedRef.current, update, () => stopped)
          } while (again && !stopped)
          if (stopped) return false
          if (timer === undefined) setStatus('synced')
          setLastSync(Date.now())
          setError(null)
          return true
        } catch (e) {
          fail(e)
          return false
        } finally {
          running = null
        }
      })()
      return running
    }
    const schedule = () => {
      setStatus('syncing')
      window.clearTimeout(timer)
      timer = window.setTimeout(() => void run(), SAVE_DELAY)
    }
    // Chuyển sang app khác hoặc đóng tab: ghi luôn, đừng đợi
    const onHide = () => {
      if (document.visibilityState === 'hidden' && timer !== undefined) void run()
    }

    engine.current = { run, schedule }
    document.addEventListener('visibilitychange', onHide)
    void run()
    loadSdk().then((fb) => {
      if (!stopped) unwatch = fb.userDoc(uid).watch(() => void run(), fail)
    }, fail)
    return () => {
      stopped = true
      engine.current = null
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onHide)
      unwatch?.()
    }
  }, [uid, online, setStored])

  // Học thêm: hẹn ghi lên tài khoản
  useEffect(() => {
    if (uid && online && isDirty(stored, uid)) engine.current?.schedule()
  }, [stored, uid, online])

  const value = useMemo<CloudValue>(
    () => ({
      configured: isFirebaseConfigured,
      ready,
      user,
      status: online ? status : 'offline',
      lastSync,
      error,
      signIn: async () => {
        try {
          await (await loadSdk()).signInGoogle()
        } catch (e) {
          throw new Error(cloudErrorMessage(e), { cause: e })
        }
      },
      signOut: async (force = false) => {
        if (!force && uid && isDirty(storedRef.current, uid)) {
          const timeout = new Promise<boolean>((r) => window.setTimeout(() => r(false), SIGN_OUT_WAIT))
          const saved = navigator.onLine && (await Promise.race([engine.current?.run() ?? false, timeout]))
          if (!saved) return false
        }
        await (await loadSdk()).signOut()
        // Tiến độ còn trên tài khoản; xoá ở máy này để người dùng chung máy không bị gộp nhầm
        setStored(() => EMPTY_PROGRESS)
        setLastSync(null)
        setError(null)
        return true
      },
      syncNow: () => void engine.current?.run(),
    }),
    [ready, user, uid, online, status, lastSync, error, setStored],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react/only-export-components
export function useCloud() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useCloud phải được dùng trong CloudProvider')
  return ctx
}
