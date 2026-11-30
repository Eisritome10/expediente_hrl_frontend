import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { OperationConfirmationHost } from '@/components/shared/OperationConfirmationHost'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { DownloadProvider } from '@/app/download-provider'
import { AuthProvider } from '@/hooks/useAuth'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
})

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <DownloadProvider>{children}</DownloadProvider>
        </AuthProvider>
        <Toaster closeButton containerAriaLabel="Notificaciones" toastOptions={{ closeButtonAriaLabel: 'Cerrar notificación' }} />
        <OperationConfirmationHost />
      </TooltipProvider>
    </QueryClientProvider>
  )
}
