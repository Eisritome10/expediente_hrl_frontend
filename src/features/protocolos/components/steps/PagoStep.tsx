import { Alert, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import { useContext, useId, useMemo, useState } from 'react'
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field'
import { Switch } from '@/components/ui/switch'
import { useAuth } from '@/hooks/useAuth'
import { ProtocolEditingContext } from '@/features/protocolos/components/steps/editing-context'
import { createPortal } from 'react-dom'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import type { ComboboxOption } from '@/components/shared/Combobox'
import { FormCombobox, FormInput, FormSelect } from '@/components/shared/form'
import { useAgreementsList } from '@/hooks/useAgreements'
import { useModalitiesList } from '@/hooks/useModalities'
import { ModalityFormDialog } from '@/pages/modalities/ModalityFormDialog'
import { useProtocolPayment } from '@/features/protocolos/hooks/useProtocolPayment'
import { AgreementFormDialog } from '@/pages/agreements/AgreementFormDialog'
import { PROPOSITO_REVISION_OPTIONS, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'

/** El monto de revisión lo fija la modalidad. */
export function PagoStep({ synchronizePayment = true }: { synchronizePayment?: boolean }) {
  const switchId = useId()
  const editing = useContext(ProtocolEditingContext)
  const { user } = useAuth()
  const canCreateCatalog = (user?.roles ?? (user?.role ? [user.role] : [])).includes('SUPERADMIN')
  const [openModalityDialog, setOpenModalityDialog] = useState(false)
  const [openAgreementDialog, setOpenAgreementDialog] = useState(false)

  const methods = useFormContext<ProtocolFormValues>()
  const {
    watch,
    control,
    setValue,
  } = methods
  const modalityFee = useProtocolPayment(methods, editing, synchronizePayment)

  const isInstitutional = useWatch({ control, name: 'isInstitutional' })
  const modalities = useModalitiesList({ page: 1, limit: 100 })
  // Un trabajo institucional no puede ser extrainstitucional: solo quedan las demás modalidades (pregrado, posgrado).
  const isExtrainstitucional = (name: string) => name.toLowerCase().replace(/[^a-z]/g, '').includes('extrainstitucional')
  const availableModalities = (modalities.data?.data ?? []).filter(
    (modality) => !isInstitutional || !isExtrainstitucional(modality.name),
  )
  const modalityOptions: ComboboxOption[] = availableModalities.map((modality) => ({
    id: modality.id,
    label: `${modality.name} · S/ ${modality.fee.toFixed(2)}`,
  }))

  const isAmendment = watch('isAmendment')
  const isAgreement = watch('isAgreement')
  const receiptType = watch('receiptType')
  const isTransfer = receiptType === 'TRANSFERENCIA'
  const exonerado = isAmendment || isAgreement

  const { data: agreementsData, isPending: loadingAgreements } = useAgreementsList({ limit: 100 })
  const agreementOptions: ComboboxOption[] = useMemo(
    () => (agreementsData?.data ?? []).map((a) => ({ id: a.id, label: a.name })),
    [agreementsData],
  )

  const handleConvenioChange = (checked: boolean) => {
    setValue('isAgreement', checked, { shouldValidate: true, shouldDirty: true })
    // Sin convenio no se arrastra un convenio elegido antes.
    if (!checked) setValue('agreementId', '', { shouldValidate: true, shouldDirty: true })
  }

  return (
    <div data-slot="payment-step" className="@container min-w-0 space-y-4">
      <div data-slot="payment-fields" className="grid gap-4 @xl:grid-cols-12 [&>*]:min-w-0 @xl:[&>*]:col-span-6 @xl:[&>*:only-child]:col-span-12">
        <Controller name="reviewPurpose" control={control} render={({ field, fieldState }) => (
          <Field className="gap-1.5" data-invalid={Boolean(fieldState.error)}>
            <FieldLabel htmlFor="reviewPurpose" className="text-xs font-medium">
              Propósito de revisión<span data-slot="form-required" aria-hidden="true" className="text-destructive"> *</span>
            </FieldLabel>
            <Input {...field} id="reviewPurpose" list="proposito-revision-options" required aria-required="true"
              placeholder="Ej. TITULO PROFESIONAL DE MEDICO CIRUJANO"
              aria-invalid={fieldState.error ? true : undefined}
              aria-describedby={fieldState.error ? 'reviewPurpose-error' : undefined}
              value={field.value ?? ''} className="h-8" />
            {fieldState.error && <FieldError id="reviewPurpose-error" className="text-xs">{fieldState.error.message}</FieldError>}
          </Field>
        )} />

        <FormCombobox name="modalityId" control={control} label="Modalidad" id="modalityId" required
          options={modalityOptions} loading={modalities.isPending} placeholder="Selecciona la modalidad"
          onCreateNew={canCreateCatalog ? () => setOpenModalityDialog(true) : undefined} />
      </div>
      <datalist id="proposito-revision-options">
        {PROPOSITO_REVISION_OPTIONS.map((opt) => (
          <option key={opt} value={opt} />
        ))}
      </datalist>

      <Controller name="isAgreement" control={control} render={({ field }) => (
        <Field className="gap-1.5">
          <div data-slot="form-toggle-control" className="flex min-h-8 items-center gap-2">
            <Switch ref={field.ref} id={`${switchId}-isAgreement`} name={field.name}
              onBlur={field.onBlur} checked={isAgreement} onCheckedChange={handleConvenioChange}
              aria-describedby={`${switchId}-isAgreement-description`} />
            <FieldLabel htmlFor={`${switchId}-isAgreement`} className="text-xs font-medium">Es convenio</FieldLabel>
          </div>
          <FieldDescription id={`${switchId}-isAgreement-description`} className="text-xs text-muted-foreground">
            Los protocolos de convenio no pagan revisión.
          </FieldDescription>
        </Field>
      )} />

      {isAgreement && (
        <FormCombobox name="agreementId" control={control} label="Convenio" id="agreementId" required
          options={agreementOptions} placeholder="Selecciona el convenio" loading={loadingAgreements}
          onCreateNew={canCreateCatalog ? () => setOpenAgreementDialog(true) : undefined} />
      )}

      {exonerado ? (
        <Alert role="status" className="bg-success-soft text-success-foreground">
          <AlertDescription className="block text-success-foreground">
            Exonerado del pago de revisión (S/ 0.00)
            {isAmendment ? ': las enmiendas no pagan revisión.' : ': los protocolos de convenio no pagan revisión.'}
          </AlertDescription>
        </Alert>
      ) : (
        <div data-slot="review-payment-fields" className="grid gap-4 @xl:grid-cols-12 [&>*]:min-w-0 @xl:[&>*:nth-child(1)]:col-span-3 @xl:[&>*:nth-child(2)]:col-span-4 @xl:[&>*:nth-child(3)]:col-span-5 [&_input]:font-mono [&_input]:tabular-nums">
          <FormInput name="reviewPayment" control={control} label="Pago de revisión (S/)" id="reviewPayment"
            type="number" readOnly tabIndex={-1} placeholder="Según la modalidad"
            hint={modalityFee === undefined ? 'Selecciona la modalidad para establecer el monto.' : 'Lo establece la modalidad; no se edita.'} />

          <FormSelect name="receiptType" control={control} label="Tipo de comprobante" id="receiptType" required
            options={[
              { value: '', label: 'Selecciona...' },
              { value: 'BOLETA', label: 'Boleta' },
              { value: 'FACTURA', label: 'Factura' },
              { value: 'TRANSFERENCIA', label: 'Transferencia' },
            ]} />

          <div data-slot="payment-receipt" className="min-w-0 [&_input]:font-mono [&_input]:tabular-nums [&_input]:uppercase">
            <FormInput name="reviewReceipt" control={control} id="reviewReceipt" required
              label={isTransfer ? 'N° de transferencia' : 'N° de comprobante'}
              placeholder={isTransfer ? 'Número de operación' : 'B001-00001234'}
              hint={isTransfer ? 'Número de operación de la transferencia.' : 'Serie y correlativo, p. ej. B001-00001234 o F001-00001234.'} />
          </div>
        </div>
      )}

      {openModalityDialog && createPortal(
        <ModalityFormDialog open={openModalityDialog} onClose={() => setOpenModalityDialog(false)} modality={null} />,
        document.body,
      )}
      {openAgreementDialog && createPortal(
        <AgreementFormDialog open={openAgreementDialog} onClose={() => setOpenAgreementDialog(false)} agreement={null} />,
        document.body,
      )}
    </div>
  )
}
