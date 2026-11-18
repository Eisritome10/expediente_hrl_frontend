import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button, Dialog, Stack } from '@hrl/core-ui'
import { SharedDialogBody } from '@/components/shared/ConfirmDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormCombobox, FormSelect } from '@/components/shared/form'
import { useSaveEthicsAssessment } from '@/hooks/useProtocols'
import { useReviewTypesList } from '@/hooks/useReviewTypes'
import { getProtocolErrorMessage } from '@/pages/protocols/protocol-error-messages'
import type { Protocol, RiskLevel } from '@/types/entities'

type Values = { riskLevel: RiskLevel | ''; reviewTypeId: string }

export function EthicsAssessmentDialog({ protocol, onClose }: { protocol: Protocol; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null)
  const save = useSaveEthicsAssessment()
  const types = useReviewTypesList({ page: 1, limit: 100 })
  const { control, handleSubmit, setError: setFieldError } = useForm<Values>({
    defaultValues: { riskLevel: protocol.riskLevel ?? '', reviewTypeId: protocol.reviewType?.id ?? '' },
  })
  const onSubmit = async (values: Values) => {
    setError(null)
    if (!values.riskLevel) setFieldError('riskLevel', { message: 'Selecciona el nivel de riesgo.' })
    if (!values.reviewTypeId) setFieldError('reviewTypeId', { message: 'Selecciona el tipo de revisión.' })
    if (!values.riskLevel || !values.reviewTypeId) return
    try {
      await save.mutateAsync({ id: protocol.id, riskLevel: values.riskLevel, reviewTypeId: values.reviewTypeId })
      onClose()
    } catch (err) { setError(getProtocolErrorMessage(err)) }
  }
  return <Dialog title="Evaluación ética" onClose={onClose} maxWidth="calc(var(--space-6) * 18)">
    <SharedDialogBody onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={4}>
          <p className="ex-protocol-text">Registra la evaluación ética antes de emitir un dictamen.</p>
          <FormSelect control={control} name="riskLevel" id="ethics-riskLevel" label="Nivel de riesgo" required options={[
            { value: '', label: 'Selecciona un nivel' },
            { value: 'NO_RISK', label: 'Sin riesgo' },
            { value: 'MINIMAL_RISK', label: 'Riesgo mínimo' },
            { value: 'MODERATE_RISK', label: 'Riesgo moderado' },
            { value: 'HIGH_RISK', label: 'Alto riesgo' },
          ]} />
          <FormCombobox control={control} name="reviewTypeId" id="ethics-reviewTypeId" label="Tipo de revisión" required
            options={(types.data?.data ?? []).filter((type) => ['EXPEDITA', 'COMPLETA'].includes(type.name)).map((type) => ({ id: type.id, label: type.name, meta: type.description ?? undefined }))}
            loading={types.isPending} placeholder="Selecciona el tipo de revisión" />
          {types.isError && <FormAlert>No se pudieron cargar los tipos de revisión.</FormAlert>}
          {error && <FormAlert>{error}</FormAlert>}
          <Stack direction="row" justify="end" gap={2}>
            <Button type="button" tone="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={save.isPending}>Guardar evaluación</Button>
          </Stack>
        </Stack>
      </form>
    </SharedDialogBody>
  </Dialog>
}
