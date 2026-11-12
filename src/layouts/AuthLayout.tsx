import { Outlet } from 'react-router-dom'
import { ThemeToggle } from '@/components/ui/ThemeToggle'

export function AuthLayout() {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1">
      <aside className="relative flex flex-col gap-12 overflow-hidden p-6 text-white sm:px-8 lg:gap-20 lg:px-12 lg:py-14 xl:px-16">
        <img src="/hospital-facade.jpg" alt="" aria-hidden className="absolute inset-0 size-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-black/60" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-chrome-from/70 via-chrome-mid/70 to-chrome-to/70" />
        <div className="relative mx-auto flex w-full max-w-sm items-center gap-3 lg:max-w-md">
          <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/15">
            <img src="/logo-hrl.png" alt="Hospital Regional de Loreto" className="size-full rounded-full object-contain" />
          </div>
          <div>
            <p className="text-sm font-semibold lg:text-base">Hospital Regional de Loreto</p>
            <p className="mt-1 text-xs leading-relaxed text-white/80 lg:text-sm">
              OADI · Seguimiento de Protocolos de Investigación
            </p>
          </div>
        </div>
        <div className="relative mx-auto hidden w-full max-w-md lg:my-auto lg:block">
          <h2 className="text-3xl leading-snug font-semibold">
            Registra y da seguimiento a tus protocolos de investigación.
          </h2>
          <ul className="mt-8 list-disc space-y-4 pl-5 text-sm leading-relaxed text-white/80">
            <li>Seguimiento de expedientes</li>
            <li>Comunicación con el comité</li>
            <li>Estado de los protocolos</li>
          </ul>
        </div>
      </aside>
      <main className="relative flex min-w-0 items-center justify-center bg-surface px-6 pt-20 pb-12 sm:px-8 lg:px-12 lg:py-20">
        <ThemeToggle tone="default" className="absolute top-4 right-4" />
        <div className="w-full max-w-sm">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
