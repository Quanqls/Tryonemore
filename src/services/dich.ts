import index from '@/data/dich/index.json'
import type { DichDay, DichDayMeta, DichPart } from '@/types'

/** Mục lục 100 ngày "Dịch câu mỗi ngày" (ngày 001–100) */
export const DICH_DAYS = index as DichDayMeta[]

/** Các phần của một ngày, theo thứ tự hiển thị */
export const DICH_PARTS: DichPart[] = ['N', 'A', 'B', 'C', 'D']

export const DICH_PART_TITLE: Record<DichPart, string> = {
  A: 'Phần A — Đời sống',
  B: 'Phần B — Công việc & kỹ thuật',
  C: 'Phần C — Giao tiếp & báo cáo',
  D: 'Phần D — Luyện ngữ pháp',
  N: 'Nợ bài — câu bỏ trống từ ngày trước',
}

export const dichMeta = (n: number | string) => DICH_DAYS.find((d) => d.n === Number(n))

/** Khoá điểm trong progress.scores cho một ngày dịch */
export const dichScoreKey = (n: number) => `dich-${String(n).padStart(3, '0')}`

// Từng ngày là một tệp JSON riêng, chỉ tải khi mở ngày đó
const loaders = import.meta.glob<DichDay>('../data/dich/[0-9]*.json', { import: 'default' })

export async function loadDichDay(n: number | string): Promise<DichDay | undefined> {
  const meta = dichMeta(n)
  if (!meta) return undefined
  const load = loaders[`../data/dich/${String(meta.n).padStart(3, '0')}.json`]
  return load ? load() : undefined
}

/** "2026-11-08" → "08/11/2026" */
export const formatDichDate = (iso: string) => iso.split('-').reverse().join('/')
