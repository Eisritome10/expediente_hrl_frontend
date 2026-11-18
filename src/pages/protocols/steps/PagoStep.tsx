import { useAuth } from '@/hooks/useAuth'
import { useContext } from 'react'
import { ProtocolEditingContext } from '@/pages/protocols/steps/editing-context'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Controller, useFormContext } from 'react-hook-form'
import { Alert, Grid, Stack, Switch } from '@hrl/core-ui'
import type { ComboboxOption } from '@/components/shared/Combobox'
import { FormCombobox, FormInput, FormSelect } from '@/components/shared/form'
import { FormKitControl } from '@/components/shared/form/FormInput'
import { useAgreementsList } from '@/hooks/useAgreements'
import { useModalitiesList } from '@/hooks/useModalities'
import { AgreementFormDialog } from '@/pages/agreements/AgreementFormDialog'
import type { ProtocolFormValues } from '@/schemas/protocol.schema'

/** Sección de pago dentro del paso "Institución y pago": el monto lo fija la modalidad elegida arriba. */
export function PagoStep() {
  const editing = useContext(ProtocolEditingContext)
  const { user } = useAuth()
  const canCreateCatalog = (user?.roles ?? (user?.role ? [user.role] : [])).includes('SUPERADMIN')
  const [openAgreementDialog, setOpenAgreementDialog] = useState(false)

  const {
    watch,
    control,
    setValue,
    formState: { dirtyFields },
  } = useFormContext<ProtocolFormValues>()

  const isAmendment = watch('isAmendment')
  const isAgreement = watch('isAgreement')
  const modalityId = watch('modalityId')
  const receiptType = watch('receiptType')
  const isTransfer = receiptType === 'TRANSFERENCIA'
  const exonerado = isAmendment || isAgreement

  const { data: modalitiesData } = useModalitiesList({ page: 1, limit: 100 })
  const modalityFee = modalitiesData?.data.find((modality) => modality.id === modalityId)?.fee

  // El monto no se edita: es la tarifa de la modalidad. Enmienda y convenio no pagan revisión (0, sin comprobante).
  useEffect(() => {
    if (editing && !dirtyFields.isAgreement && !dirtyFields.modalityId) return
    if (exonerado) {
      setValue('reviewPayment', 0)
      setValue('receiptType', '')
      setValue('reviewReceipt', '')
    } else {
      setValue('reviewPayment', modalityFee)
    }
  }, [exonerado, modalityFee, setValue, editing, dirtyFields.isAgreement, dirtyFields.modalityId])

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
    <Stack gap={5}>
      {/* hrl-nativo: texto introductorio sin primitivo tipográfico en el kit. */}
      <p className="ex-protocol-step-description">
        Indica si el protocolo es de convenio. Si lo es, eliges el convenio; si no, registras el comprobante del pago de
        revisión, cuyo monto establece la modalidad.
      </p>

      <Controller name="isAgreement" control={control} render={({ field }) => (
        <FormKitControl controlRef={field.ref} onBlur={field.onBlur}>
          <Switch checked={isAgreement} onChange={handleConvenioChange} label="Es convenio"
            description="Los protocolos de convenio no pagan revisión." />
        </FormKitControl>
      )} />

      {isAgreement && (
        <FormCombobox name="agreementId" control={control} label="Convenio" id="agreementId" required
          options={agreementOptions} placeholder="Selecciona el convenio" loading={loadingAgreements}
          onCreateNew={canCreateCatalog ? () => setOpenAgreementDialog(true) : undefined} />
      )}

      {exonerado ? (
        <Alert tone="success">
          Exonerado del pago de revisión (S/ 0.00)
          {isAmendment ? ': las enmiendas no pagan revisión.' : ': los protocolos de convenio no pagan revisión.'}
        </Alert>
      ) : (
        <Stack className="ex-protocol-payment-fields">
          <Grid gap={5}>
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

            <Stack className="ex-protocol-receipt">
              <FormInput name="reviewReceipt" control={control} id="reviewReceipt" required
                label={isTransfer ? 'N° de transferencia' : 'N° de comprobante'}
                placeholder={isTransfer ? 'Número de operación' : 'B001-00001234'}
                hint={isTransfer ? 'Número de operación de la transferencia.' : 'Serie y correlativo, p. ej. B001-00001234 o F001-00001234.'} />
            </Stack>
          </Grid>
        </Stack>
      )}

      {openAgreementDialog && createPortal(
        <AgreementFormDialog open={openAgreementDialog} onClose={() => setOpenAgreementDialog(false)} agreement={null} />,
        document.body,
      )}
    </Stack>
  )
}
