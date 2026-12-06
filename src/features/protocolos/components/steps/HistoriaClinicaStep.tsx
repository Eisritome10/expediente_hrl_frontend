import { useContext, useEffect, useId } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Field, FieldLabel, FieldDescription } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'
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
    <div data-slot="clinical-history-step" className="@container min-w-0 space-y-4">
      <div data-slot="clinical-history-fields" className="grid gap-4 @xl:grid-cols-12 [&>*]:min-w-0 @xl:[&>*]:col-span-6 @xl:[&>*:only-child]:col-span-12">
        <Controller name="informedConsent" control={control} render={({ field }) => (
          <Field className="gap-1.5">
            <div data-slot="form-toggle-control" className="flex min-h-8 items-center gap-2">
              <Switch ref={field.ref} id={`${switchId}-informedConsent`} name={field.name}
                onBlur={field.onBlur} checked={watch('informedConsent')} onCheckedChange={(checked) => setValue('informedConsent', checked, { shouldValidate: true, shouldDirty: true })}
                aria-describedby={`${switchId}-informedConsent-description`} />
              <FieldLabel htmlFor={`${switchId}-informedConsent`} className="text-xs font-medium">¿Cuenta con consentimiento informado?</FieldLabel>
            </div>
            <FieldDescription id={`${switchId}-informedConsent-description`} className="text-xs text-muted-foreground">
              Indica si el protocolo cuenta con el consentimiento informado de los participantes.
            </FieldDescription>
          </Field>
        )} />

        <Controller name="usesClinicalHistory" control={control} render={({ field }) => (
          <Field className="gap-1.5">
            <div data-slot="form-toggle-control" className="flex min-h-8 items-center gap-2">
              <Switch ref={field.ref} id={`${switchId}-usesClinicalHistory`} name={field.name}
                onBlur={field.onBlur} checked={usesClinicalHistory} onCheckedChange={(checked) => setValue('usesClinicalHistory', checked, { shouldValidate: true, shouldDirty: true })}
                aria-describedby={`${switchId}-usesClinicalHistory-description`} />
              <FieldLabel htmlFor={`${switchId}-usesClinicalHistory`} className="text-xs font-medium">¿Hace uso de historias clínicas?</FieldLabel>
            </div>
            <FieldDescription id={`${switchId}-usesClinicalHistory-description`} className="text-xs text-muted-foreground">
              Indica si el protocolo de investigación utiliza historias clínicas.
            </FieldDescription>
          </Field>
        )} />
      </div>

      {usesClinicalHistory && (
        <Controller name="requiresClinicalHistoryReview" control={control} render={({ field }) => (
          <Field className="gap-1.5">
            <div data-slot="form-toggle-control" className="flex min-h-8 items-center gap-2">
              <Switch ref={field.ref} id={`${switchId}-requiresClinicalHistoryReview`} name={field.name}
                onBlur={field.onBlur} checked={requiresClinicalHistoryReview} onCheckedChange={(checked) => setValue('requiresClinicalHistoryReview', checked, { shouldValidate: true, shouldDirty: true })}
                aria-describedby={`${switchId}-requiresClinicalHistoryReview-description`} />
              <FieldLabel htmlFor={`${switchId}-requiresClinicalHistoryReview`} className="text-xs font-medium">¿Requiere revisión de HC de estadística?</FieldLabel>
            </div>
            <FieldDescription id={`${switchId}-requiresClinicalHistoryReview-description`} className="text-xs text-muted-foreground">
              Indica si requiere la revisión de historias clínicas por el área de Estadística.
            </FieldDescription>
          </Field>
        )} />
      )}

      {usesClinicalHistory && requiresClinicalHistoryReview && exonerado && (
        <Alert role="status" data-slot="clinical-history-exemption" className="bg-success-soft text-success-foreground">
          <AlertDescription className="block text-success-foreground">
            Exonerado de la revisión de HC (S/ 0.00)
            {isAmendment ? ': las enmiendas no pagan revisión.' : ': los protocolos de convenio no pagan revisión.'}
          </AlertDescription>
        </Alert>
      )}

      {usesClinicalHistory && requiresClinicalHistoryReview && !exonerado && (
        <div data-slot="clinical-history-payment-fields" className="grid gap-4 @xl:grid-cols-12 [&>*]:min-w-0 @xl:[&>*:nth-child(1)]:col-span-3 @xl:[&>*:nth-child(2)]:col-span-4 @xl:[&>*:nth-child(3)]:col-span-5 [&_input]:font-mono [&_input]:tabular-nums">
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

          <div data-slot="payment-receipt" className="min-w-0 [&_input]:font-mono [&_input]:tabular-nums [&_input]:uppercase">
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
          <Field className="gap-1.5">
            <div data-slot="form-toggle-control" className="flex min-h-8 items-center gap-2">
              <Switch ref={field.ref} id={`${switchId}-goodPracticesCertificate`} name={field.name}
                onBlur={field.onBlur} checked={goodPracticesCertificate} onCheckedChange={(checked) => setValue('goodPracticesCertificate', checked, { shouldValidate: true, shouldDirty: true })}
                aria-describedby={`${switchId}-goodPracticesCertificate-description`} />
              <FieldLabel htmlFor={`${switchId}-goodPracticesCertificate`} className="text-xs font-medium">Cuenta con certificado de buenas prácticas</FieldLabel>
            </div>
            <FieldDescription id={`${switchId}-goodPracticesCertificate-description`} className="text-xs text-muted-foreground">
              Se solicita porque el protocolo hace uso de historias clínicas.
            </FieldDescription>
          </Field>
        )} />
      )}

    </div>
  )
}
