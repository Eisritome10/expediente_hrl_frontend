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
import { FileDropZone } from '@/features/protocolos/components/FileDropZone'
import { SelectedFileTile } from '@/features/protocolos/components/SelectedFileTile'
import { validateProtocolFile } from '@/features/protocolos/components/protocol-file-rules'
import { isReviewDialogLocked, reportForReviewAction } from '@/features/protocolos/components/protocol-correction-submissions'
import { useObservationTypes } from '@/hooks/useObservationTypes'
import { ObservationTypeFormDialog } from '@/pages/observation-types/ObservationTypeFormDialog'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { useProtocolFiles } from '@/features/protocolos/hooks/useProtocolFiles'
import { ObservationDocumentSelect } from '@/features/protocolos/components/ObservationDocumentSelect'
import { EditableFieldsSelect } from '@/features/protocolos/components/EditableFieldsSelect'
import { GENERAL_LINK, linkableDocuments, linkToCreateFields, validateLink, type ObservationLink } from '@/features/protocolos/components/observation-document-link'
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
  const types = useObservationTypes(committee)
  const files = useProtocolFiles(protocol.id, 'staff')
  const documents = linkableDocuments(files.data ?? [])
  const delay = useSubmitDelay(true)
  const formId = useId()
  const sending = useRef(false)
  const [formError, setFormError] = useState('')
  const [createIndex, setCreateIndex] = useState<number | null>(null)
  const [commentOpen, setCommentOpen] = useState(false)
  const [report, setReport] = useState<File | null>(null)
  const [links, setLinks] = useState<ObservationLink[]>(() => [{ ...GENERAL_LINK }])
  const [editableFields, setEditableFields] = useState<string[][]>(() => [[]])
  const { control, handleSubmit, getFieldState, setValue, watch, formState: { isSubmitting } } = useForm<Values>({ mode: 'onTouched', reValidateMode: 'onChange', defaultValues: { observations: [{ typeId: '', text: '' }], comment: '' } })
  const observations = watch('observations')
  const saving = isSubmitting || createReview.isPending
  const locked = isReviewDialogLocked(saving, report)
  const close = () => {
    if (isReviewDialogLocked(sending.current, report)) return
    onClose()
  }
  const { fields, append, remove } = useFieldArray({ control, name: 'observations' })
  const submit = async (values: Values) => {
    setFormError('')
    if (action === 'observe' && !values.observations.length) { setFormError('Agrega al menos una observación.'); return }
    if (action === 'observe') {
      for (const link of links) {
        const error = validateLink(link)
        if (error) { setFormError(error); return }
      }
    }
    const file = reportForReviewAction(action, report)
    if (file) {
      const error = validateProtocolFile(file, 'attachment')
      if (error) { setFormError(error); return }
    }
    try {
      await createReview.mutateAsync({ payload: { committee, outcome: action === 'observe' ? 'OBSERVED' : committee === 'CIC' ? 'APPROVED' : 'FINALIZED',
        observations: action === 'observe' ? values.observations.map((row, index) => {
          const fields = editableFields[index] ?? []
          return { typeId: row.typeId, text: row.text.trim(), ...linkToCreateFields(links[index] ?? GENERAL_LINK), ...(fields.length ? { editableFields: fields } : {}) }
        }) : values.comment.trim() ? [{ text: values.comment.trim() }] : [] }, file })
      onClose()
    } catch (error) { setFormError(getProtocolErrorMessage(error)) }
  }
  return <FormDialog size="md" onClose={close} dismissible={!locked} title={action === 'observe' ? 'Observar protocolo' : committee === 'CIEI' ? 'Finalizar aprobación ética' : 'Aprobar protocolo'} footer={
    <div className="grid w-full gap-3">
      {formError && <FormAlert>{formError}</FormAlert>}
      <div data-slot="protocol-review-actions" className="flex flex-wrap justify-end gap-2">
        <Button data-form-dismiss type="button" variant="ghost" disabled={locked} onClick={close}>Cancelar</Button>
        <Button type="submit" variant={action === 'observe' ? 'destructive' : undefined} form={formId} disabled={delay > 0 || saving} loading={saving}>{saving ? 'Registrando…' : action === 'observe' ? fields.length === 1 ? 'Registrar observación' : 'Registrar observaciones' : committee === 'CIC' ? 'Aprobar protocolo' : 'Finalizar aprobación'}{delay > 0 ? ` (${delay})` : ''}</Button>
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
      {fields.map((field, index) => <div key={field.id} data-slot="protocol-review-row" className="grid gap-3">
        <div data-slot="protocol-review-type-row" className="flex items-start gap-2">
          <div data-slot="protocol-review-type" className="min-w-0 flex-1"><FormCombobox control={control} name={`observations.${index}.typeId`} rules={{ validate: (value) => (typeof value === 'string' && Boolean(value.trim())) || 'Selecciona un tipo.' }} id={`observation-type-${index}`} label="Tipo de observación" required
            options={(types.data ?? []).map((type) => ({ id: type.id, label: type.name, meta: type.description }))}
            placeholder="Selecciona el tipo de observación" loading={types.isPending} onCreateNew={() => setCreateIndex(index)} /></div>
          {fields.length > 1 && <Button type="button" variant="ghost" size="icon" aria-label={`Quitar observación ${index + 1}`} onClick={() => {
            remove(index)
            setLinks((current) => current.filter((_, position) => position !== index))
            setEditableFields((current) => current.filter((_, position) => position !== index))
          }}><Trash2 aria-hidden="true" /></Button>}
        </div>
        <FormTextarea control={control} name={`observations.${index}.text`} rules={{ validate: (value) => (typeof value === 'string' && Boolean(value.trim())) || 'Escribe la descripción.' }} id={`observation-text-${index}`} label="Descripción" required rows={3} />
        <ObservationDocumentSelect id={`observation-document-${index}`} value={links[index] ?? GENERAL_LINK}
          onChange={(link) => setLinks((current) => current.map((item, position) => position === index ? link : item))}
          documents={documents} loading={files.isPending} disabled={saving} />
        <EditableFieldsSelect id={`observation-editable-fields-${index}`} value={editableFields[index] ?? []}
          onChange={(next) => setEditableFields((current) => current.map((item, position) => position === index ? next : item))}
          typeName={(types.data ?? []).find((type) => type.id === observations[index]?.typeId)?.name} disabled={saving} />
      </div>)}
      {types.isError && <FormAlert>No se pudieron cargar los tipos de observación.</FormAlert>}
      <div data-slot="protocol-review-add-action" className="flex justify-start"><Button type="button" variant="ghost" onClick={() => {
        append({ typeId: '', text: '' })
        setLinks((current) => [...current, { ...GENERAL_LINK }])
        setEditableFields((current) => [...current, []])
      }}><Plus aria-hidden="true" />Agregar observación</Button></div>
      <FileDropZone slot="attachment" multiple={false} remainingSlots={report ? 0 : 1} disabled={saving}
        label="Informe de observación (opcional)"
        description="Se enviará por correo al equipo junto con las observaciones. JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB."
        limitMessage="Solo se admite un informe."
        onFiles={([file]) => { setReport(file) }} />
      {report && <SelectedFileTile file={report} removeText="Quitar archivo"
        removeLabel="Quitar informe de observación" onRemove={() => setReport(null)} />}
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
