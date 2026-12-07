import { z } from 'zod'
import { es } from 'zod/locales'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { applyPreferences, readPreferences } from '@hrl/core-ui'
import '@hrl/core-ui/tokens.css'
import './index.css'
import './styles/app.css'
import { initTheme } from '@/lib/theme'
import { App } from './App.tsx'

z.config({ ...es(), customError: (issue) => issue.code === 'invalid_value' ? 'Selecciona una opción válida.' : undefined })
initTheme()
applyPreferences(readPreferences('hrl.theme_prefs'), 'hrl.theme_prefs')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
