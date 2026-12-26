import React, { useRef, useState } from 'react'
import { useProgress } from '@/hooks/useProgress'
import { parseBackup } from '@/services/progress'
import { dayKey } from '@/services/srs'

/** Tải tiến độ về file / khôi phục từ file (chưa có đăng nhập nên đây là cách chuyển máy) */
export const BackupLinks: React.FC = () => {
  const { progress, replace } = useProgress()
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
    const p = parseBackup(await file.text())
    if (!p) return setMsg('File này không phải bản sao lưu của TryOneMore.')
    if (!window.confirm('Khôi phục sẽ thay toàn bộ tiến độ hiện có trên máy này. Tiếp tục?')) return
    replace(p)
    setMsg('Đã khôi phục tiến độ.')
  }

  return (
    <span className="backup">
      <button className="link" onClick={save}>Tải bản sao lưu</button>
      <button className="link" onClick={() => input.current?.click()}>Khôi phục từ file</button>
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
      <span role="status">{msg}</span>
    </span>
  )
}
