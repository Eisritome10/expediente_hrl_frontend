import { protocolFormSchema, protocolStepFields, type ProtocolStepKey, type ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'

/** Comprueba también las reglas cruzadas, sin tocar los errores visibles del formulario. */
export function protocolStepValidity(values: ProtocolFormValues): Record<ProtocolStepKey, boolean> {
  const result = protocolFormSchema.safeParse(values)
  const issues = result.success ? [] : [...result.error.issues]
  return Object.fromEntries(Object.entries(protocolStepFields).map(([key, fields]) => [
    key,
    key !== 'resumen' && !issues.some((issue) => issue.path.length === 0 || fields.some((field) => field === issue.path[0])),
  ])) as Record<ProtocolStepKey, boolean>
}
