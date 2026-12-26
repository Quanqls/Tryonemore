import React, { useEffect } from 'react'
import { BookOpen, House, Moon, RotateCcw, Search, Sun } from 'lucide-react'
import { AccountButton } from '@/components/AccountMenu'
import { BackupLinks } from '@/components/BackupLinks'
import { HomePage } from '@/features/HomePage'
import { LessonPage } from '@/features/LessonPage'
import { LessonsPage } from '@/features/LessonsPage'
import { ReviewPage } from '@/features/ReviewPage'
import { VocabularyPage } from '@/features/VocabularyPage'
import { useCloud } from '@/hooks/useCloud'
import { useHashRoute } from '@/hooks/useHashRoute'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { ProgressProvider, useProgress } from '@/hooks/useProgress'
import { LESSONS } from '@/services/lessons'
import { stopSpeaking } from '@/services/speech'
import type { ThemeMode } from '@/types'

const TABS = [
  { id: '', label: 'Hôm nay', Icon: House },
  { id: 'lessons', label: 'Bài học', Icon: BookOpen },
  { id: 'review', label: 'Ôn tập', Icon: RotateCcw },
  { id: 'words', label: 'Từ vựng', Icon: Search },
]

export const App: React.FC = () => (
  <ProgressProvider>
    <Shell />
  </ProgressProvider>
)

const Shell: React.FC = () => {
  const [page = '', lessonId, step] = useHashRoute()
  const { dueIds } = useProgress()
  const { user } = useCloud()
  const [theme, setTheme] = useLocalStorage<ThemeMode>(
    'tom_theme',
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
  )
  useEffect(() => document.documentElement.setAttribute('data-theme', theme), [theme])
  // Rời trang thì ngừng đọc
  useEffect(() => stopSpeaking, [page, lessonId, step])

  const lesson = page === 'lessons' ? LESSONS.find((l) => l.id === lessonId) : undefined

  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <a className="logo" href="#/">
            Try<span>One</span>More
          </a>
          <nav className="tabs" aria-label="Điều hướng chính">
            {TABS.map(({ id, label, Icon }) => (
              <a key={id} href={`#/${id}`} aria-current={page === id ? 'page' : undefined}>
                <Icon size={20} aria-hidden />
                <span>{label}</span>
                {id === 'review' && dueIds.length > 0 && <b className="count">{dueIds.length}</b>}
              </a>
            ))}
          </nav>
          <div className="topbar-end">
            <AccountButton />
            <button
              className="icon-btn"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </div>
      </header>
      <main className="page">
        {lesson ? (
          <LessonPage key={lesson.id} lesson={lesson} step={step} />
        ) : page === 'lessons' ? (
          <LessonsPage />
        ) : page === 'review' ? (
          <ReviewPage />
        ) : page === 'words' ? (
          <VocabularyPage />
        ) : (
          <HomePage />
        )}
      </main>
      <footer className="footer">
        <span>{user ? 'Tiến độ được lưu vào tài khoản của bạn.' : 'Tiến độ được lưu trong trình duyệt này.'}</span>
        <BackupLinks />
        <span className="credits">
          Cấp độ từ vựng: <a href="http://www.cefr-j.org/download.html">CEFR-J Wordlist 1.5</a> (Yukio Tono, TUFS). Phiên âm:{' '}
          <a href="https://github.com/cmusphinx/cmudict">CMUdict</a> (Carnegie Mellon University).
        </span>
      </footer>
    </>
  )
}
