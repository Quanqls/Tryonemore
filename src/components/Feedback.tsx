import React, { useEffect, useRef } from 'react'
import { ArrowRight } from 'lucide-react'
import { Biscuit } from '@/components/Biscuit'
import { Button } from '@/components/Button'

/** Thanh chấm điểm ở đáy màn hình. Tự chuyển focus vào nút Tiếp để Enter đi tiếp được ngay. */
export const Feedback: React.FC<{ ok: boolean; title: string; children: React.ReactNode; onNext: () => void }> = ({ ok, title, children, onNext }) => {
  const next = useRef<HTMLButtonElement>(null)
  useEffect(() => next.current?.focus(), [])
  return (
    <div className={`verdict ${ok ? 'ok' : 'bad'}`}>
      <div className="verdict-in">
        <Biscuit mood={ok ? 'happy' : 'oops'} size={76} />
        <div className="grow" role="status">
          <strong>{title}</strong>
          {children}
        </div>
        <Button ref={next} variant={ok ? 'green' : 'coral'} big onClick={onNext}>
          Tiếp <ArrowRight size={18} aria-hidden />
        </Button>
      </div>
    </div>
  )
}
