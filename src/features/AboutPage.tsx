import React from 'react'
import { ArrowRight, BookOpen, FileText, Flame, GraduationCap, Headphones, PencilLine, Puzzle } from 'lucide-react'
import { AccountButton, type ThemeProps } from '@/components/AccountMenu'
import { Biscuit, Logo } from '@/components/Biscuit'
import { LinkButton } from '@/components/Button'
import { Credits } from '@/components/Credits'
import { IconTile, Pill, WordPicture } from '@/components/ui'
import { useLevel } from '@/hooks/useLevel'
import { useProgress } from '@/hooks/useProgress'
import { LESSONS, LEVELS, WORDS, nextLesson, wordById } from '@/services/lessons'

const PARTS = [
  { Icon: BookOpen, tone: 'sky', title: 'Học từ bằng hình', text: '10 đến 16 từ, có phiên âm, câu ví dụ và mẹo tránh lỗi người Việt hay mắc.' },
  { Icon: GraduationCap, tone: 'yellow', title: 'Ngữ pháp ngắn gọn', text: 'Một hai mẫu câu mỗi bài, giải thích bằng tiếng Việt, có ví dụ để nghe.' },
  { Icon: Puzzle, tone: 'coral', title: 'Luyện cho nhớ', text: 'Lật thẻ, chọn hình, nghe rồi gõ từ. Mỗi cách khó hơn một chút.' },
  { Icon: PencilLine, tone: 'green', title: 'Viết câu, chấm ngay', text: 'Ghép câu, dịch câu. Sai chỗ nào tô đúng chỗ đó.' },
  { Icon: FileText, tone: 'purple', title: 'Đọc hội thoại', text: 'Bài đọc ngắn dùng lại từ vừa học, bấm vào câu là thấy nghĩa.' },
  { Icon: Headphones, tone: 'sky', title: 'Nghe và chép', text: 'Nghe từng câu, chép lại, được nghe chậm khi khó.' },
] as const

const SAMPLE = wordById('a1-bread') ?? WORDS[0]

/** Trang giới thiệu, cũng là trang đầu tiên người mới nhìn thấy */
export const AboutPage: React.FC<ThemeProps> = (theme) => {
  const { get, progress } = useProgress()
  const [level] = useLevel()
  const lesson = nextLesson(level, get) ?? LESSONS[0]
  const isNew = !progress.studyDays.length
  const cta = { href: isNew ? `#/lessons/${lesson.id}` : '#/', label: isNew ? 'Học bài đầu tiên' : 'Vào học tiếp' }
  const stats: [string, string][] = [
    [WORDS.length.toLocaleString('vi-VN'), `từ ${LEVELS.map((v) => v.level).join(' và ')}, có phiên âm`],
    [`${LESSONS.length}`, 'bài học theo chủ đề'],
    ['6', 'bước trong mỗi bài'],
    ['0 đ', 'và không có quảng cáo'],
  ]
  return (
    <div className="about">
      <header>
        <a className="logo" href="#/"><Logo size={46} /></a>
        <AccountButton {...theme} text />
      </header>
      <main>
        <section className="about-hero">
          <div>
            <Pill tone="green">Miễn phí, không cần đăng ký</Pill>
            <h1>Thêm một từ nữa, <em>mỗi ngày</em></h1>
            <p className="muted">Tiếng Anh {LEVELS.map((v) => v.level).join(', ')} cho người Việt. Học bằng hình, nghe giọng Mỹ, viết câu được chấm ngay. Biscuit nhắc bạn ôn đúng lúc sắp quên.</p>
            <div className="row">
              <LinkButton big href={cta.href}>{cta.label} <ArrowRight size={18} aria-hidden /></LinkButton>
              <LinkButton big variant="outline" href="#/lessons">Xem lộ trình</LinkButton>
            </div>
          </div>
          <div className="about-dog">
            <Biscuit size={320} label="Biscuit, chú corgi quàng khăn xanh, đang vẫy chào" />
            <div className="about-card"><WordPicture word={SAMPLE} eager /><b lang="en">{SAMPLE.en}</b><span className="ipa">/{SAMPLE.ipa}/ · {SAMPLE.vi}</span></div>
            <span className="about-streak"><Flame size={20} aria-hidden /> Học đều mỗi ngày</span>
          </div>
        </section>
        <section className="about-stats"><ul>{stats.map(([n, t]) => <li key={t}><b>{n}</b>{t}</li>)}</ul></section>
        <section className="about-parts">
          <h2>Một bài học gồm những gì?</h2>
          <ul>{PARTS.map(({ Icon, tone, title, text }) => <li key={title} className="card"><IconTile tone={tone} size={58}><Icon size={28} /></IconTile><h3>{title}</h3><p className="muted">{text}</p></li>)}</ul>
        </section>
        <section className="about-review">
          <div>
            <Biscuit mood="think" size={210} />
            <div><h2>Sắp quên thì ôn, còn nhớ thì thôi</h2><p>Đúng một lần thì mai hỏi lại. Đúng nữa thì 3, 7, 14, 30 rồi 60 ngày. Sai thì ôn lại ngay hôm nay.</p></div>
          </div>
        </section>
        <section className="about-end">
          <Biscuit mood="happy" size={150} />
          <h2>Sẵn sàng chưa?</h2>
          <LinkButton big href={cta.href}>{isNew ? 'Bắt đầu với Biscuit' : cta.label} <ArrowRight size={18} aria-hidden /></LinkButton>
        </section>
      </main>
      <Credits />
    </div>
  )
}
