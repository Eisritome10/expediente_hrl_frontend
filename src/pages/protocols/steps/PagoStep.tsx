import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Controller, useFormContext } from 'react-hook-form'
import { Combobox, type ComboboxOption } from '@/components/ui/Combobox'
import { FormField, Input, Select } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Switch'
import { useAgreementsList } from '@/hooks/useAgreements'
import { useModalitiesList } from '@/hooks/useModalities'
import { AgreementFormDialog } from '@/pages/agreements/AgreementFormDialog'
import type { ProtocolFormValues } from '@/schemas/protocol.schema'

/** Sección de pago dentro del paso "Institución y pago": el monto lo fija la modalidad elegida arriba. */
export function PagoStep() {
  const [openAgreementDialog, setOpenAgreementDialog] = useState(false)

  const {
    register,
    watch,
    control,
    setValue,
    formState: { errors },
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
    if (exonerado) {
      setValue('reviewPayment', 0)
      setValue('receiptType', '')
      setValue('reviewReceipt', '')
    } else {
      setValue('reviewPayment', modalityFee)
    }
  }, [exonerado, modalityFee, setValue])

  const { data: agreementsData, isPending: loadingAgreements } = useAgreementsList({ limit: 100 })
  const agreementOptions: ComboboxOption[] = useMemo(
    () => (agreementsData?.data ?? []).map((a) => ({ id: a.id, label: a.name })),
    [agreementsData],
  )

  const handleConvenioChange = (checked: boolean) => {
    setValue('isAgreement', checked, { shouldValidate: true })
    // Sin convenio no se arrastra un convenio elegido antes.
    if (!checked) setValue('agreementId', '', { shouldValidate: true })
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-text-muted">
        Indica si el protocolo es de convenio. Si lo es, eliges el convenio; si no, registras el comprobante del pago de
        revisión, cuyo monto establece la modalidad.
      </p>

      <Switch
        checked={isAgreement}
        onChange={handleConvenioChange}
        label="Es convenio"
        description="Los protocolos de convenio no pagan revisión."
      />

      {isAgreement && (
        <Controller
          name="agreementId"
          control={control}
          render={({ field }) => (
            <FormField label="Convenio" htmlFor="agreementId" error={errors.agreementId?.message} required>
              <Combobox
                options={agreementOptions}
                value={field.value}
                onChange={field.onChange}
                placeholder="Selecciona el convenio"
                loading={loadingAgreements}
                error={errors.agreementId?.message}
                label="convenio"
                onCreateNew={() => setOpenAgreementDialog(true)}
              />
            </FormField>
          )}
        />
      )}

      {exonerado ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 text-sm text-emerald-800">
          Exonerado del pago de revisión (S/ 0.00)
          {isAmendment ? ': las enmiendas no pagan revisión.' : ': los protocolos de convenio no pagan revisión.'}
        </div>
      ) : (
        <div className="grid gap-5 rounded-lg border border-border bg-surface-muted/60 p-4 sm:grid-cols-3">
          <FormField
            label="Pago de revisión (S/)"
            htmlFor="reviewPayment"
            hint={modalityFee === undefined ? 'Selecciona la modalidad para establecer el monto.' : 'Lo establece la modalidad; no se edita.'}
            error={errors.reviewPayment?.message}
          >
            <Input
              id="reviewPayment"
              type="number"
              readOnly
              tabIndex={-1}
              placeholder="Según la modalidad"
              error={errors.reviewPayment?.message}
              {...register('reviewPayment', { valueAsNumber: true })}
            />
          </FormField>

          <FormField label="Tipo de comprobante" htmlFor="receiptType" error={errors.receiptType?.message} required>
            <Controller
              control={control}
              name="receiptType"
              render={({ field }) => (
                <Select id="receiptType" error={errors.receiptType?.message} {...field}>
                  <option value="">Selecciona...</option>
                  <option value="BOLETA">Boleta</option>
                  <option value="FACTURA">Factura</option>
                  <option value="TRANSFERENCIA">Transferencia</option>
                </Select>
              )}
            />
          </FormField>

          <FormField
            label={isTransfer ? 'N° de transferencia' : 'N° de comprobante'}
            htmlFor="reviewReceipt"
            hint={isTransfer ? 'Número de operación de la transferencia.' : 'Serie y correlativo, p. ej. B001-00001234 o F001-00001234.'}
            error={errors.reviewReceipt?.message}
            required
          >
            <Input
              id="reviewReceipt"
              placeholder={isTransfer ? 'Número de operación' : 'B001-00001234'}
              className="uppercase"
              error={errors.reviewReceipt?.message}
              {...register('reviewReceipt')}
            />
          </FormField>
        </div>
      )}

      {createPortal(
        <AgreementFormDialog open={openAgreementDialog} onClose={() => setOpenAgreementDialog(false)} agreement={null} />,
        document.body,
      )}
    </div>
  )
}
