import { z } from 'zod'
import { es } from 'zod/locales'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { initTheme } from '@/lib/theme'
import { App } from './App.tsx'

z.config({ ...es(), customError: (issue) => issue.code === 'invalid_value' ? 'Selecciona una opción válida.' : undefined })
initTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
