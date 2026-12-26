import React from 'react'
import { Volume2 } from 'lucide-react'
import { canSpeak, speak } from '@/services/speech'

export const SpeakButton: React.FC<{ text: string; size?: number }> = ({ text, size = 20 }) =>
  canSpeak ? (
    <button type="button" className="icon-btn speak" onClick={() => speak(text)} aria-label={`Nghe: ${text}`}>
      <Volume2 size={size} />
    </button>
  ) : null
