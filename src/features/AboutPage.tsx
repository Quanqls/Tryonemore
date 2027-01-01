import React from 'react'
import warArt from '@/assets/war.webp'
import { ArrowRight, BookOpen, FileText, Flame, GraduationCap, Headphones, MapPin, Mic, PencilLine, Puzzle } from 'lucide-react'
import { AccountButton, type ThemeProps } from '@/components/AccountMenu'
import { Biscuit, Logo } from '@/components/Biscuit'
import { LinkButton } from '@/components/Button'
import { Credits } from '@/components/Credits'
import { GunMascot } from '@/components/GunMascot'
import { NightScene } from '@/components/NightScene'
import { InstallButton } from '@/components/Install'
import { PLACES } from '@/components/places'
import { Pill } from '@/components/ui'
import { useLevel } from '@/hooks/useLevel'
import { useProgress } from '@/hooks/useProgress'
import { SCENES } from '@/services/scenes'
import { LESSONS, LEVELS, WORDS, nextLesson } from '@/services/lessons'

const PARTS = [
  { Icon: BookOpen, title: 'Học từ bằng hình', text: '10 đến 16 từ, có phiên âm, câu ví dụ và mẹo tránh lỗi người Việt hay mắc.' },
  { Icon: GraduationCap, title: 'Ngữ pháp ngắn gọn', text: 'Một hai mẫu câu mỗi bài, giải thích bằng tiếng Việt, có ví dụ để nghe.' },
  { Icon: Puzzle, title: 'Luyện cho nhớ', text: 'Lật thẻ, chọn hình, nghe rồi gõ từ. Mỗi cách khó hơn một chút.' },
  { Icon: PencilLine, title: 'Viết câu, chấm ngay', text: 'Ghép câu, dịch câu. Sai chỗ nào tô đúng chỗ đó.' },
  { Icon: FileText, title: 'Đọc hội thoại', text: 'Bài đọc ngắn dùng lại từ vừa học, bấm vào câu là thấy nghĩa.' },
  { Icon: Headphones, title: 'Nghe và chép', text: 'Nghe từng câu, chép lại, được nghe chậm khi khó.' },
] as const

/** Tách câu thành từng chữ để CSS cho bật lên lần lượt */
const PopWords: React.FC<{ text: string; from?: number }> = ({ text, from = 0 }) =>
  text.split(' ').map((w, i) => (
    <React.Fragment key={i}>{i > 0 && ' '}<span className="pop-word" style={{ '--i': from + i } as React.CSSProperties}>{w}</span></React.Fragment>
  ))

/** Bàn phím nhảy tới nút nằm trong tấm đang bị tấm khác đè: cuộn về đúng tấm đó */
const showPanel = (e: React.FocusEvent<HTMLElement>) => {
  const panel = (e.target as Element).closest<HTMLElement>('main > section')
  if (!panel || !e.target.matches(':focus-visible') || getComputedStyle(panel).position !== 'sticky') return
  const all = [...e.currentTarget.children] as HTMLElement[]
  const top = all.slice(0, all.indexOf(panel)).reduce((sum, s) => sum + s.offsetHeight, 0)
  if (Math.abs(window.scrollY - top) > 40) window.scrollTo({ top })
}

/** Trang giới thiệu, cũng là trang đầu tiên người mới nhìn thấy */
export const AboutPage: React.FC<ThemeProps> = (theme) => {
  const { get, progress } = useProgress()
  const [level] = useLevel()
  const lesson = nextLesson(level, get) ?? LESSONS[0]
  const isNew = !progress.studyDays.length
  const cta = { href: isNew ? `#/lessons/${lesson.id}` : '#/', label: isNew ? 'Học bài đầu tiên' : 'Vào học tiếp' }
  const stats: [string, string][] = [
    [WORDS.length.toLocaleString('vi-VN'), `từ ${LEVELS[0].level} đến ${LEVELS[LEVELS.length - 1].level}, có phiên âm`],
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
      <main onFocus={showPanel}>
        <section className="ak-scroll">
          <div className="ak-stage">
          <NightScene />
          <GunMascot />
          <div className="about-hero">
            <Pill tone="green">Miễn phí, không cần đăng ký</Pill>
            <h1><PopWords text="Thêm một từ nữa," /> <em><PopWords text="mỗi ngày" from={4} /></em></h1>
            <p className="muted">Tiếng Anh {LEVELS.map((v) => v.level).join(', ')} cho người Việt. Học bằng hình, nghe giọng Mỹ, tập nói trong tình huống thật. Cam nhắc bạn ôn đúng lúc sắp quên.</p>
            <div className="row">
              <LinkButton big href={cta.href}>{cta.label} <ArrowRight size={18} aria-hidden /></LinkButton>
              <LinkButton big variant="outline" href="#/lessons">Xem lộ trình</LinkButton>
            </div>
            <div className="row about-extra">
              <div className="about-card"><img src={warArt} width={120} height={90} alt="" /><span><b lang="en">war</b><span className="ipa">/wɔr/ · chiến tranh</span></span></div>
              <span className="about-streak"><Flame size={20} aria-hidden /> Học đều mỗi ngày</span>
            </div>
          </div>
          </div>
        </section>
        <section className="about-stats"><ul>{stats.map(([n, t]) => <li key={t}><b>{n}</b>{t}</li>)}</ul></section>
        <section className="about-parts">
          <h2>Một bài học gồm những gì?</h2>
          <ul>
            {PARTS.map(({ Icon, title, text }, i) => (
              <li key={title}>
                <img src={PLACES[i].src} alt={PLACES[i].name} width={800} height={560} loading="lazy" decoding="async" />
                <span className="place"><MapPin size={14} aria-hidden /> {PLACES[i].name}</span>
                <h3><Icon size={24} aria-hidden /> {title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
          <p className="photo-by">
            Ảnh từ Wikimedia Commons, giấy phép <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.vi">CC BY-SA 4.0</a>, đã cắt và nén:{' '}
            {PLACES.map((p, i) => <React.Fragment key={p.name}>{i > 0 && ', '}<a href={p.page}>{p.name}</a> ({p.by})</React.Fragment>)}.
          </p>
        </section>
        <section className="about-talk">
          <div>
            <div>
              <h2>Học để nói được</h2>
              <p>{SCENES.length} tình huống thật: gọi đồ uống, hỏi đường, khám bệnh, phỏng vấn… Cam đóng vai người đối diện, bạn bấm mic trả lời, sai từ nào tô đúng từ đó.</p>
              <LinkButton variant="yellow" big href="#/talk"><Mic size={20} aria-hidden /> Thử nói ngay</LinkButton>
            </div>
            <ul className="chat" aria-hidden="true">
              <li><span className="face">B</span><span className="bubble"><span lang="en">What can I get for you?</span></span></li>
              <li className="me"><span className="face"><Mic size={20} /></span><span className="bubble"><span lang="en">Can I have an iced coffee, please?</span></span></li>
            </ul>
          </div>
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
          <LinkButton big href={cta.href}>{isNew ? 'Bắt đầu với Cam' : cta.label} <ArrowRight size={18} aria-hidden /></LinkButton>
          <InstallButton />
        </section>
      </main>
      <Credits />
    </div>
  )
}
