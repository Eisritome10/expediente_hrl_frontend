import { useEffect } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import { useModalitiesList } from '@/hooks/useModalities'
import type { ProtocolFormValues } from '@/schemas/protocol.schema'

/** El wizard lo mantiene activo aunque Pago esté desmontado; edición conserva sus valores históricos. */
export function useProtocolPayment(
  { control, getValues, setValue, formState: { dirtyFields } }: Pick<UseFormReturn<ProtocolFormValues>, 'control' | 'getValues' | 'setValue' | 'formState'>,
  editing = false,
  enabled = true,
) {
  const [isAmendment, isAgreement, modalityId, reviewPayment, receiptType, reviewReceipt] = useWatch({
    control, name: ['isAmendment', 'isAgreement', 'modalityId', 'reviewPayment', 'receiptType', 'reviewReceipt'],
  })
  const { data: modalities } = useModalitiesList({ page: 1, limit: 100 })
  const modalityFee = modalities?.data.find((modality) => modality.id === modalityId)?.fee
  const exonerado = isAmendment || isAgreement
  const invalidExemption = exonerado && (reviewPayment !== 0 || Boolean(receiptType) || Boolean(reviewReceipt))

  useEffect(() => {
    if (!enabled || (editing && !dirtyFields.isAgreement && !dirtyFields.modalityId)) return
    const amount = exonerado ? 0 : modalityFee
    const current = getValues()
    if (!Object.is(current.reviewPayment, amount)) setValue('reviewPayment', amount)
    if (exonerado) {
      if (current.receiptType) setValue('receiptType', '')
      if (current.reviewReceipt) setValue('reviewReceipt', '')
    }
    // Una corrección de tarifa obtenida por ID no debe revertirse con el catálogo aún en caché.
  }, [enabled, editing, dirtyFields.isAgreement, dirtyFields.modalityId, exonerado, invalidExemption, modalityFee, getValues, setValue])

  return modalityFee
}
