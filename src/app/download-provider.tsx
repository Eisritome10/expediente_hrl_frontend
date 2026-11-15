import { useCallback, useMemo, useRef, useState } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { DownloadContext } from '@/app/download-context'
import { DownloadOverlay } from '@/components/shared/DownloadOverlay'

export function DownloadProvider({ children }: { children: ReactNode }): ReactElement {
  const [state, setState] = useState({ open: false, label: '' })
  const pendingRef = useRef(0)

  const run = useCallback(async <T,>(label: string, task: () => Promise<T>): Promise<T> => {
    pendingRef.current += 1
    setState({ open: true, label })
    try {
      return await task()
    } finally {
      pendingRef.current -= 1
      if (pendingRef.current === 0) setState((s) => ({ ...s, open: false }))
    }
  }, [])

  const api = useMemo(() => ({ run }), [run])

  return (
    <DownloadContext.Provider value={api}>
      {children}
      <DownloadOverlay open={state.open} label={state.label} />
    </DownloadContext.Provider>
  )
}
