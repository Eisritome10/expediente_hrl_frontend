import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button, Stack } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormCombobox, FormSelect } from '@/components/shared/form'
import { useSaveEthicsAssessment } from '@/features/protocolos/hooks/useProtocols'
import { useReviewTypesList } from '@/hooks/useReviewTypes'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import type { Protocol, RiskLevel } from '@/types/entities'

type Values = { riskLevel: RiskLevel | ''; reviewTypeId: string }

export function EthicsAssessmentDialog({ protocol, onClose }: { protocol: Protocol; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null)
  const save = useSaveEthicsAssessment()
  const types = useReviewTypesList({ page: 1, limit: 100 })
  const { control, handleSubmit } = useForm<Values>({ mode: 'onTouched', reValidateMode: 'onChange',
    defaultValues: { riskLevel: protocol.riskLevel ?? '', reviewTypeId: protocol.reviewType?.id ?? '' },
  })
  const onSubmit = async (values: Values) => {
    setError(null)
    if (!values.riskLevel || !values.reviewTypeId) return
    try {
      await save.mutateAsync({ id: protocol.id, riskLevel: values.riskLevel, reviewTypeId: values.reviewTypeId })
      onClose()
    } catch (err) { setError(getProtocolErrorMessage(err)) }
  }
  return <FormDialog size="md" title="Evaluación ética" onClose={onClose}>
    <form className="ex-protocolo-review__form" data-slot="ethics-assessment-form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <p data-slot="ethics-assessment-help" className="ex-protocolo-review__hint">Registra la evaluación ética antes de emitir un dictamen.</p>
      <FormSelect control={control} name="riskLevel" rules={{ validate: (value) => Boolean(value.trim()) || 'Selecciona el nivel de riesgo.' }} id="ethics-riskLevel" label="Nivel de riesgo" required options={[
        { value: '', label: 'Selecciona un nivel' },
        { value: 'NO_RISK', label: 'Sin riesgo' },
        { value: 'MINIMAL_RISK', label: 'Riesgo mínimo' },
        { value: 'MODERATE_RISK', label: 'Riesgo moderado' },
        { value: 'HIGH_RISK', label: 'Alto riesgo' },
      ]} />
      <FormCombobox control={control} name="reviewTypeId" rules={{ validate: (value) => Boolean(value.trim()) || 'Selecciona el tipo de revisión.' }} id="ethics-reviewTypeId" label="Tipo de revisión" required
        options={(types.data?.data ?? []).filter((type) => ['EXPEDITA', 'COMPLETA'].includes(type.name)).map((type) => ({ id: type.id, label: type.name, meta: type.description ?? undefined }))}
        loading={types.isPending} placeholder="Selecciona el tipo de revisión" />
      {types.isError && <FormAlert>No se pudieron cargar los tipos de revisión.</FormAlert>}
      {error && <FormAlert>{error}</FormAlert>}
      <Stack direction="row" wrap justify="end" gap={2} data-slot="ethics-assessment-actions">
        <Button className="ex-protocolo-review__action" data-form-dismiss type="button" tone="plain" onClick={onClose}>Cancelar</Button>
        <Button className="ex-protocolo-review__action" type="submit" loading={save.isPending} loadingText="Guardar evaluación">Guardar evaluación</Button>
      </Stack>
    </form>
  </FormDialog>
}
