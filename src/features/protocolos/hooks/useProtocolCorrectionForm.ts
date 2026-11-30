import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form'
import { useModalitiesList } from '@/hooks/useModalities'
import {
  createProtocolCorrectionSchema,
  clinicalHistoryChanged,
  isExonerated,
  protocolToCorrectionFormValues,
  type ProtocolCorrectionFormValues,
} from '@/features/protocolos/schemas/protocol-correction.schema'
import { HC_REVIEW_FEE } from '@/features/protocolos/schemas/protocol.schema'
import type { Protocol } from '@/types/entities'

export interface UseProtocolCorrectionFormResult {
  methods: UseFormReturn<ProtocolCorrectionFormValues>
  schema: ReturnType<typeof createProtocolCorrectionSchema>
  initial: ProtocolCorrectionFormValues
  initialModalityFee: number
  modalityFeeOf: (modalityId: string) => number | undefined
}

export function useProtocolCorrectionForm(
  protocol: Protocol,
  draftValues?: ProtocolCorrectionFormValues,
): UseProtocolCorrectionFormResult {
  const [initial] = useState(() => protocolToCorrectionFormValues(protocol))
  const [initialModalityFee] = useState(() => protocol.modality.fee)
  const { data: modalitiesData } = useModalitiesList({ page: 1, limit: 100 })
  const modalityFeeOf = useCallback(
    (modalityId: string) => modalitiesData?.data.find((modality) => modality.id === modalityId)?.fee,
    [modalitiesData],
  )
  const schema = useMemo(
    () => createProtocolCorrectionSchema({ initial, initialModalityFee, getModalityFee: modalityFeeOf }),
    [initial, initialModalityFee, modalityFeeOf],
  )
  const methods = useForm<ProtocolCorrectionFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(schema),
    // Los borradores antiguos conservan los documentos iniciales si no incluyen el campo.
    defaultValues: draftValues
      ? { ...draftValues, attachedDocuments: draftValues.attachedDocuments ?? initial.attachedDocuments }
      : initial,
  })

  const values = useWatch({ control: methods.control })
  const { getValues, setValue } = methods
  useEffect(() => {
    // Comparar con el protocolo también cubre los borradores restaurados (sin dirtyFields).
    const current = getValues()
    if (!clinicalHistoryChanged(current, initial) ||
      !current.usesClinicalHistory || !current.requiresClinicalHistoryReview) return
    const exempt = isExonerated(current)
    const amount = exempt ? 0 : HC_REVIEW_FEE
    if (!Object.is(current.clinicalHistoryReviewAmount, amount)) setValue('clinicalHistoryReviewAmount', amount)
    if (exempt) {
      if (current.clinicalHistoryReceiptType) setValue('clinicalHistoryReceiptType', '')
      if (current.clinicalHistoryReceiptNumber) setValue('clinicalHistoryReceiptNumber', '')
    }
  }, [values, initial, getValues, setValue])

  return { methods, schema, initial, initialModalityFee, modalityFeeOf }
}
