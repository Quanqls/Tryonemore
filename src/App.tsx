import React, { useEffect } from 'react'
import { BookOpen, Flame, House, Moon, Puzzle, RotateCcw, Search, Sparkles, Star, Sun, Trophy } from 'lucide-react'
import { AccountButton } from '@/components/AccountMenu'
import { Logo } from '@/components/Biscuit'
import { Credits } from '@/components/Credits'
import { Bar } from '@/components/ui'
import { AboutPage } from '@/features/AboutPage'
import { BadgesPage } from '@/features/BadgesPage'
import { HomePage } from '@/features/HomePage'
import { LessonPage } from '@/features/LessonPage'
import { LessonsPage } from '@/features/LessonsPage'
import { PracticePage } from '@/features/PracticePage'
import { ReviewPage } from '@/features/ReviewPage'
import { VocabularyPage } from '@/features/VocabularyPage'
import { useHashRoute } from '@/hooks/useHashRoute'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { ProgressProvider, useProgress } from '@/hooks/useProgress'
import { LESSONS } from '@/services/lessons'
import { stopSpeaking } from '@/services/speech'
import { levelFromXp } from '@/services/stats'
import type { ThemeMode } from '@/types'

const TABS = [
  { id: '', label: 'Tổng quan', Icon: House },
  { id: 'lessons', label: 'Giáo trình', Icon: BookOpen },
  { id: 'review', label: 'Ôn tập', Icon: RotateCcw },
  { id: 'practice', label: 'Tự luyện', Icon: Puzzle },
  { id: 'words', label: 'Tra từ', Icon: Search },
]
/** Chỉ hiện ở thanh bên; trên điện thoại vào qua ô Cấp và logo */
const MORE = [
  { id: 'badges', label: 'Thành tích', Icon: Trophy },
  { id: 'about', label: 'Giới thiệu', Icon: Sparkles },
]

export const App: React.FC = () => (
  <ProgressProvider>
    <Shell />
  </ProgressProvider>
)

const Shell: React.FC = () => {
  const [page = '', lessonId, step] = useHashRoute()
  const { dueIds, progress, streak, xp } = useProgress()
  const [theme, setTheme] = useLocalStorage<ThemeMode>(
    'tom_theme',
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
  )
  // Người mới mở app thấy trang giới thiệu trước, đi đâu đó rồi thì trang chủ là Tổng quan
  const [seen, setSeen] = useLocalStorage('tom_seen', false)
  useEffect(() => {
    if (page) setSeen(true)
  }, [page, setSeen])
  useEffect(() => document.documentElement.setAttribute('data-theme', theme), [theme])
  // Rời trang thì ngừng đọc
  useEffect(() => stopSpeaking, [page, lessonId, step])

  const themeProps = { theme, onTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark') }
  if (page === 'about' || (!page && !seen && !progress.studyDays.length)) return <AboutPage {...themeProps} />

  const lesson = page === 'lessons' ? LESSONS.find((l) => l.id === lessonId) : undefined
  const level = levelFromXp(xp)
  const link = ({ id, label, Icon }: (typeof TABS)[number]) => (
    <a key={id} href={`#/${id}`} aria-current={page === id ? 'page' : undefined}>
      <span className="nav-icon"><Icon size={21} aria-hidden /></span>
      <span>{label}</span>
      {id === 'review' && dueIds.length > 0 && <b className="count" aria-label={`${dueIds.length} từ đến hạn`}>{dueIds.length}</b>}
    </a>
  )

  return (
    <div className="shell">
      <nav className="side" aria-label="Điều hướng chính">
        <a className="logo" href="#/about"><Logo /></a>
        <div className="nav-main">{TABS.map(link)}</div>
        <div className="nav-more">{MORE.map(link)}</div>
        <a className="card side-level" href="#/badges">
          <p><b>Cấp {level.level}</b><span className="muted">{level.into}/{level.need} XP</span></p>
          <Bar value={level.into} max={level.need} tone="yellow" label="XP tới cấp sau" />
        </a>
      </nav>
      <div className="content">
        <header className="topbar">
          <a className="logo" href="#/about" aria-label="TryOneMore, giới thiệu"><Logo size={42} /></a>
          <a className="stat level" href="#/badges"><Star size={16} aria-hidden /> Cấp {level.level}</a>
          <span className="stat streak" aria-label={`Chuỗi ${streak} ngày`}><Flame size={18} aria-hidden /> {streak}<span> ngày</span></span>
          <button type="button" className="round theme" onClick={themeProps.onTheme} aria-label={theme === 'dark' ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}>
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <AccountButton {...themeProps} />
        </header>
        <main className="page">
          {lesson ? (
            <LessonPage key={lesson.id} lesson={lesson} step={step} />
          ) : page === 'lessons' ? (
            <LessonsPage />
          ) : page === 'review' ? (
            <ReviewPage />
          ) : page === 'practice' ? (
            <PracticePage />
          ) : page === 'words' ? (
            <VocabularyPage />
          ) : page === 'badges' ? (
            <BadgesPage />
          ) : (
            <HomePage />
          )}
        </main>
        <Credits />
      </div>
    </div>
  )
}
