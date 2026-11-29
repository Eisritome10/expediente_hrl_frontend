import { useContext } from 'react'
import { ProtocolEditingContext } from '@/pages/protocols/steps/editing-context'
import { useEffect } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { Grid, Stack, Switch } from '@hrl/core-ui'
import { FormInput, FormSelect } from '@/components/shared/form'
import { FormKitControl } from '@/components/shared/form/FormInput'
import { HC_REVIEW_FEE, type ProtocolFormValues } from '@/schemas/protocol.schema'

export function HistoriaClinicaStep() {
  const editing = useContext(ProtocolEditingContext)
  const {
    control,
    watch,
    setValue,
    formState: { dirtyFields },
  } = useFormContext<ProtocolFormValues>()

  const usesClinicalHistory = watch('usesClinicalHistory')
  const requiresClinicalHistoryReview = watch('requiresClinicalHistoryReview')
  const goodPracticesCertificate = watch('goodPracticesCertificate')
  const clinicalHistoryReceiptType = watch('clinicalHistoryReceiptType')
  const isClinicalHistoryTransfer = clinicalHistoryReceiptType === 'TRANSFERENCIA'

  // El flujo es condicional en cascada: sin uso de HC no hay revisión ni certificado; con revisión, el monto es fijo.
  useEffect(() => {
    if (editing && !dirtyFields.usesClinicalHistory && !dirtyFields.requiresClinicalHistoryReview) return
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
  }, [usesClinicalHistory, requiresClinicalHistoryReview, setValue, editing, dirtyFields.usesClinicalHistory, dirtyFields.requiresClinicalHistoryReview])

  return (
    <Stack gap={4} className="ex-protocol-step">
      {/* hrl-nativo: texto introductorio sin primitivo tipográfico en el kit. */}
      <p className="ex-protocol-step-description">Uso y revisión de historias clínicas del protocolo.</p>

      <Grid gap={4} className="ex-protocol-fields ex-protocol-fields-halves"
        style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
        <Controller name="informedConsent" control={control} render={({ field }) => (
          <FormKitControl controlRef={field.ref} onBlur={field.onBlur}>
            <Switch
              checked={watch('informedConsent')}
              onChange={(checked) => setValue('informedConsent', checked, { shouldValidate: true, shouldDirty: true })}
              label="¿Cuenta con consentimiento informado?"
              description="Indica si el protocolo cuenta con el consentimiento informado de los participantes."
            />
          </FormKitControl>
        )} />

        <Controller name="usesClinicalHistory" control={control} render={({ field }) => (
          <FormKitControl controlRef={field.ref} onBlur={field.onBlur}>
            <Switch
              checked={usesClinicalHistory}
              onChange={(checked) => setValue('usesClinicalHistory', checked, { shouldValidate: true, shouldDirty: true })}
              label="¿Hace uso de historias clínicas?"
              description="Indica si el protocolo de investigación utiliza historias clínicas."
            />
          </FormKitControl>
        )} />
      </Grid>

      {usesClinicalHistory && (
        <Controller name="requiresClinicalHistoryReview" control={control} render={({ field }) => (
          <FormKitControl controlRef={field.ref} onBlur={field.onBlur}>
            <Switch
              checked={requiresClinicalHistoryReview}
              onChange={(checked) => setValue('requiresClinicalHistoryReview', checked, { shouldValidate: true, shouldDirty: true })}
              label="¿Requiere revisión de HC de estadística?"
              description="Indica si requiere la revisión de historias clínicas por el área de Estadística."
            />
          </FormKitControl>
        )} />
      )}

      {usesClinicalHistory && requiresClinicalHistoryReview && (
        <Grid gap={4} className="ex-protocol-fields ex-protocol-payment-fields ex-protocol-fields-payment"
          style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
          <FormInput name="clinicalHistoryReviewAmount" control={control} label="Monto (S/)"
            hint="Monto fijo de la revisión; no se edita."
            id="clinicalHistoryReviewAmount"
            type="number"
            readOnly
            tabIndex={-1}
          />

          <FormSelect name="clinicalHistoryReceiptType" control={control} label="Tipo de comprobante"
            id="clinicalHistoryReceiptType" required options={[
              { value: '', label: 'Selecciona...' },
              { value: 'BOLETA', label: 'Boleta' },
              { value: 'FACTURA', label: 'Factura' },
              { value: 'TRANSFERENCIA', label: 'Transferencia' },
            ]} />

          <Stack className="ex-protocol-receipt">
            <FormInput name="clinicalHistoryReceiptNumber" control={control}
              label={isClinicalHistoryTransfer ? 'N° de transferencia' : 'N° de comprobante'}
              hint={isClinicalHistoryTransfer ? 'Número de operación de la transferencia.' : 'Serie y correlativo, p. ej. B001-00001234 o F001-00001234.'}
              required
              id="clinicalHistoryReceiptNumber"
              placeholder={isClinicalHistoryTransfer ? 'Número de operación' : 'B001-00001234'}
            />
          </Stack>
        </Grid>
      )}

      {usesClinicalHistory && (
        <Controller name="goodPracticesCertificate" control={control} render={({ field }) => (
          <FormKitControl controlRef={field.ref} onBlur={field.onBlur}>
            <Switch
              checked={goodPracticesCertificate}
              onChange={(checked) => setValue('goodPracticesCertificate', checked, { shouldValidate: true, shouldDirty: true })}
              label="Cuenta con certificado de buenas prácticas"
              description="Se solicita porque el protocolo hace uso de historias clínicas."
            />
          </FormKitControl>
        )} />
      )}

    </Stack>
  )
}
