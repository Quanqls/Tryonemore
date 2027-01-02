import React, { useEffect } from 'react'
import { BookOpen, ChartNoAxesColumn, Ellipsis, Headphones, House, Languages, MessagesSquare, Moon, Puzzle, RotateCcw, Search, Sparkles, Star, Sun, Trophy } from 'lucide-react'
import { AccountButton } from '@/components/AccountMenu'
import { Backdrop } from '@/components/Backdrop'
import { Logo } from '@/components/Biscuit'
import { Credits } from '@/components/Credits'
import { Hint } from '@/components/Hint'
import { InstallButton, UpdateToast } from '@/components/Install'
import { StreakButton } from '@/components/StreakButton'
import { Bar } from '@/components/ui'
import { useAssemble } from '@/components/assemble'
import { AboutPage } from '@/features/AboutPage'
import { BadgesPage } from '@/features/BadgesPage'
import { DictationPage } from '@/features/DictationPage'
import { DashboardPage } from '@/features/DashboardPage'
import { DichPage } from '@/features/DichPage'
import { HomePage } from '@/features/HomePage'
import { LessonPage } from '@/features/LessonPage'
import { LessonsPage } from '@/features/LessonsPage'
import { PracticePage } from '@/features/PracticePage'
import { ReviewPage } from '@/features/ReviewPage'
import { ScenePage } from '@/features/ScenePage'
import { TalkPage } from '@/features/TalkPage'
import { VocabularyPage } from '@/features/VocabularyPage'
import { useHashRoute } from '@/hooks/useHashRoute'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { ProgressProvider, useProgress } from '@/hooks/useProgress'
import { useWide } from '@/hooks/useWide'
import { ShownTheme } from '@/hooks/useTheme'
import { useTilt } from '@/hooks/useTilt'
import { LESSONS } from '@/services/lessons'
import { stopSpeaking } from '@/services/speech'
import { levelFromXp } from '@/services/stats'
import type { ThemeMode } from '@/types'

/** `note` và `orb` (hành tinh của trang) hiện trong ô chú thích khi di chuột */
const TABS = [
  { id: '', label: 'Tổng quan', Icon: House, note: 'Hôm nay học gì', orb: 'sun' },
  { id: 'lessons', label: 'Giáo trình', Icon: BookOpen, note: 'Học từng bài từ A1 đến C2', orb: 'hole' },
  { id: 'talk', label: 'Giao tiếp', Icon: MessagesSquare, note: 'Tập nói tình huống thật', orb: 'venus' },
  { id: 'dictation', label: 'Nghe chép', Icon: Headphones, note: 'Nghe rồi chép lại', orb: 'earth' },
  { id: 'dich', label: 'Dịch câu', Icon: Languages, note: 'Viết câu Việt sang Anh', orb: 'mars' },
  { id: 'review', label: 'Ôn tập', Icon: RotateCcw, note: 'Ôn đúng lúc sắp quên', orb: 'jupiter' },
  { id: 'practice', label: 'Tự luyện', Icon: Puzzle, note: 'Tự chọn từ và cách luyện', orb: 'saturn' },
  { id: 'words', label: 'Tra từ', Icon: Search, note: 'Tìm tiếng Anh hoặc tiếng Việt', orb: 'uranus' },
]
/** Chỉ hiện ở thanh bên; trên điện thoại vào qua ô Cấp và logo */
const MORE = [
  { id: 'badges', label: 'Thành tích', Icon: Trophy, note: 'Huy hiệu và cấp của bạn', orb: 'neptune' },
  { id: 'about', label: 'Giới thiệu', Icon: Sparkles, note: 'Ứng dụng này có gì', orb: 'eclipse' },
]

/** Trên điện thoại thanh dưới chỉ giữ 4 mục này, còn lại nằm trong "Thêm" */
const PHONE = ['', 'lessons', 'talk', 'review']

export const App: React.FC = () => {
  useTilt()
  return (
    <ProgressProvider>
      <Backdrop />
      <Shell />
      <UpdateToast />
      <Hint />
    </ProgressProvider>
  )
}

const Shell: React.FC = () => {
  const [page = '', lessonId, step] = useHashRoute()
  const { dueIds, progress, xp } = useProgress()
  const [theme, setTheme] = useLocalStorage<ThemeMode>(
    // Khoá mới để trời đêm là mặc định, kể cả trên máy đã lưu nền sáng của giao diện cũ
    'tom_theme3',
    'dark',
  )
  // Người mới mở app thấy trang giới thiệu trước, đi đâu đó rồi thì trang chủ là Tổng quan
  const [seen, setSeen] = useLocalStorage('tom_seen', false)
  useEffect(() => {
    if (page) setSeen(true)
  }, [page, setSeen])
  // Bảng tiến trình là bầu trời sao nên cả khung app theo nền đêm
  const shownTheme = page === 'progress' ? 'dark' : theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', shownTheme)
  }, [shownTheme])
  const intro = page === 'about' || (!page && !seen && !progress.studyDays.length)
  const wide = useWide()
  useAssemble(`${page}/${lessonId ?? ''}/${step ?? ''}`, wide && !intro)
  // Rời trang thì ngừng đọc
  useEffect(() => stopSpeaking, [page, lessonId, step])

  const themeProps = { theme, onTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark') }
  if (intro) return <AboutPage {...themeProps} />

  const lesson = page === 'lessons' ? LESSONS.find((l) => l.id === lessonId) : undefined
  const level = levelFromXp(xp)
  // Bảng tiến trình mở ra từ trang chủ nên vẫn tính là đang ở Tổng quan
  const at = page === 'progress' ? '' : page
  const link = ({ id, label, Icon, note, orb }: (typeof TABS)[number]) => (
    <a key={id} className={PHONE.includes(id) ? undefined : 'far'} data-hint={label} data-hint-note={id === 'review' && dueIds.length ? `${dueIds.length} từ đến hạn` : note} data-hint-orb={orb} href={`#/${id}`} aria-current={at === id ? 'page' : undefined}>
      <span className="nav-icon"><Icon size={21} aria-hidden /></span>
      <span>{label}</span>
      {id === 'review' && dueIds.length > 0 && <b className="count" aria-label={`${dueIds.length} từ đến hạn`}>{dueIds.length}</b>}
    </a>
  )

  const rest = [...TABS.filter((t) => !PHONE.includes(t.id)), { id: 'progress', label: 'Tiến trình học', Icon: ChartNoAxesColumn }, ...MORE]

  return (
    <ShownTheme value={shownTheme}>
      <div className="shell">
        <a className="skip" href="#main">Bỏ qua tới nội dung</a>
        <nav className="side" data-theme={shownTheme} aria-label="Điều hướng chính">
          <a className="logo" href="#/about"><Logo /></a>
          <div className="nav-main">
            {TABS.map(link)}
            <button type="button" className="more-btn" popoverTarget="more-menu" aria-current={rest.some((t) => t.id === at) ? 'page' : undefined}>
              <span className="nav-icon"><Ellipsis size={21} aria-hidden /></span>
              <span>Thêm</span>
            </button>
          </div>
          <div className="nav-more">{MORE.map(link)}</div>
          <InstallButton look="side" />
          <a className="card side-level" href="#/badges">
            <p><b>Cấp {level.level}</b><span className="muted">{level.into}/{level.need} XP</span></p>
            <Bar value={level.into} max={level.need} label="XP tới cấp sau" />
          </a>
        </nav>
        <div id="more-menu" popover="auto" className="more-menu" data-theme={shownTheme} onClick={(e) => (e.target as Element).closest('a') && e.currentTarget.hidePopover()}>
          {rest.map(({ id, label, Icon }) => (
            <a key={id} href={`#/${id}`} aria-current={page === id ? 'page' : undefined}>
              <Icon size={22} aria-hidden /> {label}
            </a>
          ))}
          <button type="button" onClick={themeProps.onTheme}>
            {theme === 'dark' ? <Sun size={22} aria-hidden /> : <Moon size={22} aria-hidden />} {theme === 'dark' ? 'Nền trắng' : 'Nền tối'}
          </button>
        </div>
        <div className="content" data-theme={page === 'progress' ? 'dark' : undefined}>
          <header className="topbar" data-theme={shownTheme}>
            <a className="logo" href="#/about" aria-label="TryOneMore, giới thiệu"><Logo size={42} /></a>
            <a className="stat level" href="#/badges" aria-label={`Cấp ${level.level}`}><Star size={16} aria-hidden /> <span>Cấp </span>{level.level}</a>
            <StreakButton />
            <a className="round find" href="#/words" aria-label="Tra từ" aria-current={page === 'words' ? 'page' : undefined}><Search size={20} /></a>
            <button type="button" className="round theme" onClick={themeProps.onTheme} aria-label={theme === 'dark' ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'}>
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <AccountButton {...themeProps} />
          </header>
          <main className="page" id="main">
            {lesson ? (
              <LessonPage key={lesson.id} lesson={lesson} step={step} />
            ) : page === 'lessons' ? (
              <LessonsPage />
            ) : page === 'review' ? (
              <ReviewPage />
            ) : page === 'talk' ? (
              lessonId ? <ScenePage key={lessonId} id={lessonId} /> : <TalkPage />
            ) : page === 'dictation' ? (
              <DictationPage id={lessonId} />
            ) : page === 'dich' ? (
              <DichPage id={lessonId} />
            ) : page === 'practice' ? (
              <PracticePage />
            ) : page === 'words' ? (
              <VocabularyPage key={lessonId ?? 'all'} level={lessonId} />
            ) : page === 'badges' ? (
              <BadgesPage />
            ) : page === 'progress' ? (
              <DashboardPage />
            ) : (
              <HomePage />
            )}
          </main>
          <Credits />
        </div>
      </div>
    </ShownTheme>
  )
}
