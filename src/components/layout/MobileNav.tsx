import { useEffect } from 'react'
import { XIcon } from '@phosphor-icons/react'
import { Sidebar } from '@/components/layout/Sidebar'
import { Sheet, SheetContent, SheetTitle } from '@/components/shadcn/sheet'
import type { ViewMode } from '@/lib/view-mode'

/**
 * Menú lateral como cajón en pantallas angostas. Sheet gestiona el foco, Esc y el cierre al tocar el fondo.
 */
export function MobileNav({ open, onClose, mode }: { open: boolean; onClose: () => void; mode?: ViewMode }) {
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)')
    const closeOnDesktop = () => {
      if (open && desktop.matches) onClose()
    }

    closeOnDesktop()
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [open, onClose])

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
    >
      <SheetContent side="left" className="lg:hidden" aria-describedby={undefined}>
        <SheetTitle className="sr-only">Menú principal</SheetTitle>
        <div
          className="relative flex h-full w-full"
          onClick={(event) => {
            // Elegir una sección cierra el cajón.
            if ((event.target as HTMLElement).closest('a')) onClose()
          }}
        >
          <Sidebar className="flex w-full" mode={mode} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="absolute top-4 right-3 flex size-10 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
          >
            <XIcon size={20} aria-hidden />
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
