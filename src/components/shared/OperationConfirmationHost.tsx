import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button, Stack } from '@hrl/core-ui'
import { registerOperationConfirmation } from '@/lib/operation-confirmation'

type Pending = { message: string; resolve: (accepted: boolean) => void }
export function OperationConfirmationHost() {
  const [pending, setPending] = useState<Pending | null>(null)
  const [remaining, setRemaining] = useState(3)
  const pendingRef = useRef<Pending | null>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    registerOperationConfirmation((message) => new Promise<boolean>((resolve) => {
      const next = { message, resolve }
      pendingRef.current = next
      setRemaining(3)
      setPending(next)
    }))
    return () => { registerOperationConfirmation(null); pendingRef.current?.resolve(false) }
  }, [])
  useEffect(() => {
    if (!pending) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    cardRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
    const deadline = Date.now() + 3000
    const timer = window.setInterval(() => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 100)
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { pendingRef.current = null; setPending(null); pending.resolve(false) }
      if (event.key === 'Tab') {
        const buttons = Array.from(cardRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
        if (!buttons.length) return
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
        if (index < 0 || (!event.shiftKey && index === buttons.length - 1) || (event.shiftKey && index === 0)) {
          event.preventDefault(); (event.shiftKey ? buttons[buttons.length - 1] : buttons[0]).focus()
        }
      }
    }
    document.addEventListener('keydown', escape)
    return () => { window.clearInterval(timer); document.removeEventListener('keydown', escape); if (previous?.isConnected) previous.focus() }
  }, [pending])
  if (!pending) return null
  const finish = (accepted: boolean) => { pendingRef.current = null; setPending(null); pending.resolve(accepted) }
  return createPortal(<div className="hrl-portal ex-operation-confirmation" role="alertdialog" aria-modal="true" aria-labelledby="operation-confirmation-title">
    <div ref={cardRef} className="ex-operation-confirmation__card">
      <strong id="operation-confirmation-title">Confirmar operación</strong>
      <p>{pending.message}</p>
      <Stack direction="row" justify="end" gap={2}>
        <Button type="button" tone="ghost" onClick={() => finish(false)}>Cancelar</Button>
        <Button type="button" disabled={remaining > 0} onClick={() => finish(true)}>{remaining > 0 ? `Sí (${remaining})` : 'Sí'}</Button>
      </Stack>
    </div>
  </div>, document.body)
}
