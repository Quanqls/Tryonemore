// Chấm câu tiếng Anh người học gõ: bỏ qua hoa/thường, dấu câu và dạng rút gọn (I'm = I am).

const tidy = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc`]/g, "'")
    .replace(/[^\p{L}\p{N}']+/gu, ' ')
    .trim()

/**
 * Bung dạng rút gọn về dạng đầy đủ. 's chỉ bung sau đại từ / từ hỏi,
 * vì sau danh từ nó thường là sở hữu cách (my brother's car).
 */
const expand = (s: string) =>
  s
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\b(he|she|it|that|what|where|who|how|there|here)'s\b/g, '$1 is')
    .replace(/\b(you|we|they)'re\b/g, '$1 are')
    .replace(/\bcan't\b|\bcan not\b/g, 'cannot')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/n't\b/g, ' not')
    .replace(/'ll\b/g, ' will')
    .replace(/'ve\b/g, ' have')

export const normalizeEn = (s: string) => expand(tidy(s))

export const isSameEn = (input: string, answer: string, accept: string[] = []) => {
  const x = normalizeEn(input)
  return x !== '' && [answer, ...accept].some((a) => normalizeEn(a) === x)
}

/** Đánh dấu từng từ của câu đúng: ok = người học có gõ đúng từ đó, đúng thứ tự (dãy con chung dài nhất) */
export function diffWords(answer: string, input: string): { text: string; ok: boolean }[] {
  const words = answer.split(/\s+/).filter((w) => tidy(w))
  const a = words.map(tidy)
  const b = tidy(input).split(' ')
  const len = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1])
  let j = 0
  return words.map((text, i) => {
    while (j < b.length && a[i] !== b[j] && len[i][j + 1] >= len[i + 1][j] && len[i][j + 1] > 0) j++
    const ok = j < b.length && a[i] === b[j]
    if (ok) j++
    return { text, ok }
  })
}
