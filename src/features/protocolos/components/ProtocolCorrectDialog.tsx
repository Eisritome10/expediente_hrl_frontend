import { useId, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormTextarea } from '@/components/shared/form'
import { useProtocolCorrectionForm } from '@/features/protocolos/hooks/useProtocolCorrectionForm'
import { useUpdateProtocol } from '@/features/protocolos/hooks/useProtocols'
import { useSubmitDelay } from '@/features/protocolos/hooks/useSubmitDelay'
import { useProtocolSubmissions } from '@/features/protocolos/hooks/useProtocolFiles'
import { useAuth } from '@/hooks/useAuth'
import { canSubmitCorrection } from '@/features/protocolos/utils/can-submit-correction'
import { canCorrectProtocolData } from '@/features/protocolos/utils/can-correct-protocol-data'
import { CorrectionSubmissionsList } from '@/features/protocolos/components/CorrectionSubmissionsList'
import { effectiveCorrectionObservationId } from '@/features/protocolos/components/protocol-correction-submissions'
import { protocolEditPath, type ProtocolCorrectionDraft } from './protocol-correction-draft'
import { toUpdateProtocolInput } from './protocol-correction-payload'
import { protocolCorrectionChanges } from './protocol-correction-changes'
import { getProtocolErrorMessage } from './protocol-error-messages'
import { COMMITTEE_COLOR_CLASSES } from './committee-colors'
import { formatReviewDate } from './protocol-review-labels'
import type { PendingObservation } from './PendingObservationPanel'
import type { ProtocolCorrectionFormValues } from '@/features/protocolos/schemas/protocol-correction.schema'
import { ApiError } from '@/types/common'
import type { Protocol, UpdateProtocolInput } from '@/types/entities'

interface CorrectProps {
  onClose: () => void
  onSubmitted: () => void
  protocol: Protocol
  observations: PendingObservation[]
  draft?: ProtocolCorrectionDraft
  observationId?: string
}

export function ProtocolCorrectDialog({ open, ...props }: CorrectProps & { open: boolean }) {
  if (!open) return null
  return <CorrectForm {...props} />
}

function CorrectForm({ protocol, observations, onClose, onSubmitted, draft, observationId }: CorrectProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const committeeRoute = useLocation().pathname.startsWith('/comite/')
  const committee = protocol.status === 'CIC_OBSERVED' ? 'CIC' : 'CIEI'
  const updateProtocol = useUpdateProtocol()
  const queryClient = useQueryClient()
  const submissions = useProtocolSubmissions(protocol.id, 'staff')
  const delay = useSubmitDelay(true)
  const formId = useId()
  const sending = useRef(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const { methods, initial, initialModalityFee, modalityFeeOf } = useProtocolCorrectionForm(protocol, draft?.values)
  const { control, setError, formState: { isSubmitting } } = methods
  const saving = submitting || isSubmitting || updateProtocol.isPending
  const items = observations.flatMap((review) => review.observations.map((observation) => ({
    ...observation, committee: review.committee, createdAt: review.createdAt,
    observationId: review.observationId ?? observation.id ?? undefined,
  })))
  const effectiveId = effectiveCorrectionObservationId(items, observationId)
  const selectedItem = effectiveId ? items.find((item) => item.observationId === effectiveId) : undefined
  const unavailable = items.length > 0 && !effectiveId
  const remaining = items.length - 1
  const correctionCommittee = selectedItem?.committee ?? committee
  const roles = [...(user?.roles ?? []), user?.role]
  const role = roles.includes('SUPERADMIN') ? 'SUPERADMIN' : roles.includes('ADMIN') ? 'ADMIN' : user?.role
  const hasCommittee = roles.includes(committee)
  const correctionPermission = canSubmitCorrection({
    role, committee: hasCommittee,
    submissions: submissions.data?.flatMap((submission) => submission.observations.filter((observation) =>
      !observation.resolvedAt && (effectiveId ? observation.id === effectiveId : items.some((item) => item.observationId === observation.id)))),
  })
  const checkingPermission = role === 'ADMIN' && !hasCommittee && !submissions.isSuccess
  const editLabel = draft ? 'Seguir corrigiendo documentos y datos' : 'Corregir documentos y datos'
  const changes = draft ? protocolCorrectionChanges(toUpdateProtocolInput({
    values: methods.getValues(), initial, initialModalityFee,
    modalityFee: modalityFeeOf(methods.getValues('modalityId')),
  })) : []

  const submitCorrection = async (payload: UpdateProtocolInput) => {
    try {
      await updateProtocol.mutateAsync({ id: protocol.id, payload: { ...payload, observationId: effectiveId } })
      void queryClient.invalidateQueries({ queryKey: ['protocol-files', protocol.id] })
      onSubmitted()
    } catch (error) {
      const message = getProtocolErrorMessage(error)
      setFormError(message)
      if (error instanceof ApiError && error.body?.code === 'PROTOCOL_EXPEDIENT_NUMBER_ALREADY_EXISTS') {
        setError('expedientNumber', { type: 'server', message })
      }
    }
  }
  const onValid = async (values: ProtocolCorrectionFormValues) => {
    await submitCorrection(toUpdateProtocolInput({ values, initial, modalityFee: modalityFeeOf(values.modalityId), initialModalityFee }))
  }
  const onInvalid = () => setFormError(`Los cambios del expediente tienen campos inválidos. Abre «${editLabel}» para revisarlos.`)
  const sendCorrection = async () => {
    if (saving || sending.current || delay > 0) return
    if (checkingPermission || !correctionPermission.canSubmit) return
    setFormError(null)
    if (items.length > 0 && !effectiveId) {
      return
    }
    sending.current = true
    setSubmitting(true)
    try {
      if (!draft) await submitCorrection({ correctionComment: methods.getValues('correctionComment').trim() || undefined })
      else await methods.handleSubmit(onValid, onInvalid)()
    } finally {
      sending.current = false
      setSubmitting(false)
    }
  }

  return <FormDialog size="lg" onClose={onClose} title="Subsanar observación" description={`Expediente ${protocol.expedientNumber}`} footer={
    <div className="grid w-full gap-3">
      {formError && <FormAlert>{formError}</FormAlert>}
      {correctionPermission.reason && <FormAlert>{correctionPermission.reason}</FormAlert>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button data-form-dismiss type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button type="submit" form={formId} disabled={delay > 0 || saving || unavailable || checkingPermission || !correctionPermission.canSubmit} title={correctionPermission.reason} loading={saving}>
          Subsanar observación{delay > 0 ? ` (${delay})` : ''}
        </Button>
      </div>
    </div>
  }>
    <form id={formId} data-slot="protocol-correction-form" className="grid gap-5" onSubmit={(event) => { event.preventDefault(); void sendCorrection() }} noValidate>
      {unavailable && !saving && <FormAlert>Esta observación ya no está disponible. Cierra la ventana y elige «Subsanar» en una observación pendiente.</FormAlert>}
      {selectedItem && <section className="grid min-w-0 gap-2 bg-muted p-4">
        <p className="m-0 text-xs font-semibold text-muted-foreground">Tipo de observación</p>
        <h3 className="text-section font-semibold">{selectedItem.type?.name ?? 'General'}</h3>
        <p className="m-0 text-xs font-semibold text-muted-foreground">Descripción</p>
        <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{selectedItem.text}</p>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {remaining > 0 && <span className={`${COMMITTEE_COLOR_CLASSES[selectedItem.committee]} px-2 py-1 font-mono`}>{selectedItem.committee}</span>}
          <span className="font-mono">{formatReviewDate(selectedItem.createdAt)}</span>
        </div>
      </section>}
      {effectiveId && <section className="grid min-w-0 gap-3" aria-label="Subsanaciones para esta observación">
        <h3 className="text-section font-semibold">Subsanaciones de esta observación</h3>
        <CorrectionSubmissionsList protocolId={protocol.id} scope="staff" observationId={effectiveId} submissions={submissions.data ?? []} loading={submissions.isPending} isError={submissions.isError} error={submissions.error} onRetry={() => void submissions.refetch()} emptyMessage="Aún no hay subsanaciones para esta observación." />
      </section>}
      {canCorrectProtocolData(roles) && <div className="flex justify-start">
        <Button data-form-dismiss type="button" variant="secondary" className="h-auto min-h-10 whitespace-normal px-4 py-2" onClick={() => navigate(protocolEditPath(protocol.id, committeeRoute), {
          state: { correctionDraft: { values: methods.getValues(), observationId: effectiveId } },
        })}><Pencil aria-hidden="true" />{editLabel}</Button>
      </div>}
      {draft && <section className="grid gap-2 bg-muted p-4 text-sm">
        <h3 className="font-semibold">Cambios preparados</h3>
        <p>Estos cambios aún no se han enviado.</p>
        {changes.length ? <ul className="m-0 grid list-disc gap-1 pl-4">{changes.map((label) => <li key={label}>{label}</li>)}</ul> : <p>No hay cambios en los documentos ni en los datos del protocolo.</p>}
      </section>}
      <FormTextarea control={control} name="correctionComment" id={`${formId}-comment`} rows={3} maxLength={2000}
        label="Comentario de la corrección (opcional)" hint="Describe lo que se corrigió, para facilitar la revisión del comité." />
      {!unavailable && <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{remaining > 0
        ? `${remaining === 1 ? 'Quedará 1 pendiente' : `Quedarán ${remaining} pendientes`}; el protocolo sigue Observado y no se envía correo. La corrección no se puede editar.`
        : `Pasa a Sin observación, vuelve a revisión del ${correctionCommittee} y se avisa por correo al equipo. La corrección no se puede editar.`}</p>}
    </form>
  </FormDialog>
}
