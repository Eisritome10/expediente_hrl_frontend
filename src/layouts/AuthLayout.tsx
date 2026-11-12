import { Outlet } from 'react-router-dom'
import { HospitalIcon } from '@phosphor-icons/react'
import { ThemeToggle } from '@/components/ui/ThemeToggle'

export function AuthLayout() {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-1">
      <aside className="flex flex-col gap-12 bg-gradient-to-br from-chrome-from via-chrome-mid to-chrome-to p-6 text-white sm:px-8 lg:gap-20 lg:px-12 lg:py-14 xl:px-16">
        <div className="mx-auto flex w-full max-w-sm items-center gap-3 lg:max-w-md">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/15">
            <HospitalIcon size={26} weight="bold" aria-hidden />
          </div>
          <div>
            <p className="text-sm font-semibold lg:text-base">Hospital Regional de Loreto</p>
            <p className="mt-1 text-xs leading-relaxed text-white/80 lg:text-sm">
              OADI · Seguimiento de Protocolos de Investigación
            </p>
          </div>
        </div>
        <div className="mx-auto hidden w-full max-w-md lg:my-auto lg:block">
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
