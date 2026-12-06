import { useSubmitDelay } from '@/features/protocolos/hooks/useSubmitDelay'
import { useId, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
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
    <div className="grid w-full gap-3">
      {formError && <FormAlert>{formError}</FormAlert>}
      <div data-slot="protocol-review-actions" className="flex flex-wrap justify-end gap-2">
        <Button data-form-dismiss type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button type="submit" form={formId} disabled={delay > 0 || saving} loading={saving}>{saving ? 'Registrando…' : committee === 'CIC' ? 'Aprobar protocolo' : 'Finalizar aprobación'}{delay > 0 ? ` (${delay})` : ''}</Button>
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
    </fieldset>
  </form>
  </FormDialog>
}
