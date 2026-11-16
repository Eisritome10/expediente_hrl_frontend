import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@hrl/core-ui/tokens.css';
import './styles/app.css'
import { App } from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
