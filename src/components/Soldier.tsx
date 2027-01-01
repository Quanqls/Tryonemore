import React from 'react'
import { Biscuit, type Mood } from '@/components/Biscuit'

// Hình lính đã tách nền; chưa có tệp thì dùng linh vật cũ
const [art] = Object.values(import.meta.glob<string>('../assets/soldier.webp', { eager: true, query: '?url', import: 'default' }))

/** Nhân vật cầm súng ở thẻ bài học trên trang chủ, nhô ra khỏi thẻ và nghiêng theo con trỏ */
export const Soldier: React.FC<{ mood: Mood }> = ({ mood }) =>
  art ? <img className="soldier" src={art} alt="" /> : <Biscuit mood={mood} size={156} />
