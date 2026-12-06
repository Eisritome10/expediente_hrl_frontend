import { useId, useRef, useState } from 'react'
import { formatInstant } from '../../../lib/date-format.ts'
import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormCombobox, FormTextarea } from '@/components/shared/form'
import { useUpdateProtocolReview } from '@/features/protocolos/hooks/useProtocolReviews'
import { useProtocolFiles } from '@/features/protocolos/hooks/useProtocolFiles'
import { SingleFileSlot } from '@/features/protocolos/components/SingleFileSlot'
import { downloadProtocolFile } from '@/api/protocol-files'
import { ObservationDocumentSelect } from '@/features/protocolos/components/ObservationDocumentSelect'
import { EditableFieldsSelect } from '@/features/protocolos/components/EditableFieldsSelect'
import { linkableDocuments, validateLink, GENERAL_LINK } from '@/features/protocolos/components/observation-document-link'
import { validateProtocolFile } from '@/features/protocolos/components/protocol-file-rules'
import { isReviewDialogLocked } from '@/features/protocolos/components/protocol-correction-submissions'
import { changedObservationGroups, pendingObservationGroups, validateEditNote, type EditableReview, type EditableObservationGroup } from '@/features/protocolos/components/protocol-review-edit'
import { useObservationTypes } from '@/hooks/useObservationTypes'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import type { ProtocolFile } from '@/types/entities'

type Values = { observations: EditableObservationGroup[]; editNote: string }

export function ProtocolReviewEditDialog({ protocolId, review, report, onClose }: {
  protocolId: string
  review: EditableReview
  report: ProtocolFile | null
  onClose: () => void
}) {
  const update = useUpdateProtocolReview(protocolId)
  const types = useObservationTypes(review.committee)
  const files = useProtocolFiles(protocolId, 'staff')
  const [initial] = useState(() => pendingObservationGroups(review))
  const generatedId = useId()
  const formId = `review-edit-form-${generatedId}`
  const sending = useRef(false)
  const [formError, setFormError] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const { control, handleSubmit, watch, formState: { isSubmitting } } = useForm<Values>({
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: { observations: pendingObservationGroups(review), editNote: '' },
  })
  const observations = watch('observations')
  const editNote = watch('editNote')
  const { fields } = useFieldArray({ control, name: 'observations', keyName: 'fieldKey' })
  const saving = isSubmitting || update.isPending
  const locked = isReviewDialogLocked(saving, file)
  const resolvedCount = review.observations.filter((observation) => observation.resolvedAt !== null).length
  const close = () => {
    if (isReviewDialogLocked(sending.current, file)) return
    onClose()
  }
  const keepFor = (observationId: string) => {
    const observation = review.observations.find((item) => item.id === observationId)
    const document = observation?.document
    return document ? { fileId: document.fileId, label: `${document.documentName ?? 'Protocolo'} · v${document.version}` } : null
  }
  const submit = async (values: Values) => {
    setFormError('')
    for (const observation of values.observations) {
      if (observation.grouped) continue
      const error = validateLink(observation.link ?? GENERAL_LINK)
      if (error) { setFormError(error); return }
    }
    const changed = changedObservationGroups(initial, values.observations)
    if (changed.length === 0 && !file) { setFormError('No hay cambios para guardar.'); return }
    if (file) {
      const error = validateProtocolFile(file, 'attachment')
      if (error) { setFormError(error); return }
    }
    try {
      await update.mutateAsync({ reviewId: review.id, payload: { observations: changed, editNote: values.editNote.trim() }, file })
      onClose()
    } catch (error) { setFormError(getProtocolErrorMessage(error)) }
  }
  return <FormDialog size="md" onClose={close} dismissible={!locked} title="Editar dictamen" footer={
    <div className="grid w-full gap-3">
      {formError && <FormAlert>{formError}</FormAlert>}
      <div data-slot="review-edit-actions" className="flex flex-wrap justify-end gap-2">
        <Button data-form-dismiss type="button" variant="ghost" className="min-h-11" disabled={locked} onClick={close}>Cancelar</Button>
        <Button type="submit" form={formId} className="min-h-11" disabled={saving} loading={saving}>{saving ? 'Guardando…' : 'Guardar cambios'}</Button>
      </div>
    </div>
  }>
    <form id={formId} data-slot="review-edit-form" className="grid gap-4" onSubmit={(event) => {
      event.preventDefault()
      if (saving || sending.current) return
      sending.current = true
      void handleSubmit(submit)(event).finally(() => { sending.current = false })
    }} noValidate>
      <fieldset disabled={saving} className="grid min-w-0 gap-4">
        <p data-slot="review-edit-context" className="m-0 text-sm text-foreground [overflow-wrap:anywhere]">Dictamen del <strong className="font-mono tabular-nums">{review.committee}</strong> · {formatInstant(review.createdAt, 'date')}</p>
        {fields.map((field, index) => <div key={field.fieldKey} data-slot="review-edit-row" className="grid gap-3">
          <FormCombobox control={control} name={`observations.${index}.typeId`}
            rules={{ validate: (value) => (typeof value === 'string' && Boolean(value.trim())) || 'Selecciona un tipo.' }}
            id={`review-edit-type-${index}`} label="Tipo de observación" required
            options={(types.data ?? []).map((type) => ({ id: type.id, label: type.name, meta: type.description }))}
            placeholder="Selecciona el tipo de observación" loading={types.isPending} />
          <FormTextarea control={control} name={`observations.${index}.text`}
            rules={{ validate: (value) => (typeof value === 'string' && Boolean(value.trim())) || 'Escribe la descripción.' }}
            id={`review-edit-text-${index}`} label="Descripción" required rows={3} />
          {field.grouped ? <p className="m-0 text-sm text-muted-foreground">
            Esta observación agrupa {field.memberIds.length} elementos; el tipo y la descripción se aplican a todos.
          </p> : <>
            <Controller control={control} name={`observations.${index}.link`} render={({ field: linkField }) => <ObservationDocumentSelect
              id={`review-edit-document-${index}`}
              value={linkField.value ?? GENERAL_LINK}
              onChange={linkField.onChange}
              documents={linkableDocuments(files.data ?? [], keepFor(field.id))}
              loading={files.isPending}
              disabled={saving}
            />} />
            <Controller control={control} name={`observations.${index}.editableFields`} render={({ field: fieldsField }) => <EditableFieldsSelect
              id={`review-edit-editable-fields-${index}`}
              value={fieldsField.value ?? []}
              onChange={fieldsField.onChange}
              typeName={(types.data ?? []).find((type) => type.id === observations[index]?.typeId)?.name}
              disabled={saving}
            />} />
          </>}
        </div>)}
        {types.isError && <FormAlert>No se pudieron cargar los tipos de observación.</FormAlert>}
        {resolvedCount > 0 && <p data-slot="review-edit-resolved" className="m-0 text-sm text-muted-foreground">
          {resolvedCount === 1 ? '1 observación ya subsanada no se puede editar.' : `${resolvedCount} observaciones ya subsanadas no se pueden editar.`}
        </p>}
        <FormTextarea control={control} name="editNote" id={`review-edit-note-${generatedId}`}
          label="Motivo del cambio (se mostrará al investigador)" required rows={3} maxLength={500}
          rules={{ validate: (value) => validateEditNote(typeof value === 'string' ? value : undefined) ?? true }}
          hint={`${editNote.length}/500`} />
        <div data-slot="review-edit-report" className="grid gap-2">
          {report && <div data-slot="review-edit-current-report">
            <SingleFileSlot slot="attachment" label="Informe vigente" disabled={saving}
              value={{ kind: 'remote', name: report.originalName, sizeBytes: report.sizeBytes,
                load: () => downloadProtocolFile(protocolId, report.id, 'staff') }}
              onFiles={() => {}} />
          </div>}
          <SingleFileSlot slot="attachment" disabled={saving}
            label={report ? 'Reemplazar informe' : 'Informe de observación (opcional)'}
            value={file ? { kind: 'local', file } : null}
            description={report
              ? 'JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB.'
              : 'Se enviará por correo al equipo junto con las observaciones. JPG, PNG, WebP, PDF, DOCX o TXT, hasta 20 MB.'}
            limitMessage="Solo se admite un informe."
            removeText="Quitar archivo" removeLabel="Quitar informe de observación"
            onRemove={() => setFile(null)}
            onFiles={([next]) => setFile(next)} />
        </div>
        <p data-slot="review-edit-notice" className="m-0 text-sm text-muted-foreground">Al guardar se notificará por correo al equipo del protocolo. El estado del protocolo no cambia.</p>
      </fieldset>
    </form>
  </FormDialog>
}
