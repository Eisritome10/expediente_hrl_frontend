import { useEffect } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { FormField, Input, Select } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Switch'
import { HC_REVIEW_FEE, type ProtocolFormValues } from '@/schemas/protocol.schema'

export function HistoriaClinicaStep() {
  const {
    register,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<ProtocolFormValues>()

  const usesClinicalHistory = watch('usesClinicalHistory')
  const requiresClinicalHistoryReview = watch('requiresClinicalHistoryReview')
  const goodPracticesCertificate = watch('goodPracticesCertificate')
  const clinicalHistoryReceiptType = watch('clinicalHistoryReceiptType')
  const isClinicalHistoryTransfer = clinicalHistoryReceiptType === 'TRANSFERENCIA'

  // El flujo es condicional en cascada: sin uso de HC no hay revisión ni certificado; con revisión, el monto es fijo.
  useEffect(() => {
    if (!usesClinicalHistory) {
      setValue('requiresClinicalHistoryReview', false)
      setValue('clinicalHistoryReceiptType', '')
      setValue('clinicalHistoryReceiptNumber', '')
      setValue('goodPracticesCertificate', false)
    } else if (requiresClinicalHistoryReview) {
      setValue('clinicalHistoryReviewAmount', HC_REVIEW_FEE)
    } else {
      setValue('clinicalHistoryReceiptType', '')
      setValue('clinicalHistoryReceiptNumber', '')
    }
  }, [usesClinicalHistory, requiresClinicalHistoryReview, setValue])

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-text-muted">Uso y revisión de historias clínicas del protocolo.</p>

      <Switch
        checked={usesClinicalHistory}
        onChange={(checked) => setValue('usesClinicalHistory', checked, { shouldValidate: true })}
        label="¿Hace uso de historias clínicas?"
        description="Indica si el protocolo de investigación utiliza historias clínicas."
      />

      {usesClinicalHistory && (
        <Switch
          checked={requiresClinicalHistoryReview}
          onChange={(checked) => setValue('requiresClinicalHistoryReview', checked, { shouldValidate: true })}
          label="¿Requiere revisión de HC de estadística?"
          description="Indica si requiere la revisión de historias clínicas por el área de Estadística."
        />
      )}

      {usesClinicalHistory && requiresClinicalHistoryReview && (
        <div className="grid gap-5 rounded-lg border border-border bg-surface-muted/60 p-4 sm:grid-cols-3">
          <FormField label="Monto (S/)" htmlFor="clinicalHistoryReviewAmount" hint="Monto fijo de la revisión; no se edita." error={errors.clinicalHistoryReviewAmount?.message}>
            <Input
              id="clinicalHistoryReviewAmount"
              type="number"
              readOnly
              tabIndex={-1}
              error={errors.clinicalHistoryReviewAmount?.message}
              {...register('clinicalHistoryReviewAmount', { valueAsNumber: true })}
            />
          </FormField>

          <FormField label="Tipo de comprobante" htmlFor="clinicalHistoryReceiptType" error={errors.clinicalHistoryReceiptType?.message} required>
            <Controller
              control={control}
              name="clinicalHistoryReceiptType"
              render={({ field }) => (
                <Select id="clinicalHistoryReceiptType" error={errors.clinicalHistoryReceiptType?.message} {...field}>
                  <option value="">Selecciona...</option>
                  <option value="BOLETA">Boleta</option>
                  <option value="FACTURA">Factura</option>
                  <option value="TRANSFERENCIA">Transferencia</option>
                </Select>
              )}
            />
          </FormField>

          <FormField
            label={isClinicalHistoryTransfer ? 'N° de transferencia' : 'N° de comprobante'}
            htmlFor="clinicalHistoryReceiptNumber"
            hint={isClinicalHistoryTransfer ? 'Número de operación de la transferencia.' : 'Serie y correlativo, p. ej. B001-00001234 o F001-00001234.'}
            error={errors.clinicalHistoryReceiptNumber?.message}
            required
          >
            <Input
              id="clinicalHistoryReceiptNumber"
              placeholder={isClinicalHistoryTransfer ? 'Número de operación' : 'B001-00001234'}
              className="uppercase"
              error={errors.clinicalHistoryReceiptNumber?.message}
              {...register('clinicalHistoryReceiptNumber')}
            />
          </FormField>
        </div>
      )}

      {usesClinicalHistory && (
        <Switch
          checked={goodPracticesCertificate}
          onChange={(checked) => setValue('goodPracticesCertificate', checked, { shouldValidate: true })}
          label="Cuenta con certificado de buenas prácticas"
          description="Se solicita porque el protocolo hace uso de historias clínicas."
        />
      )}

    </div>
  )
}
