import '@/services/install' // phải nạp trước để không lỡ sự kiện cho phép cài app
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './assets/fonts/fonts.css'
import './index.css'
import { App } from './App'
import { registerServiceWorker } from '@/services/update'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

registerServiceWorker()
