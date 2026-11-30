import { useEffect, useRef, useState } from 'react'
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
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
  const [previous] = useState(() => document.activeElement instanceof HTMLElement ? document.activeElement : null)
  const content = useRef<HTMLDivElement>(null)
  const mounted = useRef(false)
  const cancel = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    mounted.current = true
    const deadline = Date.now() + 3000
    const timer = window.setInterval(() => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 100)
    return () => {
      mounted.current = false
      window.clearInterval(timer)
      queueMicrotask(() => {
        if (!mounted.current && previous?.isConnected) previous.focus()
      })
    }
  }, [previous])

  return (
    <AlertDialog open onOpenChange={(open) => { if (!open) finish(false) }}>
      <AlertDialogContent ref={content} onOpenAutoFocus={(event) => {
        event.preventDefault()
        cancel.current?.focus()
      }} onCloseAutoFocus={(event) => {
        event.preventDefault()
        if (!content.current?.isConnected && previous?.isConnected) previous.focus()
      }}>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirmar operación</AlertDialogTitle>
          <AlertDialogDescription>{message}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button ref={cancel} type="button" variant="ghost" onClick={() => finish(false)}>Cancelar</Button>
          <Button type="button" className="font-mono tabular-nums" disabled={remaining > 0} onClick={() => { if (remaining === 0) finish(true) }}>
            {remaining > 0 ? `Sí (${remaining})` : 'Sí'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
