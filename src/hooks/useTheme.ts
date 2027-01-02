import { createContext, useContext } from 'react'
import type { ThemeMode } from '@/types'

/** Bảng màu đang hiện của khung app; trang giới thiệu và bảng tiến trình luôn là nền tối */
export const ShownTheme = createContext<ThemeMode>('dark')
export const useLight = () => useContext(ShownTheme) === 'light'
