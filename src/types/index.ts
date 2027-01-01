export type ThemeMode = 'light' | 'dark'

export type PartOfSpeech = 'danh từ' | 'động từ' | 'tính từ' | 'trạng từ' | 'giới từ' | 'số từ' | 'cụm từ' | 'đại từ' | 'liên từ' | 'từ hạn định' | 'động từ khuyết thiếu'

export interface Word {
  /** Duy nhất trong toàn app và KHÔNG đổi sau khi phát hành: tiến độ người học lưu theo id này */
  id: string
  en: string
  /** Phiên âm IPA giọng Mỹ, không kèm dấu / / */
  ipa: string
  pos: PartOfSpeech
  vi: string
  /** Câu ví dụ; từ trong kho từ vựng (src/data/banks) không có */
  example?: { en: string; vi: string }
  /** Mẹo nhớ, lỗi người Việt hay mắc */
  tip?: string
}

export interface GrammarPoint {
  pattern: string
  meaning: string
  explain: string
  note?: string
  examples: { en: string; vi: string }[]
}

export interface WritingExercise {
  vi: string
  en: string
  /** Các cách viết khác cũng đúng (không cần liệt kê dạng rút gọn I'm / I am) */
  accept?: string[]
  hint?: string
}

export interface Reading {
  title: string
  titleVi: string
  lines: { speaker?: string; en: string; vi: string }[]
  questions: { q: string; options: string[]; answer: number }[]
}

export interface Lesson {
  id: string
  unit: string
  title: string
  titleEn: string
  words: Word[]
  grammar: GrammarPoint[]
  writing: WritingExercise[]
  reading: Reading
}

export interface SrsState {
  box: number
  /** Ngày đến hạn ôn, dạng YYYY-MM-DD */
  due: string
}

export interface WordProgress {
  starred?: boolean
  correct?: number
  wrong?: number
  srs?: SrsState
}

export type StepId = 'words' | 'grammar' | 'practice' | 'writing' | 'reading' | 'dictation'

/** Các cách luyện trong bước Luyện tập và phần Ghép câu của bước Viết câu, lưu điểm riêng để biết đã làm chưa */
export type DrillId = 'flash' | 'pick' | 'listen' | 'type' | 'build'
/** Các chặng của một tình huống ở phần Giao tiếp: nói theo mẫu, đóng vai nhìn chữ, đóng vai tự nhớ, nói như thật */
export type TalkId = 'say' | 'read' | 'recall' | 'real'
export type ScoreId = StepId | DrillId | TalkId | 'translation'

export interface ProgressState {
  words: Record<string, WordProgress>
  /** Các ngày có học, dạng YYYY-MM-DD */
  studyDays: string[]
  daily?: { date: string; count: number }
  /** Điểm cao nhất (0..1) từng bước của từng bài, và từng chặng của từng tình huống giao tiếp (id bắt đầu bằng talk-) */
  scores: Record<string, Partial<Record<ScoreId, number>>>
}

/** Dạng lưu trong localStorage: kèm bản đã đồng bộ lần cuối nếu đang đăng nhập */
export interface StoredProgress extends ProgressState {
  sync?: { uid: string; base: ProgressState }
}

/** Bài nghe chép chính tả theo cấp (src/data/dictation.json) */
export interface DictationPassage {
  id: string
  level: string
  title: string
  titleVi: string
  lines: { en: string; vi: string }[]
  questions: { q: string; options: string[]; answer: number }[]
}

/** "Dịch câu mỗi ngày" (src/data/dich/*.json) */
export type DichPart = 'A' | 'B' | 'C' | 'D' | 'N'

export interface DichItem {
  part: DichPart
  /** Câu tiếng Việt cần dịch */
  vi: string
  /** Gợi ý ngữ pháp, không phải đáp án */
  hint: string
  /** Hình minh họa SVG nhúng sẵn */
  svg?: string
  /** Câu nợ bài mang từ ngày trước */
  from?: number
}

export interface DichVocabWord {
  vi: string
  en?: string
  ipa?: string
  note?: string
  star?: boolean
}

export interface DichListen {
  title?: string
  context?: string
  lines: { speaker?: string; text: string }[]
  questions: { q: string; a?: string }[]
}

export interface DichForm { type: string; form: string; example?: string; vi?: string }
export interface DichUse { title?: string; text?: string; examples?: { en: string; vi?: string }[] }
export interface DichTrap { wrong: string; right: string; why?: string }
export interface DichQuiz { q: string; options: string[]; answer: number; explain?: string }
export interface DichMe {
  topic?: string
  summary?: string
  points?: string[]
  vocab?: { en: string; vi?: string; ipa?: string; ex?: string; exvi?: string }[]
  say?: { en: string; vi?: string }[]
}

export interface DichDay {
  n: number
  date: string
  focus: string
  title: string
  level: string
  intro: string
  topics: Partial<Record<DichPart, string>>
  items: DichItem[]
  vocab?: Partial<Record<DichPart, DichVocabWord[]>>
  listen?: DichListen
  forms?: DichForm[]
  uses?: DichUse[]
  traps?: DichTrap[]
  quiz?: DichQuiz[]
  speak?: string[]
  report?: string[]
  me?: DichMe
}

/** Một dòng trong mục lục src/data/dich/index.json */
export interface DichDayMeta {
  n: number
  date: string
  focus: string
  title: string
  level: string
  items: number
  parts: Partial<Record<DichPart, number>>
  vocab: number
  listen: { lines: number; questions: number } | null
}
