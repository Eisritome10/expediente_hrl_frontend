import { Alert, Stack } from '@hrl/core-ui'
import { useContext, useEffect, useId } from 'react'
import { ProtocolEditingContext } from '@/features/protocolos/components/steps/editing-context'
import { Controller, useFormContext } from 'react-hook-form'
import { FormInput, FormSelect } from '@/components/shared/form'
import type { ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'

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
      <div data-slot="clinical-history-fields" className="ex-wizard-common-fields">
        <Controller name="informedConsent" control={control} render={({ field }) => (
          <Stack gap={2} data-slot="field" className="ex-form-field">
            <Stack direction="row" align="center" gap={2} data-slot="form-toggle-control" className="ex-wizard-toggle">
              {/* hrl-nativo: Switch no reenvía ref, id, name ni onBlur. */}
              <button type="button" role="switch" ref={field.ref} id={`${switchId}-informedConsent`} name={field.name}
                className="ex-wizard-institutional__switch" onBlur={field.onBlur} aria-checked={watch('informedConsent')}
                aria-labelledby={`${switchId}-informedConsent-label`}
                onClick={() => setValue('informedConsent', !watch('informedConsent'), { shouldValidate: true, shouldDirty: true })}
                aria-describedby={`${switchId}-informedConsent-description`}><span aria-hidden="true" className="ex-wizard-institutional__thumb" /></button>
              <label id={`${switchId}-informedConsent-label`} data-slot="field-label" htmlFor={`${switchId}-informedConsent`} className="ex-form-label">¿Cuenta con consentimiento informado?</label>
            </Stack>
            <p data-slot="field-description" id={`${switchId}-informedConsent-description`} className="ex-wizard-hint">
              Indica si el protocolo cuenta con el consentimiento informado de los participantes.
            </p>
          </Stack>
        )} />

        <Controller name="usesClinicalHistory" control={control} render={({ field }) => (
          <Stack gap={2} data-slot="field" className="ex-form-field">
            <Stack direction="row" align="center" gap={2} data-slot="form-toggle-control" className="ex-wizard-toggle">
              {/* hrl-nativo: Switch no reenvía ref, id, name ni onBlur. */}
              <button type="button" role="switch" ref={field.ref} id={`${switchId}-usesClinicalHistory`} name={field.name}
                className="ex-wizard-institutional__switch" onBlur={field.onBlur} aria-checked={usesClinicalHistory}
                aria-labelledby={`${switchId}-usesClinicalHistory-label`}
                onClick={() => setValue('usesClinicalHistory', !usesClinicalHistory, { shouldValidate: true, shouldDirty: true })}
                aria-describedby={`${switchId}-usesClinicalHistory-description`}><span aria-hidden="true" className="ex-wizard-institutional__thumb" /></button>
              <label id={`${switchId}-usesClinicalHistory-label`} data-slot="field-label" htmlFor={`${switchId}-usesClinicalHistory`} className="ex-form-label">¿Hace uso de historias clínicas?</label>
            </Stack>
            <p data-slot="field-description" id={`${switchId}-usesClinicalHistory-description`} className="ex-wizard-hint">
              Indica si el protocolo de investigación utiliza historias clínicas.
            </p>
          </Stack>
        )} />
      </div>

      {usesClinicalHistory && (
        <Controller name="requiresClinicalHistoryReview" control={control} render={({ field }) => (
          <Stack gap={2} data-slot="field" className="ex-form-field">
            <Stack direction="row" align="center" gap={2} data-slot="form-toggle-control" className="ex-wizard-toggle">
              {/* hrl-nativo: Switch no reenvía ref, id, name ni onBlur. */}
              <button type="button" role="switch" ref={field.ref} id={`${switchId}-requiresClinicalHistoryReview`} name={field.name}
                className="ex-wizard-institutional__switch" onBlur={field.onBlur} aria-checked={requiresClinicalHistoryReview}
                aria-labelledby={`${switchId}-requiresClinicalHistoryReview-label`}
                onClick={() => setValue('requiresClinicalHistoryReview', !requiresClinicalHistoryReview, { shouldValidate: true, shouldDirty: true })}
                aria-describedby={`${switchId}-requiresClinicalHistoryReview-description`}><span aria-hidden="true" className="ex-wizard-institutional__thumb" /></button>
              <label id={`${switchId}-requiresClinicalHistoryReview-label`} data-slot="field-label" htmlFor={`${switchId}-requiresClinicalHistoryReview`} className="ex-form-label">¿Requiere revisión de HC de estadística?</label>
            </Stack>
            <p data-slot="field-description" id={`${switchId}-requiresClinicalHistoryReview-description`} className="ex-wizard-hint">
              Indica si requiere la revisión de historias clínicas por el área de Estadística.
            </p>
          </Stack>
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
        <div data-slot="clinical-history-payment-fields" className="ex-wizard-payment-fields">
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
          <Stack gap={2} data-slot="field" className="ex-form-field">
            <Stack direction="row" align="center" gap={2} data-slot="form-toggle-control" className="ex-wizard-toggle">
              {/* hrl-nativo: Switch no reenvía ref, id, name ni onBlur. */}
              <button type="button" role="switch" ref={field.ref} id={`${switchId}-goodPracticesCertificate`} name={field.name}
                className="ex-wizard-institutional__switch" onBlur={field.onBlur} aria-checked={goodPracticesCertificate}
                aria-labelledby={`${switchId}-goodPracticesCertificate-label`}
                onClick={() => setValue('goodPracticesCertificate', !goodPracticesCertificate, { shouldValidate: true, shouldDirty: true })}
                aria-describedby={`${switchId}-goodPracticesCertificate-description`}><span aria-hidden="true" className="ex-wizard-institutional__thumb" /></button>
              <label id={`${switchId}-goodPracticesCertificate-label`} data-slot="field-label" htmlFor={`${switchId}-goodPracticesCertificate`} className="ex-form-label">Cuenta con certificado de buenas prácticas</label>
            </Stack>
            <p data-slot="field-description" id={`${switchId}-goodPracticesCertificate-description`} className="ex-wizard-hint">
              Se solicita porque el protocolo hace uso de historias clínicas.
            </p>
          </Stack>
        )} />
      )}

    </Stack>
  )
}
