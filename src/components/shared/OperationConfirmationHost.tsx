import { useEffect, useRef, useState } from 'react'
import { Button, Dialog, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from './SharedDialogBody'
import { registerOperationConfirmation } from '@/lib/operation-confirmation'

type Pending = { id: number; message: string; resolve: (accepted: boolean) => void }

export function OperationConfirmationHost() {
  const [pending, setPending] = useState<Pending | null>(null)
  const pendingRef = useRef<Pending | null>(null)
  const requestId = useRef(0)
  useEffect(() => {
    registerOperationConfirmation((message) => new Promise<boolean>((resolve) => {
      const next = { id: ++requestId.current, message, resolve }
      pendingRef.current = next
      setPending(next)
    }))
    return () => {
      registerOperationConfirmation(null)
      const current = pendingRef.current
      pendingRef.current = null
      current?.resolve(false)
    }
  }, [])

  const finish = (accepted: boolean) => {
    const current = pendingRef.current
    if (!current) return
    pendingRef.current = null
    setPending(null)
    current.resolve(accepted)
  }
  return pending ? <OperationConfirmation key={pending.id} message={pending.message} finish={finish} /> : null
}

function OperationConfirmation({ message, finish }: { message: string; finish: (accepted: boolean) => void }) {
  const [remaining, setRemaining] = useState(3)
  const cancelRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const deadline = Date.now() + 3000
    const timer = window.setInterval(() => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 100)
    return () => {
      window.clearInterval(timer)
    }
  }, [])

  return (
    <Dialog title="Confirmar operación" onClose={() => finish(false)} closeButton={false} maxWidth="32rem" footer={
      <Stack direction="row" wrap justify="end" gap={2} className="ex-dialog-actions">
        <Button ref={cancelRef} tone="plain" onClick={() => finish(false)}>Cancelar</Button>
        <Button className="ex-operation-confirm__count" disabled={remaining > 0} onClick={() => { if (remaining === 0) finish(true) }}>
          {remaining > 0 ? `Sí (${remaining})` : 'Sí'}
        </Button>
      </Stack>
    }>
      <SharedDialogBody alert onClose={() => finish(false)} initialFocus={cancelRef}>{message}</SharedDialogBody>
    </Dialog>
  )
}
