import { useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { DesktopSidebar } from '@/components/layout/Sidebar'
import { SidebarProvider } from '@/components/shadcn/sidebar'
import { MobileNav } from '@/components/layout/MobileNav'
import { ResearcherTopbar } from '@/components/layout/ResearcherTopbar'

export function ResearcherLayout() {
  const location = useLocation()
  const contentRef = useRef<HTMLDivElement>(null)
  const [navOpen, setNavOpen] = useState(false)

  useGSAP(
    () => {
      if (!contentRef.current) return
      gsap.fromTo(contentRef.current, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out' })
    },
    { dependencies: [location.pathname], scope: contentRef },
  )

  return (
    <SidebarProvider>
      <div className="flex h-dvh bg-surface-muted">
        <DesktopSidebar mode="researcher" />
        <div className="flex min-w-0 flex-1 flex-col">
          <ResearcherTopbar onOpenNav={() => setNavOpen(true)} />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div ref={contentRef} className="mx-auto w-full max-w-5xl">
              <Outlet />
            </div>
          </main>
        </div>
        <MobileNav mode="researcher" open={navOpen} onClose={() => setNavOpen(false)} />
      </div>
    </SidebarProvider>
  )
}
