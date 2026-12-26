import images from '@/data/word-images.json'

// Hình từ vựng: public/words/<id từ>.webp. Danh sách ở src/data/word-images.json:
// clear = nhìn là đoán được đúng một từ, dùng được cho câu "chọn hình"; other = chỉ để minh hoạ.
const CLEAR = new Set(images.clear)
const ALL = new Set([...images.clear, ...images.other])

export const wordImage = (id: string) => (ALL.has(id) ? `${import.meta.env.BASE_URL}words/${id}.webp` : undefined)
export const hasClearImage = (id: string) => CLEAR.has(id)
