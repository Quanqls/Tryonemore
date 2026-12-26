import React, { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { useCloud } from '@/hooks/useCloud'
import { useProgress } from '@/hooks/useProgress'
import { readProgress } from '@/services/progress'
import { dayKey } from '@/services/srs'

/** Tải tiến độ về file / khôi phục từ file (chuyển máy mà không cần đăng nhập) */
export const BackupLinks: React.FC = () => {
  const { progress, replace } = useProgress()
  const { user } = useCloud()
  const input = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')

  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(progress)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `tryonemore-${dayKey()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const load = async (file: File) => {
    const p = readProgress(await file.text())
    if (!p) return setMsg('File này không phải bản sao lưu của TryOneMore.')
    if (!window.confirm(`Khôi phục sẽ thay toàn bộ tiến độ hiện có ${user ? 'trên tài khoản và mọi máy đang đăng nhập' : 'trên máy này'}. Tiếp tục?`)) return
    replace(p)
    setMsg('Đã khôi phục tiến độ.')
  }

  return (
    <div>
      <p className="label muted">Sao lưu ra file</p>
      <div className="tools">
        <button type="button" onClick={save}><Download size={22} aria-hidden /> Tải bản sao lưu</button>
        <button type="button" onClick={() => input.current?.click()}><Upload size={22} aria-hidden /> Khôi phục</button>
      </div>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) void load(f)
        }}
      />
      <p role="status">{msg}</p>
    </div>
  )
}
