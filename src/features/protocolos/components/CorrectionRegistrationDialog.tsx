import { useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { useRegisterCorrection } from '../hooks/useProtocolFiles'
import { ProtocolFileInput } from './ProtocolFileInput'
import { validateProtocolFile } from './protocol-file-rules'
import { canMarkCorrected, canRegisterCorrection, registrationObservations, registrationSelection } from './protocol-correction-submissions'
import { getProtocolErrorMessage } from './protocol-error-messages'
import type { TimelineReview } from './ProtocolReviewTimeline'
import type { CorrectionSubmission, ProtocolStatus } from '@/types/entities'
import type { UserRole } from '@/types/auth'

export function CorrectionRegistrationDialog({ protocolId, status, roles, reviews, submissions, ready, onClose }: {
  protocolId: string
  status: ProtocolStatus
  roles: readonly UserRole[]
  reviews: readonly TimelineReview[]
  submissions: readonly CorrectionSubmission[]
  ready: boolean
  onClose: () => void
}) {
  const formId = useId()
  const mutation = useRegisterCorrection(protocolId)
  const sending = useRef(false)
  const [selected, setSelected] = useState<string[]>([])
  const [detail, setDetail] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [resolution, setResolution] = useState<'IN_REVIEW' | 'ACCEPTED'>('IN_REVIEW')
  const [error, setError] = useState('')
  const { pending, registrable } = registrationObservations(status, reviews, submissions)
  const { stale, coversAll } = registrationSelection(selected, registrable, pending)
  const canAccept = canMarkCorrected(status, roles)
  const unavailable = !ready || !canRegisterCorrection(status, roles)
  const invalidResolution = resolution === 'ACCEPTED' && !canAccept
  const locked = mutation.isPending
  function close() {
    if (!sending.current && !mutation.isPending) onClose()
  }
  async function send() {
    if (sending.current || mutation.isPending) return
    const message = unavailable ? 'No se puede confirmar la disponibilidad de las observaciones. Actualiza el protocolo antes de registrar.'
      : stale ? 'Algunas observaciones seleccionadas ya no están disponibles. Revisa y retira esas selecciones antes de registrar.'
        : invalidResolution ? 'Ya no tienes permiso para marcar estas observaciones como corregidas. Elige dejar en revisión.'
          : !selected.length ? 'Selecciona al menos una observación.'
            : !detail.trim() ? 'Describe la subsanación.'
              : detail.trim().length > 2000 ? 'El detalle debe tener como máximo 2000 caracteres.'
                : file ? validateProtocolFile(file, 'attachment') : null
    if (message) { setError(message); return }
    sending.current = true
    setError('')
    try {
      await mutation.mutateAsync({ observationIds: [...selected], detail: detail.trim(), resolution, file: file ?? undefined })
      onClose()
    } catch (error) {
      setError(getProtocolErrorMessage(error))
    } finally { sending.current = false }
  }
  return <FormDialog title="Registrar subsanación" description="Registra una subsanación recibida por correo u otro medio para una o varias observaciones." onClose={close} dismissible={!locked} size="lg" footer={<div className="flex flex-wrap justify-end gap-2">
    <Button type="button" variant="ghost" className="min-h-11" disabled={locked} onClick={close}>Cancelar</Button>
    <Button type="submit" form={formId} className="h-auto min-h-11 whitespace-normal" loading={locked} disabled={locked || unavailable || stale || invalidResolution}>Registrar subsanación</Button>
  </div>}>
    <form id={formId} className="grid min-w-0 gap-5 [overflow-wrap:anywhere]" onSubmit={event => { event.preventDefault(); void send() }}>
      {error && <FormAlert>{error}</FormAlert>}
      {unavailable && !locked && <FormAlert>No se puede confirmar que estas observaciones sigan disponibles. Conservamos el formulario; revisa el protocolo actualizado antes de registrar.</FormAlert>}
      {stale && !locked && <FormAlert>Hay observaciones seleccionadas que ya no están disponibles. Retira esas selecciones para continuar; no se enviará una selección parcial automáticamente.</FormAlert>}
      {invalidResolution && !locked && <FormAlert>Ya no puedes marcar como corregidas. Elige dejar en revisión para continuar.</FormAlert>}
      <fieldset className="grid min-w-0 gap-3" disabled={locked}><legend className="mb-2 font-semibold">Observaciones pendientes (selecciona al menos una)</legend>
        {registrable.map((observation, index) => <label key={observation.id} className="flex min-h-11 cursor-pointer items-start gap-3 bg-muted p-3">
          <Checkbox className="mt-1" checked={selected.includes(observation.id)} disabled={locked} onCheckedChange={checked => setSelected(current => checked === true ? [...new Set([...current, observation.id])] : current.filter(id => id !== observation.id))} />
          <span className="min-w-0 whitespace-pre-wrap"><strong>{observation.type?.name ?? `Observación ${index + 1}`}</strong><br />{observation.text}</span>
        </label>)}
        {selected.filter(id => !registrable.some(observation => observation.id === id)).map(id => <label key={id} className="flex min-h-11 items-start gap-3 bg-muted p-3">
          <Checkbox className="mt-1" checked disabled={locked} onCheckedChange={() => setSelected(current => current.filter(value => value !== id))} />
          <span className="min-w-0">Observación ya no disponible ({id}). Desmarca para retirarla.</span>
        </label>)}
        {!registrable.length && <p>No hay observaciones disponibles para registrar.</p>}
      </fieldset>
      <div className="grid gap-2"><label htmlFor={`${formId}-detail`} className="font-semibold">Detalle de la subsanación</label><Textarea id={`${formId}-detail`} value={detail} onChange={event => setDetail(event.target.value)} maxLength={2000} required rows={4} disabled={locked} /></div>
      <ProtocolFileInput label="Documento de la subsanación (opcional)" value={file} onChange={setFile} uploading={locked} />
      <fieldset className="grid gap-2" disabled={locked}><legend className="mb-2 font-semibold">Resultado del registro</legend>
        <label className="flex min-h-11 items-center gap-3"><input type="radio" name={`${formId}-resolution`} checked={resolution === 'IN_REVIEW'} onChange={() => setResolution('IN_REVIEW')} />Dejar en revisión</label>
        {canAccept && <label className="flex min-h-11 items-center gap-3"><input type="radio" name={`${formId}-resolution`} checked={resolution === 'ACCEPTED'} onChange={() => setResolution('ACCEPTED')} />Marcar como corregidas</label>}
      </fieldset>
      {resolution === 'ACCEPTED' && canAccept && ready && coversAll && <p role="status" className="bg-muted p-4 text-sm">Se resolverán todas las observaciones pendientes del comité en etapa. Cambiará el estado del protocolo y se enviará un correo al investigador.</p>}
    </form>
  </FormDialog>
}
