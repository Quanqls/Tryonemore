// Tra phiên âm IPA giọng Mỹ từ CMUdict: node scripts/ipa.mjs teacher "ice cream"
// Từ điển (3,6 MB) tự tải về node_modules/.cache ở lần chạy đầu.
import fs from 'node:fs'
import path from 'node:path'

const URL_DICT = 'https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict'
const CACHE = path.resolve(import.meta.dirname, '../node_modules/.cache/cmudict.dict')

const VOWELS = {
  AA: 'ɑː', AE: 'æ', AH: 'ʌ', AO: 'ɔː', AW: 'aʊ', AY: 'aɪ', EH: 'e', ER: 'ɜːr', EY: 'eɪ',
  IH: 'ɪ', IY: 'iː', OW: 'oʊ', OY: 'ɔɪ', UH: 'ʊ', UW: 'uː',
}
const WEAK = { AH: 'ə', ER: 'ər', IY: 'i' }
const CONS = {
  B: 'b', CH: 'tʃ', D: 'd', DH: 'ð', F: 'f', G: 'ɡ', HH: 'h', JH: 'dʒ', K: 'k', L: 'l', M: 'm', N: 'n', NG: 'ŋ',
  P: 'p', R: 'r', S: 's', SH: 'ʃ', T: 't', TH: 'θ', V: 'v', W: 'w', Y: 'j', Z: 'z', ZH: 'ʒ',
}
/** Cụm phụ âm được phép đứng đầu âm tiết, để đặt dấu trọng âm đúng chỗ */
const ONSET = /^(S?(P|T|K)(R|L|W|Y)?|(B|G)(R|L|Y)?|D(R|W)?|F(R|L|Y)?|TH(R|W)?|SHR?|S(M|N|L|W|F)?|(M|HH|V)Y?|HHW)$/
const LAX = ['AE', 'EH', 'IH', 'AH', 'UH']

export function arpaToIpa(phones) {
  const isV = (p) => /\d$/.test(p)
  const vowels = phones.filter(isV).length
  let out = ''
  let cons = []
  let first = true
  let prev = ''
  for (const p of phones) {
    if (!isV(p)) {
      cons.push(p)
      continue
    }
    const base = p.slice(0, -1)
    const stress = p.at(-1)
    // Phụ âm giữa hai nguyên âm: âm tiết sau lấy nhiều nhất có thể
    let cut = 0
    if (!first) {
      const canStart = () => (cons.length - cut === 1 ? cons[cut] !== 'NG' : ONSET.test(cons.slice(cut).join('')))
      // Nguyên âm ngắn giữ lại một phụ âm khi hai phần đều có trọng âm: bed·room, class·room
      if (cons.length > 1 && LAX.includes(prev) && stress === '2') cut = 1
      while (cut < cons.length && !canStart()) cut++
    }
    out += cons.slice(0, cut).map((c) => CONS[c]).join('')
    // Trọng âm phụ chỉ ghi khi đứng trước trọng âm chính, như các từ điển học
    if (vowels > 1 && stress === '1') out += 'ˈ'
    else if (vowels > 1 && stress === '2' && !out.includes('ˈ')) out += 'ˌ'
    out += cons.slice(cut).map((c) => CONS[c]).join('')
    out += (stress === '0' && WEAK[base]) || VOWELS[base]
    cons = []
    first = false
    prev = base
  }
  out = (out + cons.map((c) => CONS[c]).join('')).replace(/iːr/g, 'ɪr')
  // CMUdict đôi khi ghi hai trọng âm chính (thirteen): giữ cái cuối, cái trước thành trọng âm phụ
  const last = out.lastIndexOf('ˈ')
  return last < 0 ? out : out.slice(0, last).replaceAll('ˈ', 'ˌ') + out.slice(last)
}

export async function loadDict() {
  if (!fs.existsSync(CACHE)) {
    const r = await fetch(URL_DICT)
    if (!r.ok) throw new Error(`Không tải được CMUdict: ${r.status}`)
    fs.mkdirSync(path.dirname(CACHE), { recursive: true })
    fs.writeFileSync(CACHE, await r.text())
  }
  const dict = new Map()
  for (const line of fs.readFileSync(CACHE, 'utf8').split('\n')) {
    const [w, ...ph] = line.split('#')[0].trim().split(' ')
    if (w && !w.includes('(')) dict.set(w, ph)
  }
  return dict
}

/** Từ có nhiều cách đọc (CMUdict chọn nghĩa khác) hoặc cách ghi khác từ điển học */
const FIX = {
  use: 'juːz', read: 'riːd', close: 'kloʊz', subject: 'ˈsʌbdʒɪkt', important: 'ɪmˈpɔːrtnt', umbrella: 'ʌmˈbrelə',
  minute: 'ˈmɪnɪt', kitchen: 'ˈkɪtʃɪn', history: 'ˈhɪstri', usually: 'ˈjuːʒuəli', medicine: 'ˈmedɪsn', difficult: 'ˈdɪfɪkəlt',
  live: 'lɪv', wind: 'wɪnd', restaurant: 'ˈrestrɑːnt', vegetable: 'ˈvedʒtəbl', interesting: 'ˈɪntrəstɪŋ', sixteen: 'ˌsɪksˈtiːn',
  enjoy: 'ɪnˈdʒɔɪ', inside: 'ɪnˈsaɪd', engineer: 'ˌendʒɪˈnɪr', arrive: 'əˈraɪv', library: 'ˈlaɪbreri', excited: 'ɪkˈsaɪtɪd',
  monday: 'ˈmʌndeɪ', tuesday: 'ˈtuːzdeɪ', wednesday: 'ˈwenzdeɪ', friday: 'ˈfraɪdeɪ', saturday: 'ˈsætərdeɪ', july: 'dʒuˈlaɪ',
  august: 'ˈɔːɡəst', thirty: 'ˈθɜːrti', poor: 'pʊr', 't-shirt': 'ˈtiːʃɜːrt', 'ice cream': 'ˈaɪs kriːm',
  survey: 'ˈsɜːrveɪ', excuse: 'ɪkˈskjuːz', review: 'rɪˈvjuː', imagine: 'ɪˈmædʒɪn', correct: 'kəˈrekt', everyday: 'ˈevrideɪ',
  practice: 'ˈpræktɪs', personal: 'ˈpɜːrsənl', until: 'ʌnˈtɪl', artist: 'ˈɑːrtɪst', habit: 'ˈhæbɪt',
  ticket: 'ˈtɪkɪt', jacket: 'ˈdʒækɪt',
  // A2
  garage: 'ɡəˈrɑːʒ', generation: 'ˌdʒenəˈreɪʃən', dishonest: 'dɪsˈɑːnɪst', cause: 'kɔːz', upstairs: 'ˌʌpˈsterz',
  upset: 'ʌpˈset', pronunciation: 'prəˌnʌnsiˈeɪʃən', impatient: 'ɪmˈpeɪʃənt', intelligent: 'ɪnˈtelɪdʒənt', invite: 'ɪnˈvaɪt',
  improve: 'ɪmˈpruːv', invention: 'ɪnˈvenʃən', illegal: 'ɪˈliːɡəl', endangered: 'ɪnˈdeɪndʒərd', 'tour guide': 'ˈtʊr ɡaɪd',
  'bus stop': 'ˈbʌs stɑːp', 'main course': 'ˌmeɪn ˈkɔːrs', tourist: 'ˈtʊrɪst', dentist: 'ˈdentɪst', accident: 'ˈæksɪdənt',
  elephant: 'ˈelɪfənt', village: 'ˈvɪlɪdʒ', forest: 'ˈfɔːrɪst', blanket: 'ˈblæŋkɪt', wallet: 'ˈwɑːlɪt', planet: 'ˈplænɪt',
  medical: 'ˈmedɪkəl', knowledge: 'ˈnɑːlɪdʒ', manager: 'ˈmænɪdʒər', 'text message': 'ˈtekst ˌmesɪdʒ', crowded: 'ˈkraʊdɪd',
  uniform: 'ˈjuːnɪfɔːrm', evidence: 'ˈevɪdəns', elevator: 'ˈelɪveɪtər', 'police officer': 'pəˈliːs ˌɔːfɪsər',
  'digital camera': 'ˌdɪdʒɪtl ˈkæmərə', confident: 'ˈkɑːnfɪdənt', recycle: 'ˌriːˈsaɪkəl', toothache: 'ˈtuːθeɪk',
  adventure: 'ədˈventʃər', advice: 'ədˈvaɪs', 'good-looking': 'ˌɡʊd ˈlʊkɪŋ', vocabulary: 'vəˈkæbjəleri',
  semester: 'sɪˈmestər', sightseeing: 'ˈsaɪtsiːɪŋ', sunglasses: 'ˈsʌnɡlæsɪz', 'shop assistant': 'ˈʃɑːp əˌsɪstənt',
  'department store': 'dɪˈpɑːrtmənt stɔːr', 'video game': 'ˈvɪdioʊ ɡeɪm', bargain: 'ˈbɑːrɡən', receipt: 'rɪˈsiːt',
  enough: 'ɪˈnʌf', desert: 'ˈdezərt', comfortable: 'ˈkʌmftəbl', temperature: 'ˈtemprətʃər', drawer: 'drɔːr',
  stomachache: 'ˈstʌməkeɪk', record: 'rɪˈkɔːrd', produce: 'prəˈduːs', graduate: 'ˈɡrædʒueɪt',
}

export function ipaOf(dict, text) {
  if (FIX[text.toLowerCase()]) return FIX[text.toLowerCase()]
  const parts = text.toLowerCase().split(/[\s-]+/).map((w) => dict.get(w))
  return parts.every(Boolean) ? parts.map(arpaToIpa).join(' ') : null
}

if (import.meta.main) {
  const dict = await loadDict()
  for (const w of process.argv.slice(2)) console.log(`${w}\t${ipaOf(dict, w) ?? '(không có trong từ điển)'}`)
}
