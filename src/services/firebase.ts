/** Chỗ duy nhất gọi Firebase SDK. Nặng nên chỉ nạp bằng import() (xem useCloud.tsx). */
import { initializeApp } from 'firebase/app'
import { GoogleAuthProvider, connectAuthEmulator, getAuth, onAuthStateChanged, signInWithPopup, signOut as fbSignOut } from 'firebase/auth'
import { connectFirestoreEmulator, doc, getFirestore, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore'
import { firebaseConfig } from '@/services/firebaseConfig'
import type { CloudDoc } from '@/services/sync'

export interface CloudUser {
  uid: string
  email: string | null
  name: string | null
  photo: string | null
}

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
auth.languageCode = 'vi'
const db = getFirestore(app)

// Chạy thử với Firebase emulator, chỉ khi dev
if (import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}

/** Mã của tab này, để bỏ qua thông báo về bản do chính mình ghi */
const CLIENT_ID = crypto.randomUUID()

export const watchUser = (cb: (u: CloudUser | null) => void) =>
  onAuthStateChanged(auth, (u) => cb(u && { uid: u.uid, email: u.email, name: u.displayName, photo: u.photoURL }))

export async function signInGoogle() {
  const provider = new GoogleAuthProvider()
  // Luôn cho chọn tài khoản, để máy dùng chung không tự vào tài khoản của người trước
  provider.setCustomParameters({ prompt: 'select_account' })
  await signInWithPopup(auth, provider)
}

export const signOut = () => fbSignOut(auth)

/** users/{uid} = { progress: chuỗi JSON, clientId, updatedAt } */
export function userDoc(uid: string): CloudDoc & { watch: (onChange: () => void, onError: (e: unknown) => void) => () => void } {
  const ref = doc(db, 'users', uid)
  return {
    transact: (next) =>
      runTransaction(db, async (tx) => {
        const snap = await tx.get(ref)
        const out = next(snap.exists() ? String(snap.get('progress')) : null)
        if (out !== null) tx.set(ref, { progress: out, clientId: CLIENT_ID, updatedAt: serverTimestamp() })
      }),
    watch: (onChange, onError) =>
      onSnapshot(
        ref,
        (snap) => {
          if (snap.get('clientId') !== CLIENT_ID) onChange()
        },
        onError,
      ),
  }
}
