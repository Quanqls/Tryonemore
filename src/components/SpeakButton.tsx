import React from 'react'
import { Volume2 } from 'lucide-react'
import { canSpeak, speak } from '@/services/speech'

/** solid: nút xanh đậm cho từ đang học; mặc định: nút nhạt trong danh sách */
export const SpeakButton: React.FC<{ text: string; solid?: boolean }> = ({ text, solid }) =>
  canSpeak ? (
    <button type="button" className={`round speak ${solid ? 'solid' : ''}`} onClick={() => speak(text)} aria-label={`Nghe: ${text}`}>
      <Volume2 size={solid ? 22 : 20} />
    </button>
  ) : null
