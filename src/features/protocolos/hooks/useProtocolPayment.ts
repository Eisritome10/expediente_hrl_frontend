import { useEffect } from 'react'
import { useWatch, type UseFormReturn } from 'react-hook-form'
import { useModalitiesList } from '@/hooks/useModalities'
import { HC_REVIEW_FEE, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'

/** El wizard lo mantiene activo aunque Pago esté desmontado; edición conserva sus valores históricos. */
export function useProtocolPayment(
  { control, getValues, setValue, formState: { dirtyFields } }: Pick<UseFormReturn<ProtocolFormValues>, 'control' | 'getValues' | 'setValue' | 'formState'>,
  editing = false,
  enabled = true,
) {
  const [isAmendment, isAgreement, modalityId, reviewPayment, receiptType, reviewReceipt, isInstitutional] = useWatch({
    control, name: ['isAmendment', 'isAgreement', 'modalityId', 'reviewPayment', 'receiptType', 'reviewReceipt', 'isInstitutional'],
  })
  const [usesClinicalHistory, requiresClinicalHistoryReview, clinicalHistoryReviewAmount, clinicalHistoryReceiptType, clinicalHistoryReceiptNumber] = useWatch({
    control, name: ['usesClinicalHistory', 'requiresClinicalHistoryReview', 'clinicalHistoryReviewAmount', 'clinicalHistoryReceiptType', 'clinicalHistoryReceiptNumber'],
  })
  const { data: modalities } = useModalitiesList({ page: 1, limit: 100 })
  const selectedModality = modalities?.data.find((modality) => modality.id === modalityId)
  const invalidModality = isInstitutional && selectedModality?.name.toLowerCase().replace(/[^a-z]/g, '').includes('extrainstitucional')
  const preserveModality = editing && !dirtyFields.isInstitutional && !dirtyFields.modalityId
  const modalityFee = invalidModality && !preserveModality ? undefined : selectedModality?.fee
  const exonerado = isAmendment || isAgreement
  const invalidExemption = exonerado && (reviewPayment !== 0 || Boolean(receiptType) || Boolean(reviewReceipt))

  useEffect(() => {
    if (!enabled || preserveModality || !invalidModality) return
    setValue('modalityId', '', { shouldValidate: true })
    setValue('reviewPayment', exonerado ? 0 : undefined)
  }, [enabled, preserveModality, invalidModality, exonerado, setValue])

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

  // También se sincroniza fuera del paso de HC; no normalizar cobros históricos sin cambios.
  useEffect(() => {
    if (!enabled || editing) return
    if (!usesClinicalHistory || !requiresClinicalHistoryReview) return
    const amount = exonerado ? 0 : HC_REVIEW_FEE
    if (!Object.is(clinicalHistoryReviewAmount, amount)) setValue('clinicalHistoryReviewAmount', amount)
    if (exonerado) {
      if (clinicalHistoryReceiptType) setValue('clinicalHistoryReceiptType', '')
      if (clinicalHistoryReceiptNumber) setValue('clinicalHistoryReceiptNumber', '')
    }
  }, [enabled, editing, usesClinicalHistory, requiresClinicalHistoryReview,
    exonerado, clinicalHistoryReviewAmount, clinicalHistoryReceiptType, clinicalHistoryReceiptNumber, setValue])

  return modalityFee
}
