import data from '@/data/talk.json'
import { LESSONS, levelOf, lessonNumber } from '@/services/lessons'
import { shuffle } from '@/services/quiz'
import type { Lesson } from '@/types'

export interface TalkPhrase {
  en: string
  vi: string
  tip?: string
}

export interface TalkLine {
  /** Lượt của người học */
  me?: boolean
  /** Có [chỗ trống] thì người học thay bằng thông tin của mình */
  en: string
  vi: string
  /** Việc cần làm ở lượt này, thay cho câu dịch khi nói như thật */
  goal?: string
  accept?: string[]
  /** Các ý bắt buộc phải có, mỗi ý gồm vài từ thay thế nhau, cách nhau bằng dấu | */
  key?: string[]
}

export interface Scene {
  id: string
  level: string
  icon: string
  title: string
  titleEn: string
  scene: string
  them: string
  phrases: TalkPhrase[]
  lines: TalkLine[]
}

export const SCENES = data.scenes as Scene[]
export const QUICK_ID = 'talk-quick'

/** Phản xạ: vài câu hỏi thường gặp, mỗi lượt lấy ngẫu nhiên */
export const quickLines = (count: number): TalkLine[] =>
  shuffle(data.quick).slice(0, count).flatMap((x) => [
    { en: x.q, vi: x.qvi },
    { me: true, en: x.en, vi: x.vi, goal: 'Trả lời theo ý của bạn', accept: x.accept, key: x.key },
  ])

const rolesOf = (l: Lesson) => [...new Set(l.reading.lines.map((x) => x.speaker).filter((s): s is string => !!s))]

/** Hội thoại có từ hai người nói trong các bài học, dùng để đóng vai */
export const LESSON_TALKS = LESSONS.filter((l) => rolesOf(l).length >= 2)
export const canRolePlay = (l: Lesson) => rolesOf(l).length >= 2

/** Biến bài đọc thành tình huống, người học đóng vai `role` */
export function lessonScene(l: Lesson, role?: string): { scene: Scene; roles: string[]; role: string } {
  const roles = rolesOf(l)
  // Mặc định là người nói thứ hai: thường là người trả lời, và đối phương mở lời trước
  const mine = role && roles.includes(role) ? role : roles[1]
  const { lines, title, titleVi } = l.reading
  return {
    roles,
    role: mine,
    scene: {
      id: l.id,
      level: levelOf(l),
      icon: 'chat',
      title: titleVi,
      titleEn: title,
      scene: `Hội thoại trong Bài ${lessonNumber(l)}: ${l.title}.`,
      them: roles.filter((r) => r !== mine).join(', '),
      phrases: lines.filter((x) => x.speaker === mine).map(({ en, vi }) => ({ en, vi })),
      lines: lines.map((x) => ({ me: x.speaker === mine, en: x.en, vi: x.vi })),
    },
  }
}
