import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ComponentProps, FocusEvent, KeyboardEvent, PointerEvent, ReactNode } from 'react'
import { cn } from '@/lib/cn'

const STORAGE_KEY = 'hrl.sidebar.pinned'
const OPEN_DELAY_MS = 150
const CLOSE_DELAY_MS = 280

export interface SidebarContextValue {
  /** Fijado por la persona: ocupa espacio en el layout y se persiste. */
  pinned: boolean
  /** Visualmente ancho (w-64): pinned || abierto por hover/foco. */
  expanded: boolean
  /** Expandido sin estar fijado: panel flotante sobre el contenido. */
  floating: boolean
  setPinned: (next: boolean) => void
  togglePinned: () => void
  /** Arma la apertura tras OPEN_DELAY_MS (cancela un cierre pendiente). */
  openHover: () => void
  /** Arma el cierre tras CLOSE_DELAY_MS (cancela una apertura pendiente). */
  closeHover: () => void
  /** Abre ya, sin delay (foco de teclado). */
  openNow: () => void
  /** Cierra ya, sin delay (Escape). */
  closeNow: () => void
}

const SidebarContext = createContext<SidebarContextValue | null>(null)

export function SidebarProvider({
  children,
  defaultPinned = true,
}: {
  children: ReactNode
  defaultPinned?: boolean
}) {
  const [pinned, setPinnedState] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored === '1') return true
      if (stored === '0') return false
    } catch {
      // El estado funciona también cuando el almacenamiento no está disponible.
    }
    return defaultPinned
  })
  const [hoverOpen, setHoverOpen] = useState(false)
  const openTimer = useRef<number | undefined>(undefined)
  const closeTimer = useRef<number | undefined>(undefined)

  const clearTimers = useCallback(() => {
    window.clearTimeout(openTimer.current)
    window.clearTimeout(closeTimer.current)
    openTimer.current = undefined
    closeTimer.current = undefined
  }, [])

  const setPinned = useCallback((next: boolean) => {
    setPinnedState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next ? '1' : '0')
    } catch {
      // La persistencia es opcional; el estado en memoria se conserva.
    }
  }, [])

  const togglePinned = useCallback(() => setPinned(!pinned), [pinned, setPinned])

  const openHover = useCallback(() => {
    clearTimers()
    openTimer.current = window.setTimeout(() => setHoverOpen(true), OPEN_DELAY_MS)
  }, [clearTimers])

  const closeHover = useCallback(() => {
    clearTimers()
    closeTimer.current = window.setTimeout(() => setHoverOpen(false), CLOSE_DELAY_MS)
  }, [clearTimers])

  const openNow = useCallback(() => {
    clearTimers()
    setHoverOpen(true)
  }, [clearTimers])

  const closeNow = useCallback(() => {
    clearTimers()
    setHoverOpen(false)
  }, [clearTimers])

  useEffect(() => clearTimers, [clearTimers])

  const expanded = pinned || hoverOpen
  const floating = expanded && !pinned
  const value = useMemo<SidebarContextValue>(() => ({
    pinned,
    expanded,
    floating,
    setPinned,
    togglePinned,
    openHover,
    closeHover,
    openNow,
    closeNow,
  }), [pinned, expanded, floating, setPinned, togglePinned, openHover, closeHover, openNow, closeNow])

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
}

export function useSidebar(): SidebarContextValue {
  const context = useContext(SidebarContext)
  if (!context) {
    throw new Error('useSidebar debe usarse dentro de <SidebarProvider>')
  }
  return context
}

export function Sidebar({
  className,
  children,
  ...props
}: Omit<ComponentProps<'aside'>, 'onPointerEnter' | 'onPointerLeave' | 'onFocus' | 'onBlur' | 'onKeyDown'>) {
  const { pinned, expanded, floating, openHover, closeHover, openNow, closeNow } = useSidebar()

  return (
    <div
      data-slot="sidebar-gap"
      className={cn(
        'relative hidden shrink-0 transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block',
        pinned ? 'w-[17rem]' : 'w-20',
      )}
    >
      <aside
        {...props}
        data-slot="sidebar"
        data-state={expanded ? 'expanded' : 'collapsed'}
        data-floating={floating}
        className={cn(
          'absolute inset-y-2 left-2 z-30 overflow-hidden rounded-2xl border border-white/10 shadow-lg transition-[width,box-shadow] duration-200 ease-out motion-reduce:transition-none',
          expanded ? 'w-64' : 'w-16',
          floating && 'shadow-2xl',
          className,
        )}
        onPointerEnter={(event: PointerEvent<HTMLElement>) => {
          if (event.pointerType === 'mouse') openHover()
        }}
        onPointerLeave={(event: PointerEvent<HTMLElement>) => {
          if (event.pointerType === 'mouse' && !event.currentTarget.querySelector(':focus-visible')) {
            closeHover()
          }
        }}
        onFocus={(event: FocusEvent<HTMLElement>) => {
          if ((event.target as HTMLElement).matches(':focus-visible')) openNow()
        }}
        onBlur={(event: FocusEvent<HTMLElement>) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeHover()
        }}
        onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
          if (event.key === 'Escape') closeNow()
        }}
      >
        {children}
      </aside>
    </div>
  )
}

export function SidebarTrigger(props: ComponentProps<'button'>) {
  const { pinned, togglePinned } = useSidebar()
  const { onClick, ...rest } = props

  return (
    <button
      type="button"
      {...rest}
      data-slot="sidebar-trigger"
      aria-pressed={pinned}
      onClick={(event) => {
        onClick?.(event)
        togglePinned()
      }}
    />
  )
}
