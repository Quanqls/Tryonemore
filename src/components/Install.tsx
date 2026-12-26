import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Download, RefreshCw, Share, SquarePlus, X } from 'lucide-react'
import { Biscuit } from '@/components/Biscuit'
import { Button } from '@/components/Button'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { installMode, promptInstall, subscribeInstall } from '@/services/install'
import { applyUpdate, isUpdateReady, subscribeUpdate } from '@/services/update'

/** Nút Cài app; tự ẩn khi đã cài hoặc trình duyệt không cho cài */
export const InstallButton: React.FC<{ look?: 'side' | 'button' | 'tool' }> = ({ look = 'button' }) => {
  const mode = useSyncExternalStore(subscribeInstall, installMode)
  const [help, setHelp] = useState(false)
  if (!mode) return null
  const go = () => (mode === 'prompt' ? void promptInstall() : setHelp(true))
  return (
    <>
      {look === 'button' ? (
        <Button variant="yellow" onClick={go}><Download size={18} aria-hidden /> Cài app</Button>
      ) : (
        <button type="button" className={look === 'side' ? 'side-install' : undefined} onClick={go}><Download size={21} aria-hidden /> Cài app</button>
      )}
      {help && <IosHelp onClose={() => setHelp(false)} />}
    </>
  )
}

const IosHelp: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal()
  }, [])
  const close = () => ref.current?.close()
  return (
    <dialog ref={ref} className="dialog" aria-labelledby="ios-title" onClose={onClose} onClick={(e) => e.target === ref.current && close()}>
      <div className="dialog-in">
        <div className="dialog-head">
          <h2 id="ios-title">Cài lên iPhone, iPad</h2>
          <button type="button" className="round" onClick={close} aria-label="Đóng"><X size={20} /></button>
        </div>
        <ol className="ios-steps">
          <li><Share size={24} aria-hidden /><span>Bấm nút <b>Chia sẻ</b> trên thanh của Safari</span></li>
          <li><SquarePlus size={24} aria-hidden /><span>Kéo xuống, chọn <b>Thêm vào MH chính</b>, rồi bấm <b>Thêm</b></span></li>
        </ol>
        <p className="muted">App đã cài có chỗ lưu riêng trên iPhone. Đăng nhập Google trước để giữ tiến độ đang có.</p>
      </div>
    </dialog>
  )
}

/** Lời mời cài app ở Tổng quan, đóng rồi thì thôi */
export const InstallCard: React.FC = () => {
  const mode = useSyncExternalStore(subscribeInstall, installMode)
  const [hidden, setHidden] = useLocalStorage('tom_install_hidden', false)
  if (!mode || hidden) return null
  return (
    <section className="install-card">
      <Biscuit mood="happy" size={72} />
      <p className="grow"><b>Cài TryOneMore lên máy</b><span className="muted">Mở nhanh như app thường, mất mạng vẫn học được.</span></p>
      <InstallButton />
      <button type="button" className="round" onClick={() => setHidden(true)} aria-label="Ẩn lời mời cài app"><X size={18} /></button>
    </section>
  )
}

export const UpdateToast: React.FC = () =>
  useSyncExternalStore(subscribeUpdate, isUpdateReady) ? (
    <div className="toast" role="status">
      <span>Có bản mới</span>
      <button type="button" onClick={applyUpdate}><RefreshCw size={16} aria-hidden /> Cập nhật</button>
    </div>
  ) : null
