import { Alert, Stack } from '@hrl/core-ui'
import { useContext, useEffect, useId, type Ref } from 'react'
import { ProtocolEditingContext } from '@/features/protocolos/components/steps/editing-context'
import { Controller, useFormContext } from 'react-hook-form'
import { FormInput, FormSelect } from '@/components/shared/form'
import type { ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'

type ClinicalHistorySwitchRowProps = {
  id: string
  label: string
  description: string
  checked: boolean
  fieldRef: Ref<HTMLButtonElement>
  name: string
  onBlur: () => void
  onToggle: () => void
}

function ClinicalHistorySwitchRow({
  id,
  label,
  description,
  checked,
  fieldRef,
  name,
  onBlur,
  onToggle,
}: ClinicalHistorySwitchRowProps) {
  return (
    <div data-slot="field" className="ex-hc-row">
      <div className="ex-hc-row__text">
        <label id={`${id}-label`} data-slot="field-label" htmlFor={id} className="ex-form-label">{label}</label>
        <p data-slot="field-description" id={`${id}-description`} className="ex-wizard-hint">
          {description}
        </p>
      </div>
      <Stack direction="row" align="center" gap={2} data-slot="form-toggle-control" className="ex-wizard-toggle ex-hc-row__control">
        {/* hrl-nativo: Switch no reenvía ref, id, name ni onBlur. */}
        <button type="button" role="switch" ref={fieldRef} id={id} name={name}
          className="ex-wizard-institutional__switch" onBlur={onBlur} aria-checked={checked}
          aria-labelledby={`${id}-label`}
          onClick={onToggle}
          aria-describedby={`${id}-description`}><span aria-hidden="true" className="ex-wizard-institutional__thumb" /></button>
      </Stack>
    </div>
  )
}

export function HistoriaClinicaStep() {
  const switchId = useId()
  const editing = useContext(ProtocolEditingContext)
  const {
    control,
    watch,
    setValue,
    formState: { dirtyFields },
  } = useFormContext<ProtocolFormValues>()

  const isAmendment = watch('isAmendment')
  const exonerado = watch('isAgreement') || isAmendment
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
    } else if (!requiresClinicalHistoryReview) {
      setValue('clinicalHistoryReceiptType', '')
      setValue('clinicalHistoryReceiptNumber', '')
    }
  }, [usesClinicalHistory, requiresClinicalHistoryReview, setValue, editing, dirtyFields.usesClinicalHistory, dirtyFields.requiresClinicalHistoryReview])

  return (
    <Stack gap={4} data-slot="clinical-history-step" className="ex-wizard-catalog">
      <div data-slot="clinical-history-fields" className="ex-hc-list">
        <Controller name="informedConsent" control={control} render={({ field }) => (
          <ClinicalHistorySwitchRow
            id={`${switchId}-informedConsent`}
            label="¿Cuenta con consentimiento informado?"
            description="Indica si el protocolo cuenta con el consentimiento informado de los participantes."
            checked={watch('informedConsent')}
            fieldRef={field.ref}
            name={field.name}
            onBlur={field.onBlur}
            onToggle={() => setValue('informedConsent', !watch('informedConsent'), { shouldValidate: true, shouldDirty: true })}
          />
        )} />

        <Controller name="usesClinicalHistory" control={control} render={({ field }) => (
          <ClinicalHistorySwitchRow
            id={`${switchId}-usesClinicalHistory`}
            label="¿Hace uso de historias clínicas?"
            description="Indica si el protocolo de investigación utiliza historias clínicas."
            checked={usesClinicalHistory}
            fieldRef={field.ref}
            name={field.name}
            onBlur={field.onBlur}
            onToggle={() => setValue('usesClinicalHistory', !usesClinicalHistory, { shouldValidate: true, shouldDirty: true })}
          />
        )} />

        {usesClinicalHistory && (
          <div className="ex-hc-dependents">
            {usesClinicalHistory && (
              <Controller name="requiresClinicalHistoryReview" control={control} render={({ field }) => (
                <ClinicalHistorySwitchRow
                  id={`${switchId}-requiresClinicalHistoryReview`}
                  label="¿Requiere revisión de HC de estadística?"
                  description="Indica si requiere la revisión de historias clínicas por el área de Estadística."
                  checked={requiresClinicalHistoryReview}
                  fieldRef={field.ref}
                  name={field.name}
                  onBlur={field.onBlur}
                  onToggle={() => setValue('requiresClinicalHistoryReview', !requiresClinicalHistoryReview, { shouldValidate: true, shouldDirty: true })}
                />
              )} />
            )}

            {usesClinicalHistory && requiresClinicalHistoryReview && exonerado && (
              <div data-slot="clinical-history-exemption">
                <Alert tone="success">
                  Exonerado de la revisión de HC (S/ 0.00)
                  {isAmendment ? ': las enmiendas no pagan revisión.' : ': los protocolos de convenio no pagan revisión.'}
                </Alert>
              </div>
            )}

            {usesClinicalHistory && requiresClinicalHistoryReview && !exonerado && (
              <div data-slot="clinical-history-payment-fields" className="ex-wizard-payment-fields ex-hc-payment">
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

                <div data-slot="payment-receipt" className="ex-wizard-receipt">
                  <FormInput name="clinicalHistoryReceiptNumber" control={control}
                    label={isClinicalHistoryTransfer ? 'N° de transferencia' : 'N° de comprobante'}
                    hint={isClinicalHistoryTransfer ? 'Número de operación de la transferencia.' : 'Serie y correlativo, p. ej. B001-00001234 o F001-00001234.'}
                    required
                    id="clinicalHistoryReceiptNumber"
                    placeholder={isClinicalHistoryTransfer ? 'Número de operación' : 'B001-00001234'}
                  />
                </div>
              </div>
            )}

            {usesClinicalHistory && (
              <Controller name="goodPracticesCertificate" control={control} render={({ field }) => (
                <ClinicalHistorySwitchRow
                  id={`${switchId}-goodPracticesCertificate`}
                  label="Cuenta con certificado de buenas prácticas"
                  description="Se solicita porque el protocolo hace uso de historias clínicas."
                  checked={goodPracticesCertificate}
                  fieldRef={field.ref}
                  name={field.name}
                  onBlur={field.onBlur}
                  onToggle={() => setValue('goodPracticesCertificate', !goodPracticesCertificate, { shouldValidate: true, shouldDirty: true })}
                />
              )} />
            )}
          </div>
        )}
      </div>
    </Stack>
  )
}
