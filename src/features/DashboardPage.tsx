import React, { useMemo } from 'react'
import { ArrowRight } from 'lucide-react'
import { LinkButton } from '@/components/Button'
import { Dots, Panel, Pulse } from '@/components/Panel'
import { Sky, SunNumber } from '@/components/Sky'
import { SpeakButton } from '@/components/SpeakButton'
import { StarSky } from '@/components/StarSky'
import { BADGE_ICONS } from '@/components/badges'
import { LEVEL_NAMES, WEAPONS } from '@/components/weapons'
import { useBadges } from '@/hooks/useBadges'
import { useLevel } from '@/hooks/useLevel'
import { useProgress } from '@/hooks/useProgress'
import { useWide } from '@/hooks/useWide'
import { computeDashboard } from '@/services/dashboard'
import { LEVELS, WORDS, lessonStats, nextLesson, placeOf, wordById } from '@/services/lessons'
import { MASTER_BOX } from '@/services/srs'
import { levelFromXp } from '@/services/stats'

const LEVEL_WORDS = LEVELS.map(({ level }) => ({ level, ids: WORDS.filter((w) => placeOf(w.id).level === level).map((w) => w.id) }))

const num = (n: number) => n.toLocaleString('vi-VN')
const percent = (n: number) => `${Math.round(n * 100)}%`

type Data = ReturnType<typeof computeDashboard>

/** Bảng tiến trình học, mở từ thẻ "91 ngày qua" ở trang chủ */
export const DashboardPage: React.FC = () => {
  const { progress, streak } = useProgress()
  const data = useMemo(() => computeDashboard(progress, LEVEL_WORDS), [progress])
  const started = data.answers > 0 || data.days > 0
  const met = data.boxes.some((b) => b.count)
  const thisWeek = data.sky.slice(-((data.sky.length - 1) % 7) - 1).filter((d) => d.on).length
  return (
    <>
      <Top data={data} started={started} />
      <div className="dash">
        <section>
          <h2>Bầu trời ngày học</h2>
          <p>
            {!data.days
              ? 'Mỗi ngày có học thắp một ngôi sao, học liền nhiều ngày thì sao nối thành chòm.'
              : `Tuần này bạn học ${thisWeek} ngày${streak > 1 ? `, chuỗi đang dài ${streak} ngày.` : '. Học hai ngày liền nhau thì sao nối thành chòm.'}`}
          </p>
          <StarSky days={data.sky} label={`${data.sky.filter((d) => d.on).length} ngày có học trong ${data.sky.length} ngày qua`} />
        </section>
        {met && (
          <div className="dash-two">
            <Memory data={data} />
            <Forecast due={data.due} />
          </div>
        )}
        <Journey data={data} />
        <div className="dash-two">
          <Skills data={data} />
          {data.weak.length ? <Weak data={data} /> : <NextBadges />}
        </div>
      </div>
    </>
  )
}

const Top: React.FC<{ data: Data; started: boolean }> = ({ data, started }) => {
  const { xp, get, dueIds, streak } = useProgress()
  const [picked] = useLevel()
  const { level, into, need } = levelFromXp(xp)
  const lesson = nextLesson(picked, get)
  // Cấp để ước lượng: cấp đang học, xong rồi thì cấp kế tiếp còn từ chưa nhớ
  const target = data.byLevel.find((l) => l.level === picked && l.learned < l.total) ?? data.byLevel.find((l) => l.learned < l.total)
  const wide = useWide()
  const daysLeft = data.pace && target ? Math.ceil((target.total - target.learned) / data.pace) : 0
  return (
    <Sky
      planet="sun"
      className="sky-big"
      title="Tiến trình học"
      back={{ href: '#/', label: 'Về Tổng quan' }}
      ring={{ value: into, max: need, label: `XP tới cấp ${level + 1}` }}
      sun={<SunNumber top="Cấp" bottom={`${num(into)}/${num(need)} XP`}>{level}</SunNumber>}
      aside={
        <Panel
          title="Tới hôm nay"
          tiles={[
            { label: 'Ngày đã học', value: num(data.days), unit: 'ngày', chart: <Dots on={data.sky.slice(-91).map((d) => d.on)} /> },
            { label: 'Chuỗi dài nhất', tone: 'ember', value: num(data.longest), unit: 'ngày', note: streak ? `Đang giữ ${streak} ngày` : 'Học hôm nay để bắt đầu' },
            { label: 'Lượt trả lời', value: num(data.answers), unit: 'lượt', chart: <Pulse live={started} /> },
            { label: 'Trả lời đúng', tone: 'aurora', value: data.accuracy === null ? '–' : Math.round(data.accuracy * 100), unit: '%', note: started ? `${num(data.learned)} từ đã nhớ` : 'Chưa trả lời lượt nào' },
          ]}
        />
      }
      foot={started && !wide && (
        <dl className="sky-strip">
          <div><dt>Ngày đã học</dt><dd>{num(data.days)}</dd></div>
          <div><dt>Chuỗi dài nhất</dt><dd>{num(data.longest)} <small>ngày</small></dd></div>
          <div><dt>Lượt trả lời</dt><dd>{num(data.answers)}</dd></div>
          <div><dt>Trả lời đúng</dt><dd>{data.accuracy === null ? '–' : percent(data.accuracy)}</dd></div>
        </dl>
      )}
    >
      <p className="lead">
        {!started
          ? 'Mặt trời còn sau bóng trăng. Trả lời câu đầu tiên để vành sáng bắt đầu hiện ra.'
          : `Bạn đã nhớ ${num(data.learned)} từ, và ${num(data.mastered)} từ trong số đó đã thuộc.`}
      </p>
      {started && data.pace && (
        <p>
          Mỗi ngày học bạn nhớ thêm khoảng {num(Math.max(1, Math.round(data.pace)))} từ.
          {daysLeft > 0 && daysLeft <= 400 && ` Giữ nhịp này thì chừng ${num(daysLeft)} ngày học nữa là hết ${target!.level}.`}
        </p>
      )}
      <div className="row">
        {dueIds.length > 0 && <LinkButton variant="yellow" href="#/review">Ôn {num(dueIds.length)} từ đến hạn</LinkButton>}
        {lesson && <LinkButton variant={dueIds.length ? 'ghost' : 'yellow'} href={`#/lessons/${lesson.id}`}>{started ? 'Học tiếp' : 'Vào bài đầu tiên'} <ArrowRight size={18} aria-hidden /></LinkButton>}
      </div>
    </Sky>
  )
}

/** Trăng từ trăng non tới trăng tròn, `full` từ 0 tới 1 */
const MoonPhase: React.FC<{ full: number }> = ({ full }) => (
  <svg className="moon" viewBox="-11 -11 22 22" aria-hidden="true">
    <circle r="10" />
    <path d={`M0-10A10 10 0 0 1 0 10A${Math.abs(1 - 2 * full) * 10} 10 0 0 ${full > 0.5 ? 1 : 0} 0-10Z`} />
  </svg>
)

/** Một cột có số ở đầu; chừa sẵn chỗ cho số nên cột cao nhất vẫn đúng tỉ lệ */
const Column: React.FC<{ share: number; children: React.ReactNode }> = ({ share, children }) => (
  <span className="col" style={{ '--share': share } as React.CSSProperties}><b>{children}</b><span /></span>
)

const Memory: React.FC<{ data: Data }> = ({ data }) => {
  const top = Math.max(1, ...data.boxes.map((b) => b.count))
  const soon = data.boxes[MASTER_BOX - 1].count
  return (
    <section>
      <h2>Trí nhớ</h2>
      <p>{soon ? `${num(soon)} từ chỉ cần đúng thêm một lần nữa là thuộc.` : 'Trả lời đúng ở mỗi lần ôn thì từ lên một bậc, sai thì về đầu.'}</p>
      <ol className="memory">
        {data.boxes.map((b, i) => (
          <li key={b.label}>
            <Column share={b.count / top}>{num(b.count)}</Column>
            <MoonPhase full={i / (data.boxes.length - 1)} />
            <span>{b.label}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const Forecast: React.FC<{ due: Data['due'] }> = ({ due }) => {
  const top = Math.max(1, ...due.map((d) => d.count))
  const total = due.reduce((n, d) => n + d.count, 0)
  const days = due.map(({ day, count }) => {
    const [y, m, d] = day.split('-').map(Number)
    return { count, key: day, week: WEEKDAY[new Date(y, m - 1, d).getDay()], date: `${d}/${m}` }
  })
  // Ngày đông nhất sau hôm nay, vì hôm nay luôn ghi số
  const peak = days.slice(1).reduce((a, b) => (b.count > a.count ? b : a))
  return (
    <section>
      <h2>Từ cần ôn 14 ngày tới</h2>
      <p>{total ? `Hôm nay ${num(due[0].count)} từ${peak.count ? `, sau đó đông nhất là ${peak.week} ${peak.date} với ${num(peak.count)} từ` : ''}.` : 'Hai tuần tới chưa có từ nào đến hạn.'}</p>
      <ol className="forecast">
        {days.map((d, i) => (
          <li key={d.key} className={i ? undefined : 'now'} tabIndex={0} data-tip={`${d.count} từ, ${d.week} ${d.date}`} aria-label={`${i ? `${d.week} ${d.date}` : 'Hôm nay'}: ${d.count} từ`}>
            <Column share={d.count / top}>{(i === 0 || (d === peak && d.count > 0)) && num(d.count)}</Column>
            <span>{i ? d.week : 'Nay'}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Vạch tròn quanh vũ khí của cấp: phần vàng là số từ đã nhớ */
const Journey: React.FC<{ data: Data }> = ({ data }) => {
  const { get } = useProgress()
  const [picked, setLevel] = useLevel()
  return (
    <section>
      <h2>Đường từ A1 tới C2</h2>
      <p>Vành vàng là phần từ đã nhớ của mỗi cấp. Chọn một cấp để học.</p>
      <ol className="journey">
        {data.byLevel.map((l) => {
          const { lessons } = LEVELS.find((v) => v.level === l.level)!
          const done = lessons.filter((x) => lessonStats(x, get).done).length
          return (
            <li key={l.level} className={l.level === picked ? 'now' : undefined}>
              <a href="#/lessons" onClick={() => setLevel(l.level)}>
                <span className="orb">
                  <svg viewBox="-52 -52 104 104" aria-hidden="true">
                    <circle r="49" />
                    {l.learned > 0 && <circle className="on" r="49" pathLength={1000} strokeDasharray={`${Math.max(4, Math.round(l.share * 1000))} 1000`} transform="rotate(-90)" />}
                  </svg>
                  {WEAPONS[l.level] && <img src={WEAPONS[l.level].src} alt="" />}
                </span>
                <b>{l.level}</b>
                <span>{LEVEL_NAMES[l.level]}{l.level === picked && ', đang học'}</span>
                <span>{num(l.learned)}/{num(l.total)} từ</span>
                <span>{done}/{lessons.length} bài</span>
              </a>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

const Skills: React.FC<{ data: Data }> = ({ data }) => {
  const tried = data.skills.filter((s) => s.done)
  const low = tried.length > 1 ? tried.reduce((a, b) => (b.average < a.average ? b : a)) : undefined
  return (
    <section>
      <h2>Kỹ năng</h2>
      <p>{low ? `${low.title} đang thấp nhất, trung bình ${percent(low.average)}.` : 'Điểm trung bình, tính từ lần làm tốt nhất của mỗi bài.'}</p>
      <ul className="skills">
        {data.skills.map((s) => (
          <li key={s.id}>
            <a href={s.href}>
              <b>{s.title}</b>
              <span>{s.done ? `${num(s.done)} ${s.unit}` : 'Chưa làm'}</span>
              <span className="meter" role="img" aria-label={s.done ? `Trung bình ${percent(s.average)}` : 'Chưa có điểm'}><span style={{ width: percent(s.average) }} /></span>
              <b>{s.done ? percent(s.average) : '–'}</b>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

const Weak: React.FC<{ data: Data }> = ({ data }) => (
  <section>
    <h2>Từ hay sai</h2>
    <p>Những từ sai nhiều nhất mà bạn chưa thuộc.</p>
    <ul className="weak">
      {data.weak.map(({ id, wrong }) => {
        const w = wordById(id)!
        return (
          <li key={id}>
            <SpeakButton text={w.en} />
            <span><b lang="en">{w.en}</b><span>{w.vi}</span></span>
            <span>sai {wrong} lần</span>
          </li>
        )
      })}
    </ul>
  </section>
)

const NextBadges: React.FC = () => {
  const badges = useBadges()
  const near = badges.filter((b) => b.value < b.goal).sort((a, b) => b.value / b.goal - a.value / a.goal || a.goal - b.goal).slice(0, 5)
  return (
    <section>
      <h2>Huy hiệu sắp đạt</h2>
      <p>Bạn đã có {badges.filter((b) => b.value >= b.goal).length} trong {badges.length} huy hiệu.</p>
      <ul className="weak">
        {near.map((b) => {
          const Icon = BADGE_ICONS[b.icon]
          return (
            <li key={b.id}>
              <span className="seal"><Icon size={20} aria-hidden /></span>
              <span><b>{b.title}</b><span>{b.how}</span></span>
              <span>{num(b.value)}/{num(b.goal)}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
