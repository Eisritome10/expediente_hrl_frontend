import { useSubmitDelay } from '@/features/protocolos/hooks/useSubmitDelay'
import { useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useForm, useFieldArray } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Plus, Trash2 } from 'lucide-react'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormCombobox, FormTextarea } from '@/components/shared/form'
import { useCreateProtocolReview } from '@/features/protocolos/hooks/useProtocolReviews'
import { useUploadReviewReport } from '@/features/protocolos/hooks/useProtocolFiles'
import { ProtocolFileInput } from '@/features/protocolos/components/ProtocolFileInput'
import { validateProtocolFile } from '@/features/protocolos/components/protocol-file-rules'
import { createReviewWithReport, isReviewDialogLocked, reportForReviewAction } from '@/features/protocolos/components/protocol-correction-submissions'
import { useObservationTypes } from '@/hooks/useObservationTypes'
import { ObservationTypeFormDialog } from '@/pages/observation-types/ObservationTypeFormDialog'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import type { Committee, Protocol } from '@/types/entities'

type Values = { observations: { typeId: string; text: string }[]; comment: string }
export function ProtocolReviewDialog({ action, onClose, protocol, cicClosed }: {
  action: 'observe' | 'approve' | null; onClose: () => void; protocol: Protocol; cicClosed: boolean
}) {
  if (!action) return null
  return <ReviewForm key={action} protocol={protocol} action={action} committee={cicClosed ? 'CIEI' : 'CIC'} onClose={onClose} />
}
function ReviewForm({ protocol: currentProtocol, action, committee: currentCommittee, onClose }: { protocol: Protocol; action: 'observe' | 'approve'; committee: Committee; onClose: () => void }) {
  // Las invalidaciones del dictamen no cambian el contexto de este envío abierto.
  const [{ protocol, committee }] = useState(() => ({ protocol: currentProtocol, committee: currentCommittee }))
  const createReview = useCreateProtocolReview(protocol.id)
  const reportUpload = useUploadReviewReport(protocol.id, (error) => `El dictamen quedó registrado, pero no se pudo subir el informe: ${getProtocolErrorMessage(error)} Usa «Adjuntar informe» en «Archivos del protocolo».`)
  const types = useObservationTypes(committee)
  const delay = useSubmitDelay(true)
  const formId = useId()
  const sending = useRef(false)
  const [formError, setFormError] = useState('')
  const [createIndex, setCreateIndex] = useState<number | null>(null)
  const [commentOpen, setCommentOpen] = useState(false)
  const [report, setReport] = useState<File | null>(null)
  const [uploadingReport, setUploadingReport] = useState(false)
  const { control, handleSubmit, getFieldState, setValue, formState: { isSubmitting } } = useForm<Values>({ mode: 'onTouched', reValidateMode: 'onChange', defaultValues: { observations: [{ typeId: '', text: '' }], comment: '' } })
  const saving = isSubmitting || createReview.isPending || uploadingReport || reportUpload.isPending
  const locked = isReviewDialogLocked(uploadingReport, saving, report)
  const close = () => {
    if (isReviewDialogLocked(uploadingReport, sending.current, report)) return
    onClose()
  }
  const { fields, append, remove } = useFieldArray({ control, name: 'observations' })
  const submit = async (values: Values) => {
    setFormError('')
    if (action === 'observe' && !values.observations.length) { setFormError('Agrega al menos una observación.'); return }
    const file = reportForReviewAction(action, report)
    if (file) {
      const error = validateProtocolFile(file, 'attachment')
      if (error) { setFormError(error); return }
    }
    try {
      await createReviewWithReport({
        create: () => createReview.mutateAsync({ committee, outcome: action === 'observe' ? 'OBSERVED' : committee === 'CIC' ? 'APPROVED' : 'FINALIZED',
          observations: action === 'observe' ? values.observations.map((row) => ({ typeId: row.typeId, text: row.text.trim() })) : values.comment.trim() ? [{ text: values.comment.trim() }] : [] }),
        file,
        upload: (reviewId, selected) => {
          setUploadingReport(true)
          return reportUpload.mutateAsync({ reviewId, file: selected })
        },
      })
      onClose()
    } catch (error) { setFormError(getProtocolErrorMessage(error)) }
    finally { setUploadingReport(false) }
  }
  return <FormDialog size="md" onClose={close} dismissible={!locked} title={action === 'observe' ? 'Observar protocolo' : committee === 'CIEI' ? 'Finalizar aprobación ética' : 'Aprobar protocolo'} footer={
    <div className="grid w-full gap-3">
      {formError && <FormAlert>{formError}</FormAlert>}
      {uploadingReport && <p role="status" className="text-sm">Subiendo informe...</p>}
      <div data-slot="protocol-review-actions" className="flex flex-wrap justify-end gap-2">
        <Button data-form-dismiss type="button" variant="ghost" disabled={locked} onClick={close}>Cancelar</Button>
        <Button type="submit" variant={action === 'observe' ? 'destructive' : undefined} form={formId} disabled={delay > 0 || saving} loading={saving}>{action === 'observe' ? fields.length === 1 ? 'Registrar observación' : 'Registrar observaciones' : committee === 'CIC' ? 'Aprobar protocolo' : 'Finalizar aprobación'}{delay > 0 ? ` (${delay})` : ''}</Button>
      </div>
    </div>
  }>
  <form id={formId} data-slot="protocol-review-form" className="grid gap-4" onSubmit={(event) => {
    event.preventDefault()
    if (delay > 0 || saving || sending.current) return
    sending.current = true
    void handleSubmit(submit)(event).finally(() => { sending.current = false })
  }} noValidate>
    <fieldset disabled={saving} className="grid min-w-0 gap-4">
    <p data-slot="protocol-review-text" className="m-0 text-sm text-foreground [overflow-wrap:anywhere]">Expediente <strong data-slot="protocol-review-expedient" className="font-mono tabular-nums">{protocol.expedientNumber}</strong> · {committee}</p>
    {action === 'observe' ? <>
      <div className="grid gap-2 bg-muted p-4 text-sm [overflow-wrap:anywhere]">
        <h3 className="m-0 font-semibold">Qué pasa al observar</h3>
        <ul className="m-0 grid list-disc gap-2 pl-4">
          <li>{protocol.status === `${committee}_OBSERVED`
            ? `El protocolo sigue en estado Observado en el ${committee} y no se envía un nuevo correo.`
            : `El estado pasa a Observado en el ${committee} y se notifica por correo al equipo. Solo a los miembros que tengan correo.`}</li>
          <li>Las observaciones quedan pendientes de subsanar y no se podrá aprobar mientras haya alguna pendiente.</li>
          <li>El dictamen queda en el historial y no se puede editar ni eliminar.</li>
        </ul>
      </div>
      {fields.map((field, index) => <div key={field.id} data-slot="protocol-review-row" className="grid gap-3">
        <div data-slot="protocol-review-type-row" className="flex items-start gap-2">
          <div data-slot="protocol-review-type" className="min-w-0 flex-1"><FormCombobox control={control} name={`observations.${index}.typeId`} rules={{ validate: (value) => (typeof value === 'string' && Boolean(value.trim())) || 'Selecciona un tipo.' }} id={`observation-type-${index}`} label="Tipo de observación" required
            options={(types.data ?? []).map((type) => ({ id: type.id, label: type.name, meta: type.description }))}
            placeholder="Selecciona el tipo de observación" loading={types.isPending} onCreateNew={() => setCreateIndex(index)} /></div>
          {fields.length > 1 && <Button type="button" variant="ghost" size="icon" aria-label={`Quitar observación ${index + 1}`} onClick={() => remove(index)}><Trash2 aria-hidden="true" /></Button>}
        </div>
        <FormTextarea control={control} name={`observations.${index}.text`} rules={{ validate: (value) => (typeof value === 'string' && Boolean(value.trim())) || 'Describe la observación.' }} id={`observation-text-${index}`} label="Observación" required rows={3} />
      </div>)}
      {types.isError && <FormAlert>No se pudieron cargar los tipos de observación.</FormAlert>}
      <div data-slot="protocol-review-add-action" className="flex justify-start"><Button type="button" variant="ghost" onClick={() => append({ typeId: '', text: '' })}><Plus aria-hidden="true" />Agregar observación</Button></div>
      <ProtocolFileInput label="Informe de observación (opcional)" value={report} onChange={setReport} disabled={saving} />
      <p className="text-xs text-muted-foreground">El informe es opcional. El correo de observación no incluye este archivo.</p>
    </> : <>
      <div className="grid gap-2 bg-muted p-4 text-sm [overflow-wrap:anywhere]">
        <h3 className="m-0 font-semibold">Qué pasa al aprobar</h3>
        <ul className="m-0 grid list-disc gap-2 pl-4">
          {committee === 'CIC' ? <>
            <li>El protocolo pasa al CIEI con estado Sin observación y no se envía correo.</li>
            <li>El CIC dejará de verlo en su bandeja.</li>
            <li>El dictamen queda en el historial y no se puede editar ni eliminar.</li>
          </> : <>
            <li>El estado pasa a Finalizado y se genera la constancia ética, vigente por un año.</li>
            <li>Se notifica por correo a todo el equipo, con la constancia adjunta.</li>
            <li>El dictamen no se puede editar ni eliminar.</li>
          </>}
        </ul>
      </div>
      {commentOpen ? <FormTextarea control={control} name="comment" id="approval-comment" label="Comentario (opcional)" rows={3} />
        : <div data-slot="protocol-review-add-action" className="flex justify-start"><Button type="button" variant="ghost" onClick={() => setCommentOpen(true)}><Plus aria-hidden="true" />Agregar comentario (opcional)</Button></div>}
    </>}
    </fieldset>
    {createIndex !== null && createPortal(<ObservationTypeFormDialog committee={committee} onClose={() => setCreateIndex(null)} onSaved={(created) => setValue(`observations.${createIndex}.typeId`, created.id, { shouldDirty: true, shouldValidate: getFieldState(`observations.${createIndex}.typeId`).isTouched || Boolean(getFieldState(`observations.${createIndex}.typeId`).error) })} />, document.body)}
  </form>
  </FormDialog>
}
