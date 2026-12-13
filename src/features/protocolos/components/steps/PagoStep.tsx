import { Alert, Stack } from '@hrl/core-ui'
import { useContext, useId, useMemo, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { ProtocolEditingContext } from '@/features/protocolos/components/steps/editing-context'
import { Controller, useFormContext, useWatch } from 'react-hook-form'
import type { ComboboxOption } from '@/components/shared/Combobox'
import { FormCombobox, FormInput, FormSelect } from '@/components/shared/form'
import { useAgreementsList } from '@/hooks/useAgreements'
import { useModalitiesList } from '@/hooks/useModalities'
import { ModalityFormDialog } from '@/pages/modalities/ModalityFormDialog'
import { useProtocolPayment } from '@/features/protocolos/hooks/useProtocolPayment'
import { AgreementFormDialog } from '@/pages/agreements/AgreementFormDialog'
import { PROPOSITO_REVISION_OPTIONS, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'
import { mergeCreatedOptions } from '@/features/protocolos/components/wizard-quick-create'
import type { Modality } from '@/types/entities'

/** El monto de revisión lo fija la modalidad. */
export function PagoStep({ synchronizePayment = true }: { synchronizePayment?: boolean }) {
  const switchId = useId()
  const editing = useContext(ProtocolEditingContext)
  const { user } = useAuth()
  const canCreateCatalog = (user?.roles ?? (user?.role ? [user.role] : [])).includes('SUPERADMIN')
  const [openModalityDialog, setOpenModalityDialog] = useState(false)
  const [openAgreementDialog, setOpenAgreementDialog] = useState(false)
  const [createdModalities, setCreatedModalities] = useState<Modality[]>([])
  const [createdAgreements, setCreatedAgreements] = useState<ComboboxOption[]>([])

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
  const availableModalities = mergeCreatedOptions(modalities.data?.data ?? [], createdModalities).filter(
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
    () => mergeCreatedOptions((agreementsData?.data ?? []).map((a) => ({ id: a.id, label: a.name })), createdAgreements),
    [agreementsData, createdAgreements],
  )

  const handleConvenioChange = (checked: boolean) => {
    setValue('isAgreement', checked, { shouldValidate: true, shouldDirty: true })
    // Sin convenio no se arrastra un convenio elegido antes.
    if (!checked) setValue('agreementId', '', { shouldValidate: true, shouldDirty: true })
  }

  return (
    <Stack gap={4} data-slot="payment-step" className="ex-wizard-catalog">
      <div data-slot="payment-fields" className="ex-wizard-common-fields">
        <Controller name="reviewPurpose" control={control} render={({ field, fieldState }) => (
          <Stack gap={2} data-slot="field" className="ex-form-field" data-invalid={Boolean(fieldState.error)}>
            <label data-slot="field-label" htmlFor="reviewPurpose" className="ex-form-label">
              Propósito de revisión<span data-slot="form-required" aria-hidden="true" className="ex-wizard-required"> *</span>
            </label>
            {/* hrl-nativo: Input no reenvía ref, id, onBlur ni maxLength. */}
            <input {...field} id="reviewPurpose" list="proposito-revision-options" required aria-required="true"
              placeholder="Ej. TITULO PROFESIONAL DE MEDICO CIRUJANO"
              aria-invalid={fieldState.error ? true : undefined}
              aria-describedby={fieldState.error ? 'reviewPurpose-error' : undefined}
              value={field.value ?? ''} className="ex-wizard-input" />
            {fieldState.error && <p role="alert" data-slot="field-error" id="reviewPurpose-error" className="ex-wizard-error">{fieldState.error.message}</p>}
          </Stack>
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
        <Stack gap={2} data-slot="field" className="ex-form-field">
          <Stack direction="row" align="center" gap={2} data-slot="form-toggle-control" className="ex-wizard-toggle">
            {/* hrl-nativo: Switch no reenvía ref, id, name ni onBlur. */}
            <button type="button" role="switch" ref={field.ref} id={`${switchId}-isAgreement`} name={field.name}
              className="ex-wizard-institutional__switch" onBlur={field.onBlur} aria-checked={isAgreement}
              aria-labelledby={`${switchId}-isAgreement-label`}
              onClick={() => handleConvenioChange(!isAgreement)}
              aria-describedby={`${switchId}-isAgreement-description`}><span aria-hidden="true" className="ex-wizard-institutional__thumb" /></button>
            <label id={`${switchId}-isAgreement-label`} data-slot="field-label" htmlFor={`${switchId}-isAgreement`} className="ex-form-label">Es convenio</label>
          </Stack>
          <p data-slot="field-description" id={`${switchId}-isAgreement-description`} className="ex-wizard-hint">
            Los protocolos de convenio no pagan revisión.
          </p>
        </Stack>
      )} />

      {isAgreement && (
        <FormCombobox name="agreementId" control={control} label="Convenio" id="agreementId" required
          options={agreementOptions} placeholder="Selecciona el convenio" loading={loadingAgreements}
          onCreateNew={canCreateCatalog ? () => setOpenAgreementDialog(true) : undefined} />
      )}

      {exonerado && (
        <Alert tone="success">
          Exonerado del pago de revisión (S/ 0.00)
          {isAmendment ? ': las enmiendas no pagan revisión.' : ': los protocolos de convenio no pagan revisión.'}
        </Alert>
      )}
      <div data-slot="review-payment-collapse" className="ex-wizard-payment-collapse"
        data-open={exonerado ? 'false' : 'true'} inert={exonerado}>
        <div className="ex-wizard-payment-collapse__inner">
          <div data-slot="review-payment-fields" className="ex-wizard-payment-fields">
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

            <div data-slot="payment-receipt" className="ex-wizard-receipt">
              <FormInput name="reviewReceipt" control={control} id="reviewReceipt" required
                label={isTransfer ? 'N° de transferencia' : 'N° de comprobante'}
                placeholder={isTransfer ? 'Número de operación' : 'B001-00001234'}
                hint={isTransfer ? 'Número de operación de la transferencia.' : 'Serie y correlativo, p. ej. B001-00001234 o F001-00001234.'} />
            </div>
          </div>
        </div>
      </div>

      {openModalityDialog && (
        <ModalityFormDialog
          open={openModalityDialog}
          variant="dialog"
          onClose={() => setOpenModalityDialog(false)}
          modality={null}
          onCreated={(created) => {
            setCreatedModalities((prev) => mergeCreatedOptions(prev, [created]))
            if (!isInstitutional || !isExtrainstitucional(created.name)) {
              setValue('modalityId', created.id, { shouldValidate: true, shouldDirty: true })
              setValue('reviewPayment', exonerado ? 0 : created.fee, { shouldValidate: true, shouldDirty: true })
            }
          }}
        />
      )}
      {openAgreementDialog && (
        <AgreementFormDialog
          open={openAgreementDialog}
          variant="dialog"
          onClose={() => setOpenAgreementDialog(false)}
          agreement={null}
          onCreated={(created) => {
            setCreatedAgreements((prev) => mergeCreatedOptions(prev, [{ id: created.id, label: created.name }]))
            setValue('agreementId', created.id, { shouldValidate: true, shouldDirty: true })
          }}
        />
      )}
    </Stack>
  )
}
