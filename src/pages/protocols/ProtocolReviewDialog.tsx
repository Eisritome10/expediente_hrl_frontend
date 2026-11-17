import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useForm, useFieldArray } from 'react-hook-form'
import { Button, Dialog, IconButton, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormCombobox, FormTextarea } from '@/components/shared/form'
import { useCreateProtocolReview } from '@/hooks/useProtocolReviews'
import { useObservationTypes } from '@/hooks/useObservationTypes'
import { ObservationTypeFormDialog } from '@/pages/observation-types/ObservationTypeFormDialog'
import { getProtocolErrorMessage } from '@/pages/protocols/protocol-error-messages'
import type { Committee, Protocol } from '@/types/entities'

type Values = { observations: { typeId: string; text: string }[]; comment: string }
export function ProtocolReviewDialog({ action, onClose, protocol, cicClosed }: {
  action: 'observe' | 'approve' | null; onClose: () => void; protocol: Protocol; cicClosed: boolean
}) {
  if (!action) return null
  return <Dialog onClose={onClose} title={action === 'observe' ? 'Observar protocolo' : cicClosed ? 'Finalizar aprobación ética' : 'Aprobar protocolo'} maxWidth="calc(var(--space-6) * 18)">
    <SharedDialogBody onClose={onClose}><ReviewForm protocol={protocol} action={action} committee={cicClosed ? 'CIEI' : 'CIC'} onClose={onClose} /></SharedDialogBody>
  </Dialog>
}
function ReviewForm({ protocol, action, committee, onClose }: { protocol: Protocol; action: 'observe' | 'approve'; committee: Committee; onClose: () => void }) {
  const createReview = useCreateProtocolReview(protocol.id)
  const types = useObservationTypes(committee)
  const [formError, setFormError] = useState('')
  const [createIndex, setCreateIndex] = useState<number | null>(null)
  const [commentOpen, setCommentOpen] = useState(false)
  const { control, handleSubmit, setError, setValue } = useForm<Values>({ defaultValues: { observations: [{ typeId: '', text: '' }], comment: '' } })
  const { fields, append, remove } = useFieldArray({ control, name: 'observations' })
  const submit = async (values: Values) => {
    setFormError('')
    let invalid = false
    if (action === 'observe') values.observations.forEach((row, index) => {
      if (!row.typeId) { setError(`observations.${index}.typeId`, { message: 'Selecciona un tipo.' }); invalid = true }
      if (!row.text.trim()) { setError(`observations.${index}.text`, { message: 'Describe la observación.' }); invalid = true }
    })
    if (action === 'observe' && !values.observations.length) { setFormError('Agrega al menos una observación.'); invalid = true }
    if (invalid) return
    try {
      await createReview.mutateAsync({ committee, outcome: action === 'observe' ? 'OBSERVED' : committee === 'CIC' ? 'APPROVED' : 'FINALIZED',
        observations: action === 'observe' ? values.observations.map((row) => ({ typeId: row.typeId, text: row.text.trim() })) : values.comment.trim() ? [{ text: values.comment.trim() }] : [] })
      onClose()
    } catch (error) { setFormError(getProtocolErrorMessage(error)) }
  }
  return <form onSubmit={handleSubmit(submit)} noValidate><Stack gap={4}>
    <p className="ex-protocol-text">Expediente <strong>{protocol.expedientNumber}</strong> · {committee}</p>
    {action === 'observe' ? <>
      {fields.map((field, index) => <Stack key={field.id} gap={3} className="ex-protocol-review-row">
        <Stack direction="row" align="start" gap={2}>
          <Stack className="ex-protocol-review-type"><FormCombobox control={control} name={`observations.${index}.typeId`} id={`observation-type-${index}`} label="Tipo de observación" required
            options={(types.data ?? []).map((type) => ({ id: type.id, label: type.name, meta: type.description }))}
            placeholder="Selecciona el tipo de observación" loading={types.isPending} onCreateNew={() => setCreateIndex(index)} /></Stack>
          {fields.length > 1 && <IconButton type="button" icon="sh-trash" aria-label={`Quitar observación ${index + 1}`} onClick={() => remove(index)} />}
        </Stack>
        <FormTextarea control={control} name={`observations.${index}.text`} id={`observation-text-${index}`} label="Observación" required rows={3} />
      </Stack>)}
      {types.isError && <FormAlert>No se pudieron cargar los tipos de observación.</FormAlert>}
      <Stack align="start"><Button type="button" tone="ghost" icon="sh-plus" onClick={() => append({ typeId: '', text: '' })}>Agregar observación</Button></Stack>
    </> : <>
      <p className="ex-protocol-text">{committee === 'CIC' ? 'El protocolo pasará al CIEI.' : 'Se finalizará la aprobación ética del protocolo.'}</p>
      {commentOpen ? <FormTextarea control={control} name="comment" id="approval-comment" label="Comentario (opcional)" rows={3} />
        : <Stack align="start"><Button type="button" tone="ghost" icon="sh-plus" onClick={() => setCommentOpen(true)}>Agregar comentario (opcional)</Button></Stack>}
    </>}
    {formError && <FormAlert>{formError}</FormAlert>}
    <Stack direction="row" justify="end" gap={2}><Button type="button" tone="ghost" onClick={onClose}>Cancelar</Button>
      <Button type="submit" loading={createReview.isPending}>{action === 'observe' ? 'Registrar observaciones' : committee === 'CIC' ? 'Aprobar protocolo' : 'Finalizar aprobación'}</Button></Stack>
    {createIndex !== null && createPortal(<ObservationTypeFormDialog committee={committee} onClose={() => setCreateIndex(null)} onSaved={(created) => setValue(`observations.${createIndex}.typeId`, created.id, { shouldDirty: true, shouldValidate: true })} />, document.body)}
  </Stack></form>
}
