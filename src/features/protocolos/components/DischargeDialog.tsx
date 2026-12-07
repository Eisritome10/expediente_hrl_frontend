import { useId, useRef, useState } from 'react'
import { Button, Stack } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { useRegisterCorrection, useSubmitDischarge } from '../hooks/useProtocolFiles'
import { getProtocolErrorMessage } from './protocol-error-messages'

export function DischargeDialog({ protocolId, observationId, staff = false, onClose }: { protocolId: string; observationId: string; staff?: boolean; onClose: () => void }) {
  const id = useId()
  const [detail, setDetail] = useState('')
  const [error, setError] = useState('')
  const sending = useRef(false)
  const discharge = useSubmitDischarge(protocolId)
  const registration = useRegisterCorrection(protocolId)
  const busy = discharge.isPending || registration.isPending
  async function submit() {
    if (sending.current || busy) return
    if (!detail.trim() || detail.trim().length > 2000) { setError('Escribe el detalle del descargo (máximo 2000 caracteres).'); return }
    sending.current = true
    setError('')
    try {
      if (staff) await registration.mutateAsync({ kind: 'DISCHARGE', detail: detail.trim(), observationIds: [observationId], resolution: 'IN_REVIEW', entries: [] })
      else await discharge.mutateAsync({ observationId, detail: detail.trim() })
      onClose()
    } catch (failure) { setError(getProtocolErrorMessage(failure)) }
    finally { sending.current = false }
  }
  return <FormDialog title={staff ? 'Registrar descargo recibido' : 'Presentar descargo'} description="Úsalo si consideras que la observación no corresponde o ya fue atendida; el comité lo revisará." onClose={onClose} dismissible={!busy} footer={<Stack direction="row" wrap justify="end" gap={2}><Button type="button" tone="plain" className="ex-protocolo-review__action" disabled={busy} onClick={onClose}>Cancelar</Button><Button type="submit" form={id} className="ex-protocolo-review__action" loading={busy} loadingText="Enviar descargo" disabled={busy}>Enviar descargo</Button></Stack>}>
    <form className="ex-protocolo-review__discharge" id={id} noValidate onSubmit={event => { event.preventDefault(); void submit() }}>
      {error && <FormAlert>{error}</FormAlert>}
      <label htmlFor={`${id}-detail`} className="ex-form-label">Detalle del descargo</label>
      {/* hrl-nativo: el kit no ofrece textarea con id y contador asociado. */}
      <textarea className="ex-textarea" id={`${id}-detail`} value={detail} onChange={event => setDetail(event.target.value)} required maxLength={2000} rows={6} disabled={busy} aria-describedby={`${id}-count`} />
      <p id={`${id}-count`} className="ex-protocolo-review__hint">{detail.length}/2000 caracteres</p>
    </form>
  </FormDialog>
}
