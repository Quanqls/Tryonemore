import React, { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Cloud, CloudOff, LogOut, Moon, RefreshCw, Sun, Volume2, VolumeX, X } from 'lucide-react'
import cs2Icon from '@/assets/cs2-icon.jpg'
import { BackupLinks } from '@/components/BackupLinks'
import { Biscuit } from '@/components/Biscuit'
import { Button } from '@/components/Button'
import { InstallButton } from '@/components/Install'
import { useCloud, type SyncStatus } from '@/hooks/useCloud'
import { useProgress } from '@/hooks/useProgress'
import { LESSONS, WORDS, lessonStats } from '@/services/lessons'
import type { CloudUser } from '@/services/firebase'
import { isSoundOn, setSoundOn } from '@/services/sound'
import { isLearned } from '@/services/srs'
import type { ThemeMode } from '@/types'

export interface ThemeProps {
  theme: ThemeMode
  onTheme: () => void
}

const STATUS: Record<SyncStatus, { label: string; Icon: typeof Cloud }> = {
  syncing: { label: 'Đang đồng bộ…', Icon: RefreshCw },
  synced: { label: 'Đã đồng bộ', Icon: Cloud },
  offline: { label: 'Mất mạng, sẽ đồng bộ khi có mạng lại', Icon: CloudOff },
  error: { label: 'Chưa đồng bộ được', Icon: AlertTriangle },
}

/** Nút tài khoản và cài đặt trên thanh đầu trang */
export const AccountButton: React.FC<ThemeProps & { text?: boolean }> = ({ theme, onTheme, text }) => {
  const { configured, ready, user, status } = useCloud()
  const [open, setOpen] = useState(false)

  return (
    <>
      {user ? (
        <button type="button" className="round account" onClick={() => setOpen(true)} aria-label={`Tài khoản, ${STATUS[status].label}`}>
          <Avatar user={user} />
          <span className={`account-dot ${status}`} />
        </button>
      ) : configured ? (
        <button type="button" className={text ? 'btn btn-outline' : 'signin'} onClick={() => setOpen(true)} disabled={!ready}>
          Đăng nhập
        </button>
      ) : (
        <button type="button" className="round account-default" onClick={() => setOpen(true)} aria-label="Cài đặt và sao lưu">
          <img className="avatar" src={cs2Icon} alt="" />
        </button>
      )}
      {open && <AccountDialog theme={theme} onTheme={onTheme} onClose={() => setOpen(false)} />}
    </>
  )
}

const Avatar: React.FC<{ user: CloudUser }> = ({ user }) => {
  const [broken, setBroken] = useState(false)
  return user.photo && !broken ? (
    <img className="avatar" src={user.photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
  ) : (
    <span className="avatar">{(user.name || user.email || '?').trim().charAt(0).toUpperCase()}</span>
  )
}

const AccountDialog: React.FC<ThemeProps & { onClose: () => void }> = ({ theme, onTheme, onClose }) => {
  const ref = useRef<HTMLDialogElement>(null)
  const { configured, user } = useCloud()
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])
  const close = () => ref.current?.close()

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="account-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && close()}
    >
      <div className="dialog-in">
        <div className="dialog-head">
          <h2 id="account-title">{user ? 'Tài khoản' : configured ? 'Lưu tiến độ học' : 'Cài đặt'}</h2>
          <button type="button" className="round" onClick={close} aria-label="Đóng">
            <X size={20} />
          </button>
        </div>
        {user ? <SignedIn user={user} /> : configured && <SignIn onDone={close} />}
        <Settings theme={theme} onTheme={onTheme} />
        <BackupLinks />
        {user && <SignOut onDone={close} />}
      </div>
    </dialog>
  )
}

const Settings: React.FC<ThemeProps> = ({ theme, onTheme }) => {
  const [sound, setSound] = useState(isSoundOn)
  return (
    <div className="tools">
      <button type="button" onClick={onTheme}>
        {theme === 'dark' ? <Sun size={22} aria-hidden /> : <Moon size={22} aria-hidden />} {theme === 'dark' ? 'Nền sáng' : 'Nền tối'}
      </button>
      <button
        type="button"
        onClick={() => {
          setSoundOn(!sound)
          setSound(!sound)
        }}
      >
        {sound ? <Volume2 size={22} aria-hidden /> : <VolumeX size={22} aria-hidden />} {sound ? 'Tắt tiếng đúng sai' : 'Bật tiếng đúng sai'}
      </button>
      <InstallButton look="tool" />
    </div>
  )
}

const SignIn: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const { signIn } = useCloud()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const go = async () => {
    setBusy(true)
    setError('')
    try {
      await signIn()
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setBusy(false)
    }
  }

  return (
    <>
      <div className="dialog-dog"><Biscuit size={120} /></div>
      <p>Đăng nhập để học tiếp trên máy khác. Những gì bạn đã học trên máy này sẽ được gộp vào tài khoản.</p>
      <Button variant="outline" big full onClick={() => void go()} disabled={busy}>
        <GoogleIcon /> {busy ? 'Đang đăng nhập…' : 'Đăng nhập với Google'}
      </Button>
      {error && <p className="error-text" role="alert">{error}</p>}
    </>
  )
}

const SignedIn: React.FC<{ user: CloudUser }> = ({ user }) => {
  const { status, lastSync, error, syncNow } = useCloud()
  const { label, Icon } = STATUS[status]
  const { get, progress } = useProgress()
  const totals: [number, string][] = [
    [WORDS.filter((w) => isLearned(get(w.id))).length, 'từ'],
    [LESSONS.filter((l) => lessonStats(l, get).done).length, 'bài xong'],
    [progress.studyDays.length, 'ngày học'],
  ]

  return (
    <>
      <div className="row profile">
        <Avatar user={user} />
        <div className="grow">
          {user.name && <b>{user.name}</b>}
          <div className="muted">{user.email}</div>
        </div>
      </div>
      <p className={`row sync ${status}`} role="status">
        <Icon size={18} aria-hidden />
        <span>
          {label}
          {status === 'synced' && lastSync && ` lúc ${new Date(lastSync).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`}
        </span>
      </p>
      <ul className="totals">{totals.map(([n, name]) => <li key={name}><b>{n}</b>{name}</li>)}</ul>
      {status === 'error' && (
        <>
          <p className="error-text">{error}</p>
          <button className="link" onClick={syncNow}>Thử lại</button>
        </>
      )}
    </>
  )
}

/** Nút đăng xuất ở cuối hộp thoại, hỏi lại trước khi xoá tiến độ khỏi máy này */
const SignOut: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const { signOut } = useCloud()
  const [step, setStep] = useState<'idle' | 'confirm' | 'busy' | 'unsaved'>('idle')
  const [outError, setOutError] = useState('')

  const leave = async (force: boolean) => {
    setStep('busy')
    setOutError('')
    try {
      if (await signOut(force)) onDone()
      else setStep('unsaved')
    } catch {
      setOutError('Chưa đăng xuất được. Hãy thử lại.')
      setStep('idle')
    }
  }

  if (step === 'confirm' || step === 'unsaved')
    return (
      <div className="confirm" role="alert">
        <p>
          {step === 'confirm'
            ? 'Tiến độ vẫn còn trên tài khoản và sẽ được xoá khỏi máy này.'
            : 'Phần vừa học chưa lên được tài khoản. Đăng xuất bây giờ thì phần đó sẽ mất.'}
        </p>
        <div className="row">
          <Button variant="outline" onClick={() => setStep('idle')}>Ở lại</Button>
          <Button variant="coral" onClick={() => void leave(step === 'unsaved')}>{step === 'confirm' ? 'Đăng xuất' : 'Vẫn đăng xuất'}</Button>
        </div>
      </div>
    )
  return (
    <>
      <button type="button" className="sign-out" onClick={() => setStep('confirm')} disabled={step === 'busy'}>
        <LogOut size={20} aria-hidden /> {step === 'busy' ? 'Đang đăng xuất…' : 'Đăng xuất'}
      </button>
      {outError && <p className="error-text" role="alert">{outError}</p>}
    </>
  )
}

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
)
