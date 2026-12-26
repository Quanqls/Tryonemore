/**
 * Cấu hình Firebase đọc từ biến môi trường VITE_FIREBASE_* (xem .env.example).
 * Chưa cấu hình thì app vẫn chạy bình thường, chỉ lưu trên máy.
 */
const env = import.meta.env as Record<string, string | undefined>

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

export const isFirebaseConfigured = Object.values(firebaseConfig).every(Boolean)

const MESSAGES: Record<string, string> = {
  'auth/too-many-requests': 'Bạn thử quá nhiều lần. Hãy đợi một lát rồi thử lại.',
  'auth/network-request-failed': 'Không kết nối được mạng. Hãy kiểm tra mạng rồi thử lại.',
  'auth/popup-blocked': 'Trình duyệt đã chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên rồi thử lại.',
  'auth/popup-closed-by-user': 'Cửa sổ đăng nhập đã đóng trước khi xong. Bạn có thể thử lại.',
  'auth/cancelled-popup-request': 'Cửa sổ đăng nhập đã đóng trước khi xong. Bạn có thể thử lại.',
  'auth/unauthorized-domain': 'Tên miền này chưa được phép đăng nhập (thêm vào Authorized domains trong Firebase).',
  'auth/operation-not-allowed': 'Đăng nhập Google chưa được bật trong Firebase.',
  'auth/invalid-api-key': 'Cấu hình Firebase không đúng (API key).',
  'permission-denied': 'Tài khoản không có quyền lưu tiến độ (kiểm tra Firestore rules).',
  unavailable: 'Không kết nối được máy chủ. Tiến độ vẫn được lưu trên máy này.',
  'resource-exhausted': 'Máy chủ đã hết lượt dùng hôm nay. Tiến độ vẫn được lưu trên máy này.',
}

export function cloudErrorMessage(e: unknown): string {
  const code = String((e as { code?: unknown } | null)?.code ?? '')
  if (MESSAGES[code]) return MESSAGES[code]
  if (code.startsWith('auth/api-key')) return MESSAGES['auth/invalid-api-key']
  return e instanceof Error ? e.message : 'Có lỗi khi kết nối tài khoản. Hãy thử lại.'
}
