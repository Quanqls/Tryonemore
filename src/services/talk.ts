import { normalizeEn } from './textCheck.ts'

/**
 * Chấm câu NÓI. Máy nghe không bao giờ khớp từng chữ, nên khác với chấm câu viết:
 * - số viết bằng chữ số hay chữ, từ đồng âm (to / two / too) đều coi như nhau;
 * - [Linh] trong câu mẫu là chỗ trống: người học thay bằng tên, nghề… của mình;
 * - đúng từ 75% số từ trở lên là người nghe hiểu được, các từ sai vẫn được tô ra;
 * - có `key` thì chỉ cần nói đủ các ý chính bằng cách của mình.
 */

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const TENS = '. . twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
function numberWords(n: number): string {
  if (n < 20) return ONES[n]
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : '')
  return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${numberWords(n % 100)}` : ''}`
}

const SAME: Record<string, string> = {
  too: 'to', two: 'to', four: 'for', eight: 'ate', won: 'one', know: 'no', their: 'there', write: 'right', buy: 'by', bye: 'by', hi: 'high', meat: 'meet',
  sea: 'see', wear: 'where', hour: 'our', new: 'knew', week: 'weak', sun: 'son', ok: 'okay', thanks: 'thank', hey: 'high', hello: 'high', mum: 'mom', an: 'a',
}

/** Câu → danh sách từ đã đưa về một dạng chung */
export function spoken(s: string): string[] {
  const text = s
    .replace(/\$\s?(\d+)/g, '$1 dollars')
    .replace(/\b(\d{1,2}):00\b/g, '$1')
    .replace(/\b(\d{1,2}):(\d\d)\b/g, '$1 $2')
    .replace(/\d+/g, (n) => (Number(n) < 1000 ? ` ${numberWords(Number(n))} ` : n))
    .replace(/\b([ap])\.m\b\.?/gi, '$1m')
    .replace(/wi-fi|wi fi/gi, 'wifi')
    .replace(/\bo['’]?clock\b/gi, ' ')
    .replace(/\bgonna\b/gi, 'going to')
    .replace(/\bwanna\b/gi, 'want to')
    .replace(/é/g, 'e')
  return normalizeEn(text)
    .replace(/\b(i|you|he|she|we|they|it|that)'d\b/g, '$1 would')
    .replace(/\blet's\b/g, 'let us')
    .split(' ')
    .filter(Boolean)
    .map((w) => SAME[w] ?? w)
}

/** Câu mẫu bỏ dấu ngoặc của chỗ trống, để hiện và để đọc */
export const plainEn = (en: string) => en.replace(/[[\]]/g, '')
export const hasSlot = (en: string) => en.includes('[')

export interface Grade {
  ok: boolean
  /** Đúng ý nhưng nói khác câu mẫu */
  ownWay: boolean
  /** Tỉ lệ từ khớp với câu mẫu gần nhất */
  ratio: number
  words: { text: string; ok: boolean }[]
  heard: string
}

const PASS = 0.75
const SLOT_MAX = 5

function align(target: string, b: string[]) {
  const shown = target.match(/\[[^\]]+\]\S*|\S+/g) ?? []
  type Unit = { slot: boolean; token: string; at: number }
  const units = shown.flatMap((w, at): Unit[] => (w.startsWith('[') ? [{ slot: true, token: '', at }] : spoken(w).map((token) => ({ slot: false, token, at }))))
  const n = units.length
  const m = b.length
  const best = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  const take = (i: number, j: number) => {
    if (!units[i].slot) return units[i].token === b[j] ? { score: 1 + best[i + 1][j + 1], used: 1 } : null
    let top = { score: -1, used: 0 }
    for (let k = 1; k <= SLOT_MAX && j + k <= m; k++) if (1 + best[i + 1][j + k] > top.score) top = { score: 1 + best[i + 1][j + k], used: k }
    return top
  }
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], take(i, j)?.score ?? 0)
  const missed = new Set<number>()
  let i = 0
  let j = 0
  while (i < n) {
    const t = j < m ? take(i, j) : null
    if (t && t.score === best[i][j]) {
      j += t.used
      i++
    } else if (j < m && best[i][j + 1] === best[i][j]) j++
    else missed.add(units[i++].at)
  }
  return { ratio: n ? best[0][0] / n : 0, words: shown.map((w, k) => ({ text: plainEn(w), ok: !missed.has(k) })) }
}

const has = (list: string[], phrase: string) => ` ${list.join(' ')} `.includes(` ${spoken(phrase).join(' ')} `)

/** @param heard các cách máy nghe ra, khả năng cao nhất đứng đầu */
export function gradeSpeech(heard: string[], targets: string[], key?: string[]): Grade {
  let top: Grade | undefined
  for (const h of heard) {
    const b = spoken(h)
    const negative = b.filter((w) => w === 'not' || w === 'cannot').length
    for (const t of targets) {
      const { ratio, words } = align(t, b)
      // Thiếu hoặc thừa "not" thì câu thành nghĩa ngược lại
      const sameSense = spoken(plainEn(t)).filter((w) => w === 'not' || w === 'cannot').length === negative
      const g = { ok: ratio >= PASS && sameSense, ownWay: false, ratio, words, heard: h }
      if (!top || Number(g.ok) > Number(top.ok) || (g.ok === top.ok && g.ratio > top.ratio)) top = g
    }
  }
  top ??= { ok: false, ownWay: false, ratio: 0, words: align(targets[0] ?? '', []).words, heard: '' }
  if (top.ok || !key?.length) return top
  const own = heard.find((h) => key.every((k) => k.split('|').some((x) => has(spoken(h), x))))
  return own === undefined ? top : { ...top, ok: true, ownWay: true, heard: own }
}

/** Người học nhờ nói lại: cứ nói lại chậm hơn, không tính là sai */
export const asksToRepeat = (heard: string[]) =>
  heard.some((h) => /\b(say (that|it) again|repeat|pardon|(speak|say it|talk) (more )?(slowly|slower)|not understand|don'?t understand)\b/i.test(h))
