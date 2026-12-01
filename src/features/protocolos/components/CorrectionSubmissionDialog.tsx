import { useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { ProtocolFileInput } from './ProtocolFileInput'
import { validateProtocolFile } from './protocol-file-rules'
import { useSubmitCorrection } from '@/features/protocolos/hooks/useProtocolFiles'
import type { ResearcherProtocolReview } from '@/types/entities'
import { correctionSelection, correctionSelectionError } from './correction-selection'
import { ObservationReports } from './ObservationReports'

export function CorrectionSubmissionDialog({ protocolId, reviews, onClose, initialObservationId, correctableIds }: { protocolId: string; reviews: ResearcherProtocolReview[]; onClose: () => void; initialObservationId?: string; correctableIds: ReadonlySet<string> }) {
  const formId = useId()
  const [selected, setSelected] = useState<string[]>(initialObservationId ? [initialObservationId] : [])
  const [detail, setDetail] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const sending = useRef(false)
  const submit = useSubmitCorrection(protocolId)
  const focused = initialObservationId !== undefined
  const observations = reviews.flatMap((review) => review.observations.flatMap((observation) => observation.id && correctableIds.has(observation.id) && !observation.resolvedAt && (!focused || observation.id === initialObservationId) ? [{ ...observation, id: observation.id, committee: review.committee, reviewId: review.id }] : []))
  const available = new Set(observations.map((observation) => observation.id))
  const effectiveMode = focused ? 'single' : 'multiple'
  const effectiveIds = correctionSelection(effectiveMode, focused ? [initialObservationId] : selected, available)
  const unavailable = focused && observations.length === 0
  const selectionError = unavailable ? 'Esta observación ya no está pendiente. Cierra el formulario y actualiza el protocolo.' : correctionSelectionError(effectiveMode, effectiveIds)

  async function send() {
    if (sending.current) return
    const ids = effectiveIds
    const message = selectionError ?? (!detail.trim() ? 'Describe la corrección.' : !file ? 'Selecciona un archivo.' : validateProtocolFile(file, 'attachment'))
    if (message || !file) { setError(message || 'Selecciona un archivo.'); return }
    setError('')
    sending.current = true
    try {
      await submit.mutateAsync({ file, detail: detail.trim(), observationIds: ids })
      onClose()
    } catch {
      // La mutación informa el error y conserva el formulario para reintentar.
    } finally { sending.current = false }
  }

  return <FormDialog title={effectiveMode === 'single' ? 'Corregir una observación' : 'Un documento para varias observaciones'} description="Adjunta un documento y describe qué has corregido. El personal revisará tu envío." onClose={onClose} dismissible={!submit.isPending} size="lg" footer={<div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="ghost" disabled={submit.isPending} onClick={onClose}>Cancelar</Button><Button type="submit" form={formId} disabled={submit.isPending || unavailable} loading={submit.isPending}>Enviar corrección</Button></div>}>
    <form id={formId} className="grid gap-5" onSubmit={(event) => { event.preventDefault(); void send() }}>
      {error && <FormAlert>{error}</FormAlert>}
      {focused ? <section aria-label="Observación que vas a corregir" className="grid gap-2 bg-muted p-4">
        {unavailable ? <FormAlert>{selectionError}</FormAlert> : observations.map((observation) => <div key={observation.id} className="grid min-w-0 gap-2"><h3 className="font-semibold">{observation.committee} · {observation.type?.name ?? 'Observación'}</h3><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{observation.text}</p></div>)}
      </section> : <>
      <fieldset className="grid gap-3"><legend className="font-semibold">Observaciones pendientes</legend>
        {observations.map((observation, index) => <label key={observation.id} className="flex min-h-11 cursor-pointer items-start gap-3 bg-muted p-3">
          <Checkbox className="mt-1" checked={effectiveIds.includes(observation.id)} disabled={submit.isPending} onCheckedChange={(checked) => setSelected((current) => checked === true ? [...current, observation.id] : current.filter((id) => id !== observation.id))} />
          <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]"><strong>{observation.committee} · {observation.type?.name ?? `Observación ${index + 1}`}</strong><br />{observation.text}</span></label>)}
      </fieldset>
      <p role="status" className="text-sm font-medium">{effectiveIds.length === 1 ? 'Este documento se asociará a 1 observación.' : `Este documento se asociará a ${effectiveIds.length} observaciones.`}</p>
      </>}
      {effectiveIds.length > 0 && <ObservationReports protocolId={protocolId} reviewIds={[...new Set(observations.filter((observation) => effectiveIds.includes(observation.id)).map((observation) => observation.reviewId))]} />}
      <div className="grid gap-2"><label htmlFor={`${formId}-detail`} className="font-semibold">Detalle de la corrección</label><Textarea id={`${formId}-detail`} value={detail} onChange={(event) => setDetail(event.target.value)} maxLength={2000} rows={4} disabled={submit.isPending} required /></div>
      <ProtocolFileInput label="Documento corregido" value={file} onChange={setFile} uploading={submit.isPending} />
      <p className="text-sm text-muted-foreground">Las observaciones pasarán a En revisión. Se marcarán como Corregido cuando el comité acepte la subsanación.</p>
    </form>
  </FormDialog>
}
