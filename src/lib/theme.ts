import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

export const THEME_KEY = 'hrl.theme'

let themeObserver: MutationObserver | undefined

function syncLegacyTheme(): void {
  const root = document.documentElement
  const theme = root.dataset.temaHrl === 'oscuro' ? 'dark' : 'light'
  if (root.dataset.theme !== theme) root.dataset.theme = theme
  if (root.style.colorScheme !== theme) root.style.colorScheme = theme
}

function storedTheme(): Theme | undefined {
  try {
    const stored = localStorage.getItem(THEME_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // La preferencia del sistema funciona también sin almacenamiento.
  }
}

export function readTheme(): Theme {
  return storedTheme() ?? (
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  )
}

export function applyTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // El cambio visual se conserva aunque no se pueda persistir.
  }
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.temaHrl = theme === 'dark' ? 'oscuro' : 'claro'
  root.dataset.theme = theme
  root.style.colorScheme = theme
}

export function initTheme(): void {
  applyTheme(readTheme())
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined' || themeObserver) return
  themeObserver = new MutationObserver(syncLegacyTheme)
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema-hrl'] })
}

function getSnapshot(): Theme {
  if (typeof document !== 'undefined') {
    const theme = document.documentElement.dataset.temaHrl
    if (theme === 'claro' || theme === 'oscuro') return theme === 'oscuro' ? 'dark' : 'light'
  }
  return readTheme()
}

function subscribe(onChange: () => void): () => void {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return () => {}
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema-hrl'] })
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY || event.key === null) {
      applyTheme(readTheme())
      onChange()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    observer.disconnect()
    window.removeEventListener('storage', onStorage)
  }
}

function getServerSnapshot(): Theme {
  return 'light'
}

function toggleTheme(): void {
  applyTheme(getSnapshot() === 'dark' ? 'light' : 'dark')
}

export function useTheme(): { theme: Theme; setTheme(t: Theme): void; toggleTheme(): void } {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  return { theme, setTheme: applyTheme, toggleTheme }
}
