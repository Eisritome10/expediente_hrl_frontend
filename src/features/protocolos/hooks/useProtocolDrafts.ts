import { useCallback, useEffect, useState } from 'react'
import { listProtocolDrafts, protocolDraftKey, type ProtocolDraftList } from '@/features/protocolos/components/protocol-wizard-draft'

const EMPTY: ProtocolDraftList = { status: 'ok', drafts: [], invalid: [] }

export function useProtocolDrafts(userId: string | undefined) {
  const [snapshot, setSnapshot] = useState<{ userId: string; result: ProtocolDraftList } | null>(null)
  const refresh = useCallback(() => {
    if (userId) setSnapshot({ userId, result: listProtocolDrafts(userId) })
  }, [userId])
  useEffect(() => {
    let active = true
    // Esperar al guardado del wizard al desmontar, también bajo StrictMode.
    queueMicrotask(() => { if (active) refresh() })
    const onStorage = (event: StorageEvent) => {
      if (!userId) return
      const key = protocolDraftKey(userId, 'actual')
      if (event.key !== null && event.key !== key && !event.key.startsWith(`${key}.`)) return
      try {
        if (event.storageArea !== window.localStorage) return
      } catch {
        refresh()
        return
      }
      refresh()
    }
    window.addEventListener('storage', onStorage)
    return () => {
      active = false
      window.removeEventListener('storage', onStorage)
    }
  }, [userId, refresh])
  const current = snapshot && snapshot.userId === userId ? snapshot.result : null
  return { result: current ?? EMPTY, loading: !!userId && current === null, refresh }
}
