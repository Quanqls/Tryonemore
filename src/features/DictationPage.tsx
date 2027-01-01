import React, { useEffect, useMemo, useState } from 'react'
import { Check, ChevronRight, Headphones, Play, Turtle, Volume2, X } from 'lucide-react'
import { Button, LinkButton } from '@/components/Button'
import { Bars, Dots, Panel } from '@/components/Panel'
import { Result } from '@/components/Result'
import { Sky, SunNumber } from '@/components/Sky'
import { useProgress } from '@/hooks/useProgress'
import { PASSAGES, PASSAGE_LEVELS, passageById } from '@/services/dictation'
import { shuffle } from '@/services/quiz'
import { sfx } from '@/services/sound'
import { canSpeak, speak, stopSpeaking } from '@/services/speech'
import { diffWords, isSameEn } from '@/services/textCheck'
import type { DictationPassage } from '@/types'

export const DictationPage: React.FC<{ id?: string }> = ({ id }) => {
  const passage = id ? passageById(id) : undefined
  if (id) return passage ? <DictationSession key={passage.id} passage={passage} /> : <DictationList />
  return <DictationList />
}

const DictationList: React.FC = () => {
  const { progress } = useProgress()
  const [level, setLevel] = useState('all')
  const list = level === 'all' ? PASSAGES : PASSAGES.filter((p) => p.level === level)
  const best = (p: DictationPassage) => progress.scores[p.id]?.dictation
  const left = PASSAGES.filter((p) => best(p) === undefined)
  const heard = PASSAGES.flatMap((p) => best(p) ?? [])
  return (
    <>
      <Sky
        planet="earth"
        title="Luyện nghe và chép chính tả"
        ring={{ value: PASSAGES.length - left.length, max: PASSAGES.length, label: 'Số bài đã nghe' }}
        aside={
          <Panel
            title="Luyện nghe"
            tiles={[
              { label: 'Bài đã nghe', value: heard.length, unit: `/${PASSAGES.length} bài`, chart: <Dots on={PASSAGES.map((p) => best(p) !== undefined)} /> },
              left[0]
                ? { label: 'Nghe tiếp', tone: 'ember', text: true, value: <span lang="en">{left[0].title}</span>, note: `Cấp ${left[0].level}, ${left[0].lines.length} câu`, href: `#/dictation/${left[0].id}` }
                : { label: 'Nghe tiếp', tone: 'ember', text: true, value: 'Đã nghe hết', note: 'Nghe lại bài điểm thấp nhé' },
              { label: 'Điểm trung bình', value: heard.length ? Math.round((heard.reduce((a, b) => a + b, 0) / heard.length) * 100) : '–', unit: '%', chart: <Bars values={PASSAGES.map((p) => best(p) ?? 0)} /> },
              { label: 'Đúng từ 80%', tone: 'aurora', value: heard.filter((s) => s >= 0.8).length, unit: 'bài', note: `trong ${heard.length} bài đã nghe` },
            ]}
          />
        }
        sun={<span className="sun-icon"><Headphones size={92} strokeWidth={1.25} aria-hidden /></span>}
      >
        <p className="lead">Nghe từng câu, chép lại đúng chính tả, rồi trả lời câu hỏi nghe hiểu.</p>
        <p>Mỗi cấp từ A1 đến C2 có 2 bài, bạn đã nghe {PASSAGES.length - left.length}/{PASSAGES.length} bài.</p>
        {left[0] && <div className="row"><LinkButton variant="yellow" href={`#/dictation/${left[0].id}`}><Play size={18} aria-hidden /> Nghe <span lang="en">{left[0].title}</span></LinkButton></div>}
      </Sky>
      <div className="chips" role="group" aria-label="Chọn cấp">
        <button type="button" className="chip" aria-pressed={level === 'all'} onClick={() => setLevel('all')}>
          Tất cả <span>{PASSAGES.length}</span>
        </button>
        {PASSAGE_LEVELS.map((lv) => (
          <button key={lv} type="button" className="chip" aria-pressed={level === lv} onClick={() => setLevel(lv)}>
            {lv} <span>{PASSAGES.filter((p) => p.level === lv).length}</span>
          </button>
        ))}
      </div>
      <ul className="dict-list">
        {list.map((p) => {
          const score = best(p)
          return (
            <li key={p.id}>
              <a href={`#/dictation/${p.id}`} className={score !== undefined ? 'done' : ''}>
                <span className={`dict-level lv-${p.level.toLowerCase()}`}>{p.level}</span>
                <span className="grow">
                  <b lang="en">{p.title}</b>
                  <span className="muted">{p.titleVi} · {p.lines.length} câu</span>
                  {score !== undefined && <span className="dict-best">Tốt nhất {Math.round(score * 100)}%</span>}
                </span>
                <span className="lesson-go">{score !== undefined ? <Check size={18} aria-hidden /> : <ChevronRight size={18} aria-hidden />}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </>
  )
}

type Mark = { text: string; ok: boolean }

const DictationSession: React.FC<{ passage: DictationPassage }> = ({ passage }) => {
  const { xp, setScore } = useProgress()
  const [xpBefore] = useState(xp)
  const [phase, setPhase] = useState<'lines' | 'questions' | 'done'>('lines')
  const [index, setIndex] = useState(0)
  const [input, setInput] = useState('')
  const [checked, setChecked] = useState(false)
  const [marks, setMarks] = useState<Mark[]>([])
  const [results, setResults] = useState<boolean[]>([])
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [qChecked, setQChecked] = useState(false)

  // Xáo thứ tự lựa chọn để không đoán theo vị trí
  const questions = useMemo(
    () =>
      passage.questions.map((q) => {
        const options = shuffle(q.options)
        return { ...q, options, answer: options.indexOf(q.options[q.answer]) }
      }),
    [passage],
  )

  const line = passage.lines[index]
  const all = passage.lines.map((l) => l.en).join(' ')

  // Mỗi câu mới: tự đọc một lần (nếu trình duyệt có giọng đọc)
  useEffect(() => {
    if (phase !== 'lines' || !canSpeak) return
    speak(passage.lines[index].en)
    return stopSpeaking
  }, [phase, index, passage])

  if (phase === 'lines') {
    const play = (slow: boolean) => speak(line.en, slow ? 0.6 : 0.95)
    const submit = (skip = false) => {
      const ok = !skip && isSameEn(input, line.en)
      setMarks(skip ? diffWords(line.en, '') : diffWords(line.en, input))
      setChecked(true)
      if (!skip) setResults((r) => [...r.slice(0, index), ok, ...r.slice(index + 1)])
      if (ok) sfx.correct()
      else sfx.wrong()
    }
    const next = () => {
      setInput('')
      setChecked(false)
      setMarks([])
      if (index + 1 < passage.lines.length) setIndex(index + 1)
      else {
        stopSpeaking()
        setPhase('questions')
      }
    }
    return (
      <>
      <Sky
        planet="earth"
        slim
        back={{ href: '#/dictation', label: 'Về danh sách bài nghe' }}
        note={`${passage.level}, nghe chép chính tả`}
        title={passage.title}
        ring={{ value: results.filter(Boolean).length, max: passage.lines.length, label: 'Số câu chép đúng' }}
        sun={<SunNumber top="Câu">{index + 1}/{passage.lines.length}</SunNumber>}
      />
      <div className="drill">
        {!canSpeak && <p className="note">Trình duyệt này không có giọng đọc tiếng Anh. Bạn vẫn có thể xem câu mẫu và gõ lại để luyện chính tả.</p>}

        <section className="card player dict-player">
          <div className="row center">
            <Button onClick={() => play(false)}><Volume2 size={18} aria-hidden /> Nghe câu này</Button>
            <Button variant="outline" onClick={() => play(true)}><Turtle size={18} aria-hidden /> Nghe chậm</Button>
          </div>
        </section>

        <div>
          <label className="label" htmlFor="dict-input">Bạn nghe được gì?</label>
          <input
            id="dict-input"
            className={`field ${checked ? (marks.every((m) => m.ok) && input.trim() ? 'ok' : 'bad') : ''}`}
            style={{ marginTop: 8 }}
            lang="en"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Gõ lại câu vừa nghe…"
            value={input}
            disabled={checked}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              if (!checked && input.trim()) submit()
              else if (checked) next()
            }}
          />
        </div>

        <div className="squares" aria-hidden="true">
          {passage.lines.map((_, i) => (
            <span key={i} className={i < results.length && results[i] !== undefined ? (results[i] ? 'ok' : 'bad') : i === index ? 'now' : ''} />
          ))}
        </div>

        {checked && (
          <div className={`answer ${marks.every((m) => m.ok) && input.trim() ? 'ok' : 'bad'}`} role="status">
            <strong>{marks.every((m) => m.ok) && input.trim() ? 'Chính xác!' : 'Chưa đúng hết'}</strong>
            <div className="answer-words">
              {marks.map((m, i) => (
                <span key={i} className={m.ok ? 'ok' : 'bad'}>{m.text}</span>
              ))}
            </div>
            <p className="muted" lang="en">{line.en}</p>
            <p className="muted">{line.vi}</p>
          </div>
        )}

        <div className="row">
          {!checked ? (
            <>
              <Button big onClick={() => submit()} disabled={!input.trim()}>Kiểm tra</Button>
              <Button variant="outline" big onClick={() => submit(true)}><X size={18} aria-hidden /> Xem đáp án</Button>
            </>
          ) : (
            <Button big onClick={next}>
              {index + 1 < passage.lines.length ? 'Câu tiếp theo' : 'Trả lời câu hỏi'} <ChevronRight size={18} aria-hidden />
            </Button>
          )}
        </div>
      </div>
      </>
    )
  }

  if (phase === 'questions') {
    const qRight = questions.filter((q, i) => answers[i] === q.answer).length
    const finish = () => {
      const score = results.filter(Boolean).length / passage.lines.length
      setScore(passage.id, 'dictation', score)
      setPhase('done')
    }
    return (
      <>
      <Sky planet="earth" slim back={{ href: '#/dictation', label: 'Về danh sách bài nghe' }} note={`${passage.level}, ${passage.title}`} title="Nghe hiểu" sun={<SunNumber bottom="câu hỏi">{questions.length}</SunNumber>}>
        <Button variant="yellow" onClick={() => speak(all)}><Play size={18} aria-hidden /> Nghe cả bài</Button>
      </Sky>
      <div className="drill">
        <section className="card questions">
          {questions.map((q, i) => (
            <fieldset key={q.q} disabled={qChecked}>
              <legend lang="en">{i + 1}. {q.q}</legend>
              {q.options.map((o, j) => {
                const state = !qChecked ? '' : j === q.answer ? 'right' : j === answers[i] ? 'wrong' : 'dim'
                return (
                  <label key={o} className={`choice ${state}`} lang="en">
                    <input type="radio" name={`dq${i}`} checked={answers[i] === j} onChange={() => setAnswers({ ...answers, [i]: j })} />
                    {o}
                  </label>
                )
              })}
            </fieldset>
          ))}
          {qChecked ? (
            <>
              <p role="status"><b>Đúng {qRight}/{questions.length} câu nghe hiểu</b></p>
              <Button full big onClick={finish}>Xem kết quả</Button>
            </>
          ) : (
            <Button
              full
              big
              disabled={Object.keys(answers).length < questions.length}
              onClick={() => {
                setQChecked(true)
                if (qRight === questions.length) sfx.correct()
                else sfx.wrong()
              }}
            >
              Kiểm tra
            </Button>
          )}
        </section>
      </div>
      </>
    )
  }

  // Kết quả
  const correct = results.filter(Boolean).length
  const score = correct / passage.lines.length
  const qRight = questions.filter((q, i) => answers[i] === q.answer).length
  const again = () => {
    setPhase('lines')
    setIndex(0)
    setInput('')
    setChecked(false)
    setMarks([])
    setResults([])
    setAnswers({})
    setQChecked(false)
  }
  return (
    <>
      <Result
        confetti
        title={score === 1 ? 'Chép đúng hết!' : score >= 0.7 ? 'Nghe tốt lắm!' : 'Nghe thêm lần nữa nhé'}
        text={<>{passage.level} · {passage.titleVi}: chép đúng <b>{correct}/{passage.lines.length}</b> câu, nghe hiểu đúng <b>{qRight}/{questions.length}</b> câu.</>}
        score={score}
        xpBefore={xpBefore}
        next={{ href: '#/dictation', label: 'Bài nghe khác' }}
        onAgain={again}
      />
      <section className="card lines-done-card">
        <h2>Đáp án đầy đủ</h2>
        <ul className="lines-done">
          {passage.lines.map((l, i) => (
            <li key={l.en}>
              {results[i] ? <Check size={18} aria-label="Đúng" /> : <span className="cross" aria-label="Sai">✗</span>}
              <span>
                <b lang="en">{l.en}</b>
                <span className="muted" style={{ display: 'block' }}>{l.vi}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="row" style={{ marginTop: 14 }}>
          <LinkButton variant="outline" href="#/dictation">Về danh sách bài nghe</LinkButton>
        </div>
      </section>
    </>
  )
}
