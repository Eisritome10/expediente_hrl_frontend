import { useState, type JSX } from 'react'
import { useNavigate } from 'react-router-dom'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { FormAlert } from '@/components/ui/FormAlert'
import { FormField, Textarea } from '@/components/ui/Input'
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
}): JSX.Element {
  return (
    <Dialog open={open} onClose={onClose} title="Corregir observación" className="max-w-3xl!">
      {open && <CorrectForm protocol={protocol} observation={observation} onClose={onClose} draft={draft} />}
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
  const { methods, initial, initialModalityFee, modalityFeeOf } = useProtocolCorrectionForm(protocol, draft?.values)
  const {
    register,
    setError,
    formState: { errors, isSubmitting },
  } = methods
  const saving = isSubmitting || updateProtocol.isPending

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
    await submitCorrection(toUpdateProtocolInput({ values, initial, modalityFee, initialModalityFee }))
  }

  const onInvalid = () => {
    setFormError('Los cambios del expediente tienen campos inválidos. Abre «Seguir editando el protocolo» para revisarlos.')
  }

  const sendCorrection = async () => {
    if (saving) return
    setFormError(null)
    if (!hasDraft) {
      await submitCorrection({ correctionComment: methods.getValues('correctionComment').trim() || undefined })
      return
    }
    await methods.handleSubmit(onValid, onInvalid)()
  }

  return (
    <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-5" noValidate>
      {observation && observation.observations.length > 0 && (
        <div className="flex max-h-56 flex-col gap-2 overflow-y-auto rounded-lg border border-amber-300 bg-amber-50 px-4 py-3">
          <p className="text-xs font-medium text-amber-900">
            Observaciones del {COMMITTEE_NAMES[observation.committee]}
          </p>
          <ObservationList observations={observation.observations} />
        </div>
      )}

      <div className="flex flex-col items-start gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => navigate(protocolEditPath(protocol.id), {
            state: { correctionDraft: { values: methods.getValues() } },
          })}
        >
          {hasDraft ? 'Seguir editando el protocolo' : 'Editar protocolo completo'}
        </Button>
        {!hasDraft && (
          <p className="text-xs text-text-muted">
            Si la corrección se hizo fuera del sistema, no hace falta editar el protocolo: deja un comentario y envía.
          </p>
        )}
      </div>

      {hasDraft && (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3">
          <p className="text-sm text-amber-900">
            Hay cambios en el expediente que se enviarán junto con la corrección.
          </p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              methods.reset({ ...initial, correctionComment: methods.getValues('correctionComment') })
              setHasDraft(false)
            }}
          >
            Descartar cambios
          </Button>
        </div>
      )}

      <FormField
        label="Comentario de la corrección (opcional)"
        htmlFor="correctionComment"
        hint="Describe lo que se corrigió, sobre todo si el cambio se hizo fuera del sistema o no se puede hacer aquí."
        error={errors.correctionComment?.message}
      >
        <Textarea id="correctionComment" rows={3} maxLength={2000} {...register('correctionComment')} />
      </FormField>

      <p className="text-sm text-text-muted">
        Al enviar, el protocolo pasa a estado <strong className="font-semibold text-text">Corregido</strong> y el comité
        podrá volver a evaluarlo.
      </p>

      {formError && <FormAlert>{formError}</FormAlert>}

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="button" loading={saving} onClick={sendCorrection}>
          Enviar corrección
        </Button>
      </div>
    </form>
  )
}
