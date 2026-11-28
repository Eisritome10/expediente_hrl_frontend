import { useAuth } from '@/hooks/useAuth'
import { useContext } from 'react'
import { ProtocolEditingContext } from '@/pages/protocols/steps/editing-context'
import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Controller, useFormContext } from 'react-hook-form'
import { Alert, Grid, Stack, Switch } from '@hrl/core-ui'
import type { ComboboxOption } from '@/components/shared/Combobox'
import { FormCombobox, FormInput, FormSelect } from '@/components/shared/form'
import { FormKitControl } from '@/components/shared/form/FormInput'
import { useAgreementsList } from '@/hooks/useAgreements'
import { useProtocolPayment } from '@/hooks/useProtocolPayment'
import { AgreementFormDialog } from '@/pages/agreements/AgreementFormDialog'
import type { ProtocolFormValues } from '@/schemas/protocol.schema'

/** El monto de revisión lo fija la modalidad. */
export function PagoStep({ synchronizePayment = true }: { synchronizePayment?: boolean }) {
  const editing = useContext(ProtocolEditingContext)
  const { user } = useAuth()
  const canCreateCatalog = (user?.roles ?? (user?.role ? [user.role] : [])).includes('SUPERADMIN')
  const [openAgreementDialog, setOpenAgreementDialog] = useState(false)

  const methods = useFormContext<ProtocolFormValues>()
  const {
    watch,
    control,
    setValue,
  } = methods
  const modalityFee = useProtocolPayment(methods, editing, synchronizePayment)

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
    <Stack gap={4} className="ex-protocol-step">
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
          <Grid gap={4} className="ex-protocol-fields ex-protocol-fields-payment"
            style={{ gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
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
