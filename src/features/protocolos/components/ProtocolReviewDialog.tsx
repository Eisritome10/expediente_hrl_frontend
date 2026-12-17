import { useSubmitDelay } from '@/features/protocolos/hooks/useSubmitDelay'
import { useId, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button, Stack } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormTextarea } from '@/components/shared/form'
import { useCreateProtocolReview } from '@/features/protocolos/hooks/useProtocolReviews'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import type { Committee, Protocol } from '@/types/entities'

type Values = { comment: string }
export function ProtocolReviewDialog({ action, onClose, protocol, cicClosed }: {
  action: 'approve' | null; onClose: () => void; protocol: Protocol; cicClosed: boolean
}) {
  if (!action) return null
  return <ReviewForm key={action} protocol={protocol} committee={cicClosed ? 'CIEI' : 'CIC'} onClose={onClose} />
}
function ReviewForm({ protocol: currentProtocol, committee: currentCommittee, onClose }: { protocol: Protocol; committee: Committee; onClose: () => void }) {
  // Las invalidaciones del dictamen no cambian el contexto de este envío abierto.
  const [{ protocol, committee }] = useState(() => ({ protocol: currentProtocol, committee: currentCommittee }))
  const createReview = useCreateProtocolReview(protocol.id)
  const delay = useSubmitDelay(true)
  const formId = useId()
  const sending = useRef(false)
  const [formError, setFormError] = useState('')
  const [commentOpen, setCommentOpen] = useState(false)
  const { control, handleSubmit, formState: { isSubmitting } } = useForm<Values>({ mode: 'onTouched', reValidateMode: 'onChange', defaultValues: { comment: '' } })
  const saving = isSubmitting || createReview.isPending
  const submit = async (values: Values) => {
    setFormError('')
    try {
      await createReview.mutateAsync({ payload: { committee, outcome: committee === 'CIC' ? 'APPROVED' : 'FINALIZED',
        observations: values.comment.trim() ? [{ text: values.comment.trim() }] : [] } })
      onClose()
    } catch (error) { setFormError(getProtocolErrorMessage(error)) }
  }
  return <FormDialog size="md" onClose={onClose} title={committee === 'CIEI' ? 'Finalizar aprobación ética' : 'Aprobar protocolo'} footer={
    <Stack gap={3} className="ex-protocolo-review__footer">
      {formError && <FormAlert>{formError}</FormAlert>}
      <Stack direction="row" wrap justify="end" gap={2} data-slot="protocol-review-actions">
        <Button className="ex-protocolo-review__action" data-form-dismiss type="button" tone="plain" onClick={onClose}>Cancelar</Button>
        <Button className="ex-protocolo-review__action" type="submit" form={formId} disabled={delay > 0 || saving} loading={saving} loadingText="Registrando…">{saving ? 'Registrando…' : committee === 'CIC' ? 'Aprobar protocolo' : 'Finalizar aprobación'}{delay > 0 ? ` (${delay})` : ''}</Button>
      </Stack>
    </Stack>
  }>
  <form className="ex-protocolo-review__form" id={formId} data-slot="protocol-review-form" onSubmit={(event) => {
    event.preventDefault()
    if (delay > 0 || saving || sending.current) return
    sending.current = true
    void handleSubmit(submit)(event).finally(() => { sending.current = false })
  }} noValidate>
    <fieldset disabled={saving} className="ex-protocolo-review__fieldset">
    <p data-slot="protocol-review-text" className="ex-protocolo-review__text">Expediente <strong data-slot="protocol-review-expedient" className="ex-protocolo-review__expedient">{protocol.expedientNumber}</strong> · {committee}</p>
      <Stack gap={2} className="ex-protocolo-review__notice">
        <h3 className="ex-protocolo-review__heading">Qué pasa al aprobar</h3>
        <Stack as="ul" gap={2} className="ex-protocolo-review__consequences">
          {committee === 'CIC' ? <>
            <li>El protocolo pasa al CIEI con estado Sin observación y no se envía correo.</li>
            <li>El CIC dejará de verlo en su bandeja.</li>
            <li>El dictamen queda en el historial y no se puede editar ni eliminar.</li>
          </> : <>
            <li>El estado pasa a Finalizado y se genera la constancia ética, vigente por un año.</li>
            <li>Se notifica por correo a todo el equipo, con la constancia adjunta.</li>
            <li>El dictamen no se puede editar ni eliminar.</li>
          </>}
        </Stack>
      </Stack>
      {commentOpen ? <FormTextarea control={control} name="comment" id="approval-comment" label="Comentario (opcional)" rows={3} />
        : <Stack direction="row" justify="start" data-slot="protocol-review-add-action"><Button className="ex-protocolo-review__action" type="button" tone="plain" icon="sh-plus" onClick={() => setCommentOpen(true)}>Agregar comentario (opcional)</Button></Stack>}
    </fieldset>
  </form>
  </FormDialog>
}
