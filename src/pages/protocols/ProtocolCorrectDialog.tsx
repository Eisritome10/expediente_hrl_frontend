import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Dialog, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormCheckbox, FormInput, FormSelect, FormTextarea } from '@/components/shared/form'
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
}: {
  open: boolean
  onClose: () => void
  protocol: Protocol
  /** Último dictamen OBSERVED: se muestra aquí para corregir sin salir del formulario. */
  observation: ObservedReview | null
  draft?: ProtocolCorrectionDraft
}) {
  if (!open) return null

  return (
    <Dialog onClose={onClose} title="Corregir observación" maxWidth="calc(var(--space-6) * 24)">
      <SharedDialogBody onClose={onClose}>
        <CorrectForm protocol={protocol} observation={observation} onClose={onClose} draft={draft} />
      </SharedDialogBody>
    </Dialog>
  )
}

function CorrectForm({
  protocol,
  observation,
  onClose,
  draft,
}: {
  protocol: Protocol
  observation: ObservedReview | null
  onClose: () => void
  draft?: ProtocolCorrectionDraft
}) {
  const navigate = useNavigate()
  const updateProtocol = useUpdateProtocol()
  const [formError, setFormError] = useState<string | null>(null)
  const [hasDraft, setHasDraft] = useState(draft !== undefined)
  const [fieldsOpen, setFieldsOpen] = useState(false)
  const { methods, initial, initialModalityFee, modalityFeeOf } = useProtocolCorrectionForm(protocol, draft?.values)
  const {
    control,
    setError,
    formState: { isSubmitting },
  } = methods
  const saving = isSubmitting || updateProtocol.isPending
  const exonerated = methods.watch('isAmendment') || methods.watch('isAgreement')
  const usesClinicalHistory = methods.watch('usesClinicalHistory')
  const isInstitutional = methods.watch('isInstitutional')

  const submitCorrection = async (payload: UpdateProtocolInput) => {
    try {
      await updateProtocol.mutateAsync({ id: protocol.id, payload })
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
    // Los campos de pago vacíos se envían como null para limpiar el dato histórico.
    if (!exonerated && !Number.isFinite(values.reviewPayment)) payload.reviewPayment = null
    await submitCorrection(payload)
  }

  const onInvalid = () => {
    setFormError('Los cambios del expediente tienen campos inválidos. Abre «Seguir editando el protocolo» para revisarlos.')
  }

  const sendCorrection = async () => {
    if (saving) return
    setFormError(null)
    if (!hasDraft) {
      const values = methods.getValues()
      const inlineChanged = (['title', 'executionLocation', 'receiptType', 'reviewReceipt', 'goodPracticesCertificate'] as const)
        .some((name) => values[name] !== initial[name])
      if (!inlineChanged) {
        await submitCorrection({ correctionComment: values.correctionComment.trim() || undefined })
        return
      }
      // Valida los campos corregibles; ambos datos del comprobante vacíos permiten limpiarlo con null.
      const valid = await methods.trigger([
        'title', 'executionLocation', 'correctionComment', 'goodPracticesCertificate',
        ...(!exonerated && (values.receiptType.trim() || values.reviewReceipt.trim())
          ? ['receiptType', 'reviewReceipt'] as const : []),
      ])
      if (valid) await onValid(values)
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

        <Stack align="start" gap={2}>
          <Button type="button" tone="ghost" aria-expanded={fieldsOpen} aria-controls="protocol-correct-fields"
            onClick={() => setFieldsOpen((value) => !value)}>
            {fieldsOpen ? 'Ocultar campos corregibles' : 'Mostrar campos corregibles'}
          </Button>
          <Button
            type="button"
            tone="ghost"
            onClick={() => navigate(protocolEditPath(protocol.id), {
              state: { correctionDraft: { values: methods.getValues() } },
            })}
          >
            {hasDraft ? 'Seguir editando el protocolo' : 'Editar protocolo completo'}
          </Button>
          {!hasDraft && (
            // hrl-nativo: ayuda de la corrección sin primitivo tipográfico en el kit.
            <p className="ex-protocol-meta">
              Si la corrección se hizo fuera del sistema, no hace falta editar el protocolo: deja un comentario y envía.
            </p>
          )}
        </Stack>

        {fieldsOpen && (
          <Stack id="protocol-correct-fields" gap={4}>
            <FormTextarea control={control} name="title" id="correction-title" label="Título" required />
            <FormInput control={control} name="executionLocation" id="correction-location"
              label="Lugar de ejecución" readOnly={isInstitutional} required />
            {!exonerated && (
              <Card title="Pago de revisión" headingLevel={3}>
                <Stack gap={4}>
                  <FormInput control={control} name="reviewPayment" id="correction-payment"
                    label="Pago de revisión (S/)" type="number" readOnly tabIndex={-1}
                    hint="Lo establece la modalidad; no se edita." />
                  <FormSelect control={control} name="receiptType" id="correction-receipt-type"
                    label="Tipo de comprobante" options={[
                      { value: '', label: 'Selecciona...' },
                      { value: 'BOLETA', label: 'Boleta' },
                      { value: 'FACTURA', label: 'Factura' },
                      { value: 'TRANSFERENCIA', label: 'Transferencia' },
                    ]} />
                  <FormInput control={control} name="reviewReceipt" id="correction-receipt" label="N° de comprobante" />
                </Stack>
              </Card>
            )}
            {usesClinicalHistory && (
              <FormCheckbox control={control} name="goodPracticesCertificate"
                label="Cuenta con certificado de buenas prácticas" />
            )}
          </Stack>
        )}

        {hasDraft && (
          <Alert tone="warning" action={
            <Button
              type="button"
              tone="ghost"
              onClick={() => {
                methods.reset({ ...initial, correctionComment: methods.getValues('correctionComment') })
                setHasDraft(false)
              }}
            >
              Descartar cambios
            </Button>
          }>
            Hay cambios en el expediente que se enviarán junto con la corrección.
          </Alert>
        )}

        <FormTextarea control={control} name="correctionComment" id="correctionComment" rows={3} maxLength={2000}
          label="Comentario de la corrección (opcional)"
          hint="Describe lo que se corrigió, sobre todo si el cambio se hizo fuera del sistema o no se puede hacer aquí."
        />

        {/* hrl-nativo: explicación del cambio de estado sin primitivo tipográfico en el kit. */}
        <p className="ex-protocol-step-description">
          Al enviar, el protocolo pasa a estado <strong>Corregido</strong> y el comité
          podrá volver a evaluarlo.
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
