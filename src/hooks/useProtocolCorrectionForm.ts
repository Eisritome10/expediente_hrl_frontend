import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useMemo, useState } from 'react'
import { useForm, type UseFormReturn } from 'react-hook-form'
import { useModalitiesList } from '@/hooks/useModalities'
import {
  createProtocolCorrectionSchema,
  protocolToCorrectionFormValues,
  type ProtocolCorrectionFormValues,
} from '@/schemas/protocol-correction.schema'
import type { Protocol } from '@/types/entities'

export interface UseProtocolCorrectionFormResult {
  methods: UseFormReturn<ProtocolCorrectionFormValues>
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
  const methods = useForm<ProtocolCorrectionFormValues>({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    // Los borradores antiguos conservan los documentos iniciales si no incluyen el campo.
    defaultValues: draftValues
      ? { ...draftValues, attachedDocuments: draftValues.attachedDocuments ?? initial.attachedDocuments }
      : initial,
  })

  return { methods, initial, initialModalityFee, modalityFeeOf }
}
