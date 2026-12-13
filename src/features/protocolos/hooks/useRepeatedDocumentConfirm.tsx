import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { RepeatedDocumentDialog } from '@/features/protocolos/components/RepeatedDocumentDialog'
import type { RepeatedDocumentSource } from '@/features/protocolos/components/document-repeat'

interface PendingRepeatedConfirm {
  id: number
  label: string
  source: RepeatedDocumentSource
  resolve: (value: boolean) => void
}

let nextRequestId = 0

/**
 * Abre el diálogo de documento repetido y resuelve `true` solo si se confirma tras la
 * espera. Cerrar, pulsar Escape, abrir otra confirmación o desmontar resuelve `false`.
 */
export function useRepeatedDocumentConfirm(): {
  confirmRepeated(label: string, source?: RepeatedDocumentSource): Promise<boolean>
  dialog: ReactNode
} {
  const [request, setRequest] = useState<PendingRepeatedConfirm | null>(null)
  const pending = useRef<PendingRepeatedConfirm | null>(null)

  const finish = useCallback((result: boolean) => {
    const current = pending.current
    if (!current) return
    pending.current = null
    setRequest(null)
    current.resolve(result)
  }, [])

  const confirmRepeated = useCallback((label: string, source: RepeatedDocumentSource = 'file') => {
    const previous = pending.current
    if (previous) {
      pending.current = null
      previous.resolve(false)
    }
    return new Promise<boolean>((resolve) => {
      const next: PendingRepeatedConfirm = { id: ++nextRequestId, label, source, resolve }
      pending.current = next
      setRequest(next)
    })
  }, [])

  useEffect(() => () => {
    const current = pending.current
    pending.current = null
    current?.resolve(false)
  }, [])

  const dialog = request ? (
    <RepeatedDocumentDialog
      key={request.id}
      label={request.label}
      source={request.source}
      onCancel={() => finish(false)}
      onConfirm={() => finish(true)}
    />
  ) : null

  return { confirmRepeated, dialog }
}
