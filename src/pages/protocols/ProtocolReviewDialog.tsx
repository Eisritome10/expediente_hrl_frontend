import { useEffect, useState } from 'react'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { Alert, Button, Card, Dialog, IconButton, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormCombobox, FormSelect, FormTextarea } from '@/components/shared/form'
import { RadioCardGroup, type RadioCardOption } from '@/components/shared/RadioCardGroup'
import { useCreateProtocolReview } from '@/hooks/useProtocolReviews'
import { useReviewTypesList } from '@/hooks/useReviewTypes'
import { getProtocolErrorMessage } from '@/pages/protocols/protocol-error-messages'
import { COMMITTEE_NAMES, OBSERVATION_TYPES, OBSERVATION_TYPE_LABELS } from '@/pages/protocols/protocol-review-labels'
import type {
  Committee,
  CreateProtocolReviewInput,
  ObservationType,
  Protocol,
  ReviewOutcome,
  RiskLevel,
} from '@/types/entities'

interface ObservationRow {
  type: ObservationType | ''
  text: string
}

interface ReviewFormValues {
  outcome: ReviewOutcome
  observations: ObservationRow[]
  riskLevel: RiskLevel | ''
  reviewTypeId: string
}

// Al observar siempre hay una observación lista; el tipo por defecto es "Otro" y se puede cambiar.
const EMPTY_ROW: ObservationRow = { type: 'OTHER', text: '' }

const SUBMIT_LABEL: Record<ReviewOutcome, string> = {
  OBSERVED: 'Registrar observaciones',
  APPROVED: 'Aprobar protocolo',
  FINALIZED: 'Finalizar protocolo',
}

export function ProtocolReviewDialog({
  open,
  onClose,
  protocol,
  cicClosed,
}: {
  open: boolean
  onClose: () => void
  protocol: Protocol
  cicClosed: boolean
}) {
  // El comité se deriva del estado del protocolo (solo lectura): si el CIC ya cerró,
  // el dictamen corresponde al CIEI; de lo contrario, al CIC.
  const committee: Committee = cicClosed ? 'CIEI' : 'CIC'

  if (!open) return null

  return (
    <Dialog onClose={onClose} title="Registrar dictamen" maxWidth="calc(var(--space-6) * 18)">
      <SharedDialogBody onClose={onClose}>
        <ReviewForm protocol={protocol} committee={committee} onClose={onClose} />
      </SharedDialogBody>
    </Dialog>
  )
}

function ReviewForm({
  protocol,
  committee,
  onClose,
}: {
  protocol: Protocol
  committee: Committee
  onClose: () => void
}) {
  const createReview = useCreateProtocolReview(protocol.id)
  const { data: reviewTypesData, isPending: loadingReviewTypes } = useReviewTypesList({ page: 1, limit: 100 })
  const reviewTypeOptions = (reviewTypesData?.data ?? []).map((reviewType) => ({ id: reviewType.id, label: reviewType.name }))
  const [formError, setFormError] = useState<string | null>(null)
  const isCiei = committee === 'CIEI'

  // El certificado de buenas prácticas se registró al crear el protocolo (aplica cuando hace uso de HC).
  // El CIEI lo evalúa, pero su falta no impide finalizar.
  const certificateMissing = protocol.usesClinicalHistory && !protocol.goodPracticesCertificate

  // El CIEI no puede finalizar con una observación pendiente de corregir.
  const canFinalize = isCiei && protocol.status !== 'CIEI_OBSERVED'
  const finalizeBlockedReason = 'Disponible cuando el CIEI no tenga observaciones pendientes de corregir.'
  const canApprove = !isCiei && protocol.status !== 'CIC_OBSERVED'
  const approveBlockedReason = 'Disponible cuando el CIC no tenga observaciones pendientes de corregir.'

  const {
    handleSubmit,
    watch,
    control,
    setError,
    formState: { isSubmitting },
  } = useForm<ReviewFormValues>({
    defaultValues: { outcome: 'OBSERVED', observations: [EMPTY_ROW], riskLevel: '', reviewTypeId: '' },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'observations' })

  const outcome = watch('outcome')
  const isObserving = outcome === 'OBSERVED'
  // Al aprobar o finalizar el comentario es opcional: no se muestra hasta que se pide con "Agregar comentario".
  const [commentsOpen, setCommentsOpen] = useState(false)
  const showRows = isObserving || commentsOpen

  // Al elegir "Observar" siempre hay al menos una observación lista para escribir.
  useEffect(() => {
    if (isObserving && fields.length === 0) append(EMPTY_ROW)
  }, [isObserving, fields.length, append])
  const isFinalizing = outcome === 'FINALIZED'

  // Cambiar de resultado vuelve a plegar los comentarios opcionales.
  useEffect(() => {
    setCommentsOpen(false)
  }, [outcome])

  const openComments = () => {
    if (fields.length === 0) append(EMPTY_ROW)
    setCommentsOpen(true)
  }

  const removeRow = (index: number) => {
    // Quitar el último comentario opcional deja otra vez solo el botón.
    if (!isObserving && fields.length === 1) setCommentsOpen(false)
    remove(index)
  }

  const outcomeOptions: RadioCardOption<ReviewOutcome>[] = [
    {
      value: 'OBSERVED',
      label: 'Observar',
      description: 'Devuelve el expediente al investigador con observaciones por corregir.',
    },
    isCiei
      ? {
          value: 'FINALIZED',
          label: 'Finalizar con aprobación ética',
          description: 'Cierra el proceso. Requiere el nivel de riesgo y el tipo de revisión.',
          disabled: !canFinalize,
          disabledReason: finalizeBlockedReason,
        }
      : {
          value: 'APPROVED',
          label: 'Aprobar',
          description: 'El CIC da su visto bueno y el protocolo pasa al Comité de Ética (CIEI).',
          disabled: !canApprove,
          disabledReason: approveBlockedReason,
        },
  ]

  const onSubmit = async (values: ReviewFormValues) => {
    setFormError(null)
    let hasErrors = false

    // Las filas sin texto se descartan (salvo que al observar no quede ninguna completa); una fila con texto pero sin
    // tipo es un error.
    const completed: { type: ObservationType; text: string }[] = []
    const rows = isObserving || commentsOpen ? values.observations : []
    rows.forEach((row, index) => {
      const text = row.text.trim()
      if (!text) return
      if (!row.type) {
        setError(`observations.${index}.type`, { type: 'validate', message: 'Selecciona el tipo de observación.' })
        hasErrors = true
        return
      }
      completed.push({ type: row.type, text })
    })

    if (values.outcome === 'OBSERVED' && completed.length === 0 && !hasErrors) {
      if (values.observations.length === 0) {
        setFormError('Agrega al menos una observación para devolver el protocolo al investigador.')
        return
      }
      setError('observations.0.text', { type: 'validate', message: 'Describe qué debe corregir el investigador.' })
      hasErrors = true
    }

    if (isCiei && values.outcome === 'FINALIZED' && !values.riskLevel) {
      setError('riskLevel', { type: 'validate', message: 'Selecciona el nivel de riesgo.' })
      hasErrors = true
    }

    if (isCiei && values.outcome === 'FINALIZED' && !values.reviewTypeId) {
      setError('reviewTypeId', { type: 'validate', message: 'Selecciona el tipo de revisión.' })
      hasErrors = true
    }

    if (hasErrors) return

    const payload: CreateProtocolReviewInput = {
      committee,
      outcome: values.outcome,
      observations: completed,
      // El nivel de riesgo y el tipo de revisión solo los establece el CIEI al finalizar.
      ...(isCiei && values.outcome === 'FINALIZED' && values.riskLevel ? { riskLevel: values.riskLevel } : {}),
      ...(isCiei && values.outcome === 'FINALIZED' && values.reviewTypeId ? { reviewTypeId: values.reviewTypeId } : {}),
    }

    try {
      await createReview.mutateAsync(payload)
      onClose()
    } catch (error: unknown) {
      setFormError(getProtocolErrorMessage(error))
    }
  }

  return (
    // hrl-nativo: formulario semántico para el envío y validación de react-hook-form.
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Stack gap={5}>
        {/* hrl-nativo: texto introductorio sin primitivo tipográfico en el kit. */}
        <p className="ex-protocol-text">
          Dictamen del <strong>{COMMITTEE_NAMES[committee]}</strong> sobre el expediente{' '}
          <strong>{protocol.expedientNumber}</strong>.
        </p>

        <Controller name="outcome" control={control} render={({ field }) => (
          <RadioCardGroup legend="Resultado del dictamen" value={field.value} onChange={field.onChange} options={outcomeOptions} />
        )} />

        {showRows ? (
          <Card title={isObserving ? 'Observaciones' : 'Comentario (opcional)'} headingLevel={3}
            subtitle={isObserving ? 'Cada observación lleva su tipo. El investigador las verá agrupadas por tipo para saber qué corregir.' : undefined}>
            <Stack gap={3}>
              {fields.map((field, index) => (
                <Stack key={field.id} gap={3} className="ex-protocol-review-row">
                  <Stack direction="row" align="start" gap={3}>
                    <Stack className="ex-protocol-review-type">
                      <FormSelect control={control} name={`observations.${index}.type`}
                        label={isObserving ? 'Tipo de observación' : 'Tipo de comentario'}
                        id={`observations.${index}.type`}
                        options={[
                          { value: '', label: 'Selecciona un tipo' },
                          ...OBSERVATION_TYPES.map((type) => ({ value: type, label: OBSERVATION_TYPE_LABELS[type] })),
                        ]} />
                    </Stack>
                    <IconButton type="button" icon="sh-trash" onClick={() => removeRow(index)}
                      className="ex-protocol-review-remove"
                      aria-label={`Quitar ${isObserving ? 'observación' : 'comentario'} ${index + 1}`} />
                  </Stack>
                  <FormTextarea control={control} name={`observations.${index}.text`}
                    label={isObserving ? 'Observación' : 'Comentario'} id={`observations.${index}.text`} rows={3} />
                </Stack>
              ))}
              <Stack align="start">
                <Button type="button" tone="ghost" icon="sh-plus" onClick={() => append(EMPTY_ROW)}>
                  {isObserving ? 'Agregar observación' : 'Agregar otro comentario'}
                </Button>
              </Stack>
            </Stack>
          </Card>
        ) : (
          <Stack align="start">
            <Button type="button" tone="ghost" icon="sh-plus" onClick={openComments}>Agregar comentario</Button>
          </Stack>
        )}

        {isCiei && isFinalizing && (
          <Card title="Evaluación ética" headingLevel={3}>
            <Stack gap={4}>
              <FormSelect control={control} name="riskLevel" id="riskLevel" label="Nivel de riesgo" required
                hint="Solo el CIEI establece el nivel de riesgo."
                options={[
                  { value: '', label: 'Selecciona un nivel' },
                  { value: 'NO_RISK', label: 'Sin riesgo' },
                  { value: 'MINIMAL_RISK', label: 'Riesgo mínimo' },
                  { value: 'MODERATE_RISK', label: 'Riesgo moderado' },
                  { value: 'HIGH_RISK', label: 'Alto riesgo' },
                ]} />
              <FormCombobox control={control} name="reviewTypeId" id="reviewTypeId" label="Tipo de revisión" required
                options={reviewTypeOptions} placeholder="Selecciona el tipo de revisión" loading={loadingReviewTypes} />
              {certificateMissing && (
                <Alert tone="warning">
                  El protocolo requiere revisión de historia clínica y no tiene certificado de buenas prácticas registrado. Esto no
                  impide finalizar: puedes finalizar igual o, si prefieres, observarlo para que se complete.
                </Alert>
              )}
            </Stack>
          </Card>
        )}

        {formError && <FormAlert>{formError}</FormAlert>}

        <Stack direction="row" wrap justify="end" gap={2} className="ex-catalog-form-actions">
          <Button type="button" tone="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={isSubmitting} loadingText={SUBMIT_LABEL[outcome]}>
            {SUBMIT_LABEL[outcome]}
          </Button>
        </Stack>
      </Stack>
    </form>
  )
}
