import React, { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, ChevronRight, Play, Star, Volume2 } from 'lucide-react'
import { Biscuit } from '@/components/Biscuit'
import { Button, LinkButton } from '@/components/Button'
import { Dots, Panel, Share } from '@/components/Panel'
import { Sky, SunNumber } from '@/components/Sky'
import { Bar } from '@/components/ui'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { useProgress } from '@/hooks/useProgress'
import { DICH_DAYS, DICH_PARTS, DICH_PART_TITLE, dichMeta, dichScoreKey, formatDichDate, loadDichDay } from '@/services/dich'
import { sfx } from '@/services/sound'
import { canSpeak, speak, stopSpeaking } from '@/services/speech'
import { diffWords, isSameEn } from '@/services/textCheck'
import type { DichDay, DichItem, DichVocabWord } from '@/types'

/** Tiến độ làm bài dịch lưu trên trình duyệt: bản nháp + các câu đã đánh dấu xong */
interface DayState {
  done: number[]
  drafts: Record<string, string>
}
type DichStore = Record<string, DayState>

const EMPTY_DAY: DayState = { done: [], drafts: {} }

export const DichPage: React.FC<{ id?: string }> = ({ id }) => (id ? <DichDayPage id={id} /> : <DichList />)

// ---------------- Danh sách ngày ----------------

const DichList: React.FC = () => {
  const { progress } = useProgress()
  const [store] = useLocalStorage<DichStore>('tom_dich_v1', {})
  const byDate = useMemo(() => DICH_DAYS, [])
  const isFull = (d: (typeof DICH_DAYS)[number]) =>
    (d.items > 0 && (store[String(d.n)]?.done.length ?? 0) >= d.items) || progress.scores[dichScoreKey(d.n)]?.translation === 1
  // Ngày chưa xong đầu tiên: nút "Học tiếp" và nhóm được mở sẵn
  const next = byDate.find((d) => !isFull(d))
  const groups = useMemo(() => {
    const map = new Map<number, typeof DICH_DAYS>()
    for (const d of byDate) {
      const key = Math.floor((d.n - 1) / 10)
      map.set(key, [...(map.get(key) ?? []), d])
    }
    return [...map.values()]
  }, [byDate])
  const full = byDate.filter(isFull).length
  const started = byDate.some((d) => (store[String(d.n)]?.done.length ?? 0) > 0)
  const doneItems = (d: (typeof DICH_DAYS)[number]) => (isFull(d) ? d.items : store[String(d.n)]?.done.length ?? 0)
  const sentences = byDate.reduce((n, d) => n + doneItems(d), 0)
  const half = byDate.filter((d) => doneItems(d) > 0 && !isFull(d)).length
  return (
    <>
      <Sky
        planet="mars"
        title="Việt → Anh mỗi ngày"
        ring={{ value: full, max: byDate.length, label: 'Số ngày đã dịch xong' }}
        aside={
          <Panel
            title="Dịch mỗi ngày"
            tiles={[
              { label: 'Ngày đã xong', value: full, unit: `/${byDate.length}`, chart: <Dots on={byDate.map(isFull)} /> },
              next
                ? { label: `Ngữ pháp ngày ${next.n}`, tone: 'ember', text: true, value: next.focus.split(/\s+[—–-]\s+vòng/)[0], note: `${next.items} câu`, href: `#/dich/${String(next.n).padStart(3, '0')}` }
                : { label: 'Ngữ pháp', tone: 'ember', text: true, value: 'Đã xong mọi ngày', note: 'Quay lại ngày khó nhé' },
              { label: 'Câu đã dịch', value: sentences.toLocaleString('vi-VN'), unit: 'câu', chart: <Share value={sentences} max={byDate.reduce((n, d) => n + d.items, 0)} /> },
              { label: 'Đang dịch dở', tone: 'ocean', value: half, unit: 'ngày', note: half ? 'Bản nháp vẫn còn đó' : 'Không có ngày nào dở' },
            ]}
          />
        }
        sun={next ? <SunNumber top="Ngày" bottom={`trong ${byDate.length} ngày`}>{next.n}</SunNumber> : <SunNumber bottom="ngày đã xong">{full}</SunNumber>}
      >
        {next && <p className="lead">{next.focus}: đã dịch {store[String(next.n)]?.done.length ?? 0}/{next.items} câu.</p>}
        <p>Mỗi ngày một chủ đề ngữ pháp: dịch câu, học từ vựng cần biết, nghe và chép chính tả. Đánh dấu từng câu đã dịch xong để nhận XP.</p>
        {next && <div className="row"><LinkButton variant="yellow" href={`#/dich/${String(next.n).padStart(3, '0')}`}>{started ? 'Học tiếp' : 'Bắt đầu'} ngày {next.n} <ArrowRight size={18} aria-hidden /></LinkButton></div>}
      </Sky>
      {groups.map((days) => {
        const finished = days.filter(isFull).length
        const open = next ? days.includes(next) : days === groups[0]
        return (
          <details key={days[0].n} className="unit" open={open}>
            <summary>
              <h2>Ngày {days[0].n}–{days[days.length - 1].n}</h2>
              <b>{finished}/{days.length} ngày</b>
              <ChevronRight size={20} aria-hidden />
            </summary>
            <ul className="dich-grid">
        {days.map((d) => {
          const st = store[String(d.n)]
          const done = st?.done.length ?? 0
          const full = isFull(d)
          return (
            <li key={d.n}>
              <a className={`dich-day-card ${full ? 'done' : ''}`} href={`#/dich/${String(d.n).padStart(3, '0')}`}>
                <span className="dich-no">
                  <small>Ngày</small>
                  <b>{d.n}</b>
                </span>
                <span className="grow">
                  <b>{d.focus}</b>
                  <span className="muted">{formatDichDate(d.date)}{d.level ? ` · ${d.level}` : ''}</span>
                  <span className="dich-day-meta">
                    <span>{d.items} câu</span>
                    {d.vocab > 0 && <span>{d.vocab} từ mới</span>}
                    {d.listen && <span>Nghe {d.listen.lines} câu</span>}
                  </span>
                  {done > 0 && <Bar value={done} max={d.items} label={`Đã dịch ${done}/${d.items} câu`} />}
                </span>
                <span className="lesson-go">
                  {full ? <Check size={18} aria-hidden /> : <ChevronRight size={18} aria-hidden />}
                </span>
              </a>
            </li>
          )
        })}
            </ul>
          </details>
        )
      })}
    </>
  )
}

// ---------------- Trang một ngày ----------------

type Tab = 'dich' | 'vocab' | 'nghe' | 'nguphap'

const DichDayPage: React.FC<{ id: string }> = ({ id }) => {
  const meta = dichMeta(id)
  const [day, setDay] = useState<DichDay | null | 'missing'>(null)
  const [tab, setTab] = useState<Tab>('dich')
  useEffect(() => {
    let alive = true
    setDay(null)
    loadDichDay(id).then((d) => { if (alive) setDay(d ?? 'missing') })
    return () => { alive = false; stopSpeaking() }
  }, [id])
  if (!meta) return <MissingDay />
  if (day === null) return <p className="muted">Đang tải ngày {meta.n}…</p>
  if (day === 'missing') return <MissingDay />
  const vocabCount = Object.values(day.vocab ?? {}).reduce((n, ws) => n + (ws?.length ?? 0), 0)
  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'dich', label: 'Bài dịch', count: day.items.length },
    ...(vocabCount ? [{ id: 'vocab' as Tab, label: 'Từ vựng', count: vocabCount }] : []),
    ...(day.listen ? [{ id: 'nghe' as Tab, label: 'Nghe', count: day.listen.lines.length }] : []),
    ...(day.forms?.length || day.quiz?.length ? [{ id: 'nguphap' as Tab, label: 'Ngữ pháp' }] : []),
  ]
  return (
    <>
      <Sky
        planet="mars"
        slim
        back={{ href: '#/dich', label: 'Về danh sách ngày' }}
        note={`${formatDichDate(day.date)}${day.level ? `, ${day.level}` : ''}`}
        title={day.focus}
        sun={<SunNumber top="Ngày">{day.n}</SunNumber>}
      />
      <div className="chips" role="group" aria-label="Phần của ngày">
        {tabs.map((t) => (
          <button key={t.id} type="button" className="chip" aria-pressed={tab === t.id} onClick={() => { stopSpeaking(); setTab(t.id) }}>
            {t.label}{t.count !== undefined && <span>{t.count}</span>}
          </button>
        ))}
      </div>
      {tab === 'dich' && <DichItems day={day} />}
      {tab === 'vocab' && day.vocab && <DichVocab day={day} />}
      {tab === 'nghe' && day.listen && <DichListen day={day} />}
      {tab === 'nguphap' && <DichGrammar day={day} />}
    </>
  )
}

const MissingDay: React.FC = () => (
  <section className="card empty">
    <Biscuit mood="oops" size={110} />
    <h2>Không tìm thấy ngày này</h2>
    <p className="muted">Các ngày có sẵn: {DICH_DAYS[0]?.n}–{DICH_DAYS[DICH_DAYS.length - 1]?.n}.</p>
    <LinkButton href="#/dich">Về danh sách ngày</LinkButton>
  </section>
)

// ---------------- Bài dịch ----------------

const partGroups = (day: DichDay) =>
  DICH_PARTS.map((p) => ({ part: p, list: day.items.map((it, i) => ({ ...it, i })).filter((it) => it.part === p) })).filter((g) => g.list.length)

const DichItems: React.FC<{ day: DichDay }> = ({ day }) => {
  const { setScore } = useProgress()
  const [store, setStore] = useLocalStorage<DichStore>('tom_dich_v1', {})
  const key = String(day.n)
  const st = store[key] ?? EMPTY_DAY
  const groups = useMemo(() => partGroups(day), [day])

  const update = (fn: (s: DayState) => DayState) => setStore({ ...store, [key]: fn(st) })

  const toggleDone = (i: number) => {
    const has = st.done.includes(i)
    const done = has ? st.done.filter((x) => x !== i) : [...st.done, i]
    update((s) => ({ ...s, done }))
    if (!has) sfx.correct()
    // Điểm của ngày = tỉ lệ câu đã dịch xong; lưu mức cao nhất, đổi thành XP trong stats.ts
    setScore(dichScoreKey(day.n), 'translation', done.length / day.items.length)
  }
  const setDraft = (i: number, text: string) => update((s) => ({ ...s, drafts: { ...s.drafts, [i]: text } }))
  const clearDraft = (i: number) => update((s) => {
    const drafts = { ...s.drafts }
    delete drafts[i]
    return { ...s, drafts }
  })

  return (
    <>
      <div className="step-line">
        <Bar value={st.done.length} max={day.items.length} label="Số câu đã dịch xong" />
        <b>{st.done.length}/{day.items.length} câu</b>
      </div>
      <p className="muted">Tự dịch trước, bí quá mới mở <b>Gợi ý ngữ pháp</b>. Bản nháp được lưu ngay trên máy này.</p>
      {groups.map(({ part, list }) => (
        <section key={part} className="dich-part">
          <div className="dich-part-head">
            <h2>{DICH_PART_TITLE[part]}</h2>
            {day.topics[part] && <span className="muted">{day.topics[part]}</span>}
          </div>
          <ol className="dich-items">
            {list.map((it) => (
              <DichItemCard
                key={it.i}
                item={it}
                index={it.i}
                done={st.done.includes(it.i)}
                draft={st.drafts[it.i] ?? ''}
                onDraft={(t) => setDraft(it.i, t)}
                onClear={() => clearDraft(it.i)}
                onToggle={() => toggleDone(it.i)}
              />
            ))}
          </ol>
        </section>
      ))}
    </>
  )
}

const DichItemCard: React.FC<{
  item: DichItem
  index: number
  done: boolean
  draft: string
  onDraft: (t: string) => void
  onClear: () => void
  onToggle: () => void
}> = ({ item, index, done, draft, onDraft, onClear, onToggle }) => (
  <li className={`card dich-item ${done ? 'done' : ''}`}>
    {item.svg && <div className="dich-art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: item.svg }} />}
    <div className="grow">
      <p className="dich-vi">{item.vi}</p>
      {item.from && <span className="muted dich-from">Câu nợ từ ngày {item.from}</span>}
      {item.hint && (
        <details className="dich-hint">
          <summary>Gợi ý ngữ pháp</summary>
          <p>{item.hint}</p>
        </details>
      )}
      <textarea
        className="field dich-input"
        rows={2}
        lang="en"
        spellCheck={false}
        placeholder="Viết bản dịch tiếng Anh của bạn…"
        aria-label={`Bản dịch câu ${index + 1}`}
        value={draft}
        onChange={(e) => onDraft(e.target.value)}
      />
      <div className="row">
        <button type="button" className={`btn ${done ? 'btn-green' : 'btn-outline'} dich-done-btn`} aria-pressed={done} onClick={onToggle}>
          {done ? <><Check size={18} aria-hidden /> Đã dịch xong</> : 'Đánh dấu đã dịch'}
        </button>
        {draft && <button type="button" className="btn btn-outline dich-done-btn" onClick={onClear}>Xoá nháp</button>}
      </div>
    </div>
  </li>
)

// ---------------- Từ vựng ----------------

const DichVocab: React.FC<{ day: DichDay }> = ({ day }) => {
  const groups = DICH_PARTS.map((p) => ({ part: p, words: (day.vocab?.[p] ?? []) as DichVocabWord[] })).filter((g) => g.words.length)
  if (!groups.length) return <p className="muted">Ngày này chưa có danh sách từ vựng.</p>
  return (
    <>
      <p className="muted">Bấm 🔊 để nghe từ. Từ có dấu <Star size={14} aria-hidden fill="currentColor" className="dich-star" /> là từ trọng tâm.</p>
      {groups.map(({ part, words }) => (
        <section key={part} className="dich-part">
          <div className="dich-part-head">
            <h2>{DICH_PART_TITLE[part]}</h2>
            {day.topics[part] && <span className="muted">{day.topics[part]}</span>}
          </div>
          <ul className="dich-vocab">
            {words.map((w, i) => (
              <li key={i} className={w.star ? 'star' : ''}>
                <div className="grow">
                  <b lang="en">{w.en || w.vi}</b>
                  {w.ipa && <span className="ipa" lang="en"> {w.ipa}</span>}
                  <span className="dich-vocab-vi">{w.vi}</span>
                  {w.note && <span className="dich-vocab-note muted">{w.note}</span>}
                </div>
                {w.star && <Star size={16} aria-label="Từ trọng tâm" className="dich-star" fill="currentColor" />}
                {canSpeak && w.en && (
                  <button type="button" className="round speak" onClick={() => speak(w.en ?? w.vi)} aria-label={`Nghe ${w.en}`}>
                    <Volume2 size={18} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

// ---------------- Nghe ----------------

const DichListen: React.FC<{ day: DichDay }> = ({ day }) => {
  const L = day.listen!
  const playAll = () => speak(L.lines.map((l) => l.text).join(' '))
  return (
    <>
      {L.title && <h2>{L.title}</h2>}
      {L.context && <p className="muted">{L.context}</p>}
      <div className="row">
        {canSpeak && <Button onClick={playAll}><Play size={18} aria-hidden /> Nghe cả đoạn</Button>}
      </div>
      {!canSpeak && <p className="note">Trình duyệt này không có giọng đọc tiếng Anh; bạn vẫn xem được lời thoại sau khi bấm kiểm tra.</p>}
      <ol className="dich-lines">
        {L.lines.map((line, i) => (
          <ListenLine key={i} index={i} line={line} />
        ))}
      </ol>
      {L.questions.length > 0 && (
        <section className="card">
          <h2>Trả lời nhanh</h2>
          <p className="muted">Nghe cả đoạn rồi trả lời, sau đó mở đáp án để tự kiểm tra.</p>
          <ol className="dich-qa">
            {L.questions.map((q, i) => (
              <li key={i}>
                <p><b>{i + 1}. {q.q}</b></p>
                <details>
                  <summary>Xem đáp án</summary>
                  <p lang="en">{q.a}</p>
                </details>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  )
}

const ListenLine: React.FC<{ index: number; line: { speaker?: string; text: string } }> = ({ index, line }) => {
  const [text, setText] = useState('')
  const [res, setRes] = useState<{ ok: boolean; marks: { text: string; ok: boolean }[] } | null>(null)
  const check = () => {
    const ok = isSameEn(text, line.text)
    setRes({ ok, marks: diffWords(line.text, text) })
    if (ok) sfx.correct()
    else sfx.wrong()
  }
  return (
    <li className="dich-line">
      <div className="row">
        <span className="dich-speaker" aria-hidden="true">{line.speaker || '•'}</span>
        <Button variant="outline" onClick={() => speak(line.text)}><Volume2 size={18} aria-hidden /> Nghe câu {index + 1}</Button>
        <Button variant="outline" onClick={() => speak(line.text, 0.62)}>Nghe chậm</Button>
      </div>
      {res ? (
        <div className={`dich-line-res ${res.ok ? 'ok' : 'bad'}`} role="status">
          <strong>{res.ok ? 'Chính xác!' : 'Chưa đúng hết'}</strong>
          <div className="answer-words">
            {res.marks.map((m, j) => <span key={j} className={m.ok ? 'ok' : 'bad'}>{m.text}</span>)}
          </div>
          {!res.ok && <p lang="en">{line.text}</p>}
        </div>
      ) : (
        <div className="row dich-line-row">
          <input
            className="field dich-line-input grow"
            lang="en"
            autoComplete="off"
            spellCheck={false}
            placeholder="Nghe rồi gõ lại câu này…"
            aria-label={`Câu nghe số ${index + 1}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) check() }}
          />
          <Button onClick={check} disabled={!text.trim()}>Kiểm tra</Button>
        </div>
      )}
    </li>
  )
}

// ---------------- Ngữ pháp & mẫu câu ----------------

const DichGrammar: React.FC<{ day: DichDay }> = ({ day }) => {
  const [picked, setPicked] = useState<Record<number, number>>({})
  const quiz = day.quiz ?? []
  const right = quiz.filter((q, i) => picked[i] === q.answer).length
  return (
    <>
      {day.title && day.title !== day.focus && <p className="muted">{day.title}</p>}
      {day.intro && (
        <section className="card dich-intro">
          {day.intro.split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
        </section>
      )}

      {day.forms && day.forms.length > 0 && (
        <section className="dich-section">
          <h2>Công thức</h2>
          <ul className="dich-forms">
            {day.forms.map((f, i) => (
              <li key={i} className="dich-form">
                <span className="dich-form-type">{f.type}</span>
                <code>{f.form}</code>
                {f.example && <p lang="en">{f.example}</p>}
                {f.vi && <p className="muted">{f.vi}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {day.uses && day.uses.length > 0 && (
        <section className="dich-section">
          <h2>Cách dùng</h2>
          {day.uses.map((u, i) => (
            <div key={i} className="card dich-use">
              {u.title && <h3 lang="en">{u.title}</h3>}
              {u.text && <p>{u.text}</p>}
              {(u.examples ?? []).map((ex, j) => (
                <p key={j} className="dich-ex"><b lang="en">{ex.en}</b>{ex.vi && <span className="muted"> — {ex.vi}</span>}</p>
              ))}
            </div>
          ))}
        </section>
      )}

      {day.traps && day.traps.length > 0 && (
        <section className="dich-section">
          <h2>Lỗi dễ nhầm</h2>
          <ul className="dich-traps">
            {day.traps.map((t, i) => (
              <li key={i} className="card">
                <p className="dich-wrong" lang="en">✗ {t.wrong}</p>
                <p className="dich-right" lang="en">✓ {t.right}</p>
                {t.why && <p className="dich-why">{t.why}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {quiz.length > 0 && (
        <section className="dich-section">
          <div className="card-head">
            <h2>Trắc nghiệm nhanh</h2>
            <b>{Object.keys(picked).length ? `Đúng ${right}/${quiz.length}` : `${quiz.length} câu`}</b>
          </div>
          <div className="questions">
            {quiz.map((q, i) => {
              const p = picked[i]
              return (
                <fieldset key={i} disabled={p !== undefined}>
                  <legend lang="en">{i + 1}. {q.q}</legend>
                  {q.options.map((o, j) => {
                    const state = p === undefined ? '' : j === q.answer ? 'right' : j === p ? 'wrong' : 'dim'
                    return (
                      <label key={j} className={`choice ${state}`} lang="en">
                        <input type="radio" name={`dq-${day.n}-${i}`} checked={p === j} onChange={() => { setPicked({ ...picked, [i]: j }); if (j === q.answer) sfx.correct(); else sfx.wrong() }} />
                        {o}
                      </label>
                    )
                  })}
                  {p !== undefined && q.explain && <p className="muted" role="status">{p === q.answer ? 'Chính xác. ' : 'Chưa đúng. '}{q.explain}</p>}
                </fieldset>
              )
            })}
          </div>
        </section>
      )}

      {day.speak && day.speak.length > 0 && (
        <section className="dich-section">
          <h2>Mẫu câu nói</h2>
          <ul className="dich-samples">
            {day.speak.map((s, i) => <li key={i} className="card">{s}</li>)}
          </ul>
        </section>
      )}

      {day.report && day.report.length > 0 && (
        <section className="dich-section">
          <h2>Mẫu câu báo cáo</h2>
          <ul className="dich-samples">
            {day.report.map((s, i) => <li key={i} className="card">{s}</li>)}
          </ul>
        </section>
      )}

      {day.me && (
        <section className="dich-section">
          <h2>Liên hệ công việc{day.me.topic ? ` — ${day.me.topic}` : ''}</h2>
          {day.me.summary && (
            <div className="card dich-intro">
              {day.me.summary.split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
            </div>
          )}
          {day.me.points && day.me.points.length > 0 && (
            <ul className="dich-points">
              {day.me.points.map((pt, i) => <li key={i}>{pt}</li>)}
            </ul>
          )}
          {day.me.vocab && day.me.vocab.length > 0 && (
            <ul className="dich-vocab">
              {day.me.vocab.map((w, i) => (
                <li key={i}>
                  <div className="grow">
                    <b lang="en">{w.en}</b>
                    {w.ipa && <span className="ipa" lang="en"> {w.ipa}</span>}
                    {w.vi && <span className="dich-vocab-vi">{w.vi}</span>}
                    {w.ex && <span className="dich-vocab-note muted" lang="en">{w.ex}{w.exvi ? ` — ${w.exvi}` : ''}</span>}
                  </div>
                  {canSpeak && <button type="button" className="round speak" onClick={() => speak(w.en)} aria-label={`Nghe ${w.en}`}><Volume2 size={18} /></button>}
                </li>
              ))}
            </ul>
          )}
          {day.me.say && day.me.say.length > 0 && (
            <ul className="dich-say">
              {day.me.say.map((s, i) => (
                <li key={i} className="card">
                  <p lang="en"><b>{s.en}</b></p>
                  {s.vi && <p className="muted">{s.vi}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  )
}
