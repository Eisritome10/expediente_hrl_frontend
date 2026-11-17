import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Dialog, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormTextarea } from '@/components/shared/form'
import { useProtocolCorrectionForm } from '@/hooks/useProtocolCorrectionForm'
import { useUpdateProtocol } from '@/hooks/useProtocols'
import { ObservationList } from '@/pages/protocols/ObservationList'
import { protocolEditPath, type ProtocolCorrectionDraft } from '@/pages/protocols/protocol-correction-draft'
import { toUpdateProtocolInput } from '@/pages/protocols/protocol-correction-payload'
import { getProtocolErrorMessage } from '@/pages/protocols/protocol-error-messages'
import { COMMITTEE_NAMES } from '@/pages/protocols/protocol-review-labels'
import type { ProtocolCorrectionFormValues } from '@/schemas/protocol-correction.schema'
import { ApiError } from '@/types/common'
import type { Committee, Protocol, ProtocolReviewObservation, UpdateProtocolInput } from '@/types/entities'

/** Dictamen observado que se está corrigiendo (solo se necesita el comité y la lista de observaciones). */
interface ObservedReview {
  committee: Committee
  observations: ProtocolReviewObservation[]
}

export function ProtocolCorrectDialog({
  open,
  onClose,
  protocol,
  observation,
  draft,
  observationId,
}: {
  open: boolean
  onClose: () => void
  protocol: Protocol
  /** Último dictamen OBSERVED: se muestra aquí para corregir sin salir del formulario. */
  observation: ObservedReview | null
  draft?: ProtocolCorrectionDraft
  observationId?: string
}) {
  if (!open) return null

  return (
    <Dialog onClose={onClose} title="Corregir observación" maxWidth="calc(var(--space-6) * 24)">
      <SharedDialogBody onClose={onClose}>
        <CorrectForm protocol={protocol} observation={observation} onClose={onClose} draft={draft} observationId={observationId} />
      </SharedDialogBody>
    </Dialog>
  )
}

function CorrectForm({
  protocol,
  observation,
  onClose,
  draft,
  observationId,
}: {
  protocol: Protocol
  observation: ObservedReview | null
  onClose: () => void
  draft?: ProtocolCorrectionDraft
  observationId?: string
}) {
  const navigate = useNavigate()
  const committee = useLocation().pathname.startsWith('/comite/')
  const updateProtocol = useUpdateProtocol()
  const [formError, setFormError] = useState<string | null>(null)
  const { methods, initial, initialModalityFee, modalityFeeOf } = useProtocolCorrectionForm(protocol, draft?.values)
  const {
    control,
    setError,
    formState: { isSubmitting },
  } = methods
  const saving = isSubmitting || updateProtocol.isPending

  const submitCorrection = async (payload: UpdateProtocolInput) => {
    try {
      await updateProtocol.mutateAsync({ id: protocol.id, payload: { ...payload, observationId } })
      onClose()
    } catch (error) {
      const message = getProtocolErrorMessage(error)
      setFormError(message)
      if (error instanceof ApiError && error.body?.errorCode === 'PROTOCOL_EXPEDIENT_NUMBER_ALREADY_EXISTS') {
        setError('expedientNumber', { type: 'server', message })
      }
    }
  }

  const onValid = async (values: ProtocolCorrectionFormValues) => {
    const modalityFee = modalityFeeOf(values.modalityId)
    const payload = toUpdateProtocolInput({ values, initial, modalityFee, initialModalityFee })
    await submitCorrection(payload)
  }

  const onInvalid = () => {
    setFormError('Los cambios del expediente tienen campos inválidos. Abre «Seguir editando el protocolo» para revisarlos.')
  }

  const sendCorrection = async () => {
    if (saving) return
    setFormError(null)
    if (!draft) {
      await submitCorrection({ correctionComment: methods.getValues('correctionComment').trim() || undefined })
      return
    }
    await methods.handleSubmit(onValid, onInvalid)()
  }

  return (
    // hrl-nativo: formulario semántico que conserva el envío explícito de la corrección.
    <form onSubmit={(e) => e.preventDefault()} noValidate>
      <Stack gap={5}>
        {observation && observation.observations.length > 0 && (
          <Card title={`Observaciones del ${COMMITTEE_NAMES[observation.committee]}`} headingLevel={3}>
            <Stack className="ex-protocol-correction-observations">
              <ObservationList observations={observation.observations} />
            </Stack>
          </Card>
        )}

        <Alert tone="info">Puedes añadir un comentario o editar el expediente para subsanar esta observación.</Alert>
        <Stack align="start">
          <Button type="button" tone="ghost" onClick={() => navigate(protocolEditPath(protocol.id, committee), {
            state: { correctionDraft: { values: methods.getValues(), observationId } },
          })}>{draft ? 'Seguir editando el protocolo' : 'Corregir documento (opcional)'}</Button>
        </Stack>

        <FormTextarea control={control} name="correctionComment" id="correctionComment" rows={3} maxLength={2000}
          label="Comentario de la corrección (opcional)"
          hint="Describe lo que se corrigió, para facilitar la revisión del comité."
        />

        {/* hrl-nativo: explicación del cambio de estado sin primitivo tipográfico en el kit. */}
        <p className="ex-protocol-step-description">
          El protocolo podrá aprobarse cuando se hayan subsanado todas las observaciones pendientes.
        </p>

        {formError && <FormAlert>{formError}</FormAlert>}

        <Stack direction="row" wrap justify="end" gap={2} className="ex-catalog-form-actions">
          <Button type="button" tone="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="button" loading={saving} loadingText="Enviar corrección" onClick={sendCorrection}>
            Enviar corrección
          </Button>
        </Stack>
      </Stack>
    </form>
  )
}
