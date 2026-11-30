import { protocolFormSchema, protocolStepFields, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'

/** Comprueba también las reglas cruzadas, sin tocar los errores visibles del formulario. */
export function protocolStepValidity(values: ProtocolFormValues): Record<string, boolean> {
  const result = protocolFormSchema.safeParse(values)
  const issues = result.success ? [] : [...result.error.issues]
  // Un NaN de un input numérico detiene superRefine en Zod. Comprobar las reglas
  // cruzadas sin él y conservar, además, el error de tipo original.
  if (Number.isNaN(values.reviewPayment) || Number.isNaN(values.clinicalHistoryReviewAmount)) {
    const refined = protocolFormSchema.safeParse({
      ...values,
      reviewPayment: Number.isNaN(values.reviewPayment) ? undefined : values.reviewPayment,
      clinicalHistoryReviewAmount: Number.isNaN(values.clinicalHistoryReviewAmount) ? undefined : values.clinicalHistoryReviewAmount,
    })
    if (!refined.success) issues.push(...refined.error.issues)
  }
  return Object.fromEntries(Object.entries(protocolStepFields).map(([key, fields]) => [
    key,
    key !== 'resumen' && !issues.some((issue) => issue.path.length === 0 || fields.some((field) => field === issue.path[0])),
  ]))
}
