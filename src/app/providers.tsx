import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { IconSprite } from '@hrl/core-ui'
import { OperationConfirmationHost } from '@/components/shared/OperationConfirmationHost'
import { NotifyHost } from '@/components/shared/NotifyHost'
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
    <div className="hrl-nuevo ex-root">
      <IconSprite />
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <DownloadProvider>{children}</DownloadProvider>
          </AuthProvider>
          <NotifyHost />
          <OperationConfirmationHost />
        </TooltipProvider>
      </QueryClientProvider>
    </div>
  )
}
