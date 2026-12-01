import { z } from 'zod'
import { NUMERO_EXPEDIENTE_PATTERN, comprobanteError } from '@/lib/comprobante'
import type { Protocol } from '@/types/entities'

/** Monto fijo (S/) de la revisión de historia clínica: no se edita. */
export const HC_REVIEW_FEE = 50

export const ATTACHED_DOCUMENTS_MAX = 10
export const ATTACHED_DOCUMENT_MAX_LENGTH = 200

/** Opciones sugeridas para el propósito de revisión (el campo es de texto libre). */
export const PROPOSITO_REVISION_OPTIONS = [
  'TITULO PROFESIONAL DE MEDICO CIRUJANO',
  'TITULO DE LICENCIADO EN BROMATOLOGIA Y NUTRICION HUMANA',
  'TITULO DE LICENCIADA EN ENFERMERIA',
  'FINES DE INVESTIGACION',
] as const

export function normalizeAlnum(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}

export const protocolFormObjectSchema = z.object({
  expedientNumber: z
    .string()
    .trim()
    .min(1, 'Ingresa el número de expediente.')
    .regex(NUMERO_EXPEDIENTE_PATTERN, 'Usa el formato número/año, p. ej. 542/2026 (año de 4 dígitos que empieza en 20).'),
  receptionDate: z.string().min(1, 'Selecciona la fecha de recepción.'),
  title: z
    .string()
    .trim()
    .min(1, 'Ingresa el título del proyecto.')
    .max(500, 'Máximo 500 caracteres.'),
  executionLocation: z
    .string()
    .trim()
    .min(1, 'Ingresa el lugar de ejecución.')
    .max(255, 'Máximo 255 caracteres.'),
  isInstitutional: z.boolean(),

  principalInvestigatorId: z.string().min(1, 'Selecciona un investigador principal.'),
  coinvestigatorIds: z.array(z.string()),
  advisorIds: z.array(z.string()),
  hrlResearchLineId: z.string().min(1, 'Selecciona una línea de investigación HRL.'),
  meta2030ResearchLineId: z.string().min(1, 'Selecciona una línea Meta 2030.'),

  institutionId: z.string(),
  facultyId: z.string(),
  destinationIds: z.array(z.string()),
  studyDesign: z
    .string()
    .trim()
    .min(1, 'El diseño de estudio es requerido')
    .max(500, 'Máximo 500 caracteres'),
  modalityId: z.string().min(1, 'Selecciona una modalidad.'),
  reviewPurpose: z
    .string()
    .trim()
    .min(1, 'Ingresa el propósito de revisión.')
    .max(255, 'Máximo 255 caracteres.'),

  isAmendment: z.boolean(),
  originalProtocolId: z.string(),
  isAgreement: z.boolean(),
  agreementId: z.string(),
  reviewPayment: z.number().optional(),
  receiptType: z.string(),
  reviewReceipt: z.string(),

  usesClinicalHistory: z.boolean(),
  requiresClinicalHistoryReview: z.boolean(),
  clinicalHistoryReviewAmount: z.number().or(z.nan()).optional(),
  clinicalHistoryReceiptType: z.string(),
  clinicalHistoryReceiptNumber: z.string(),

  goodPracticesCertificate: z.boolean(),
  informedConsent: z.boolean(),
  attachedDocuments: z
    .array(z.object({
      value: z.string().trim().max(ATTACHED_DOCUMENT_MAX_LENGTH, 'Máximo 200 caracteres.'),
    }))
    .max(ATTACHED_DOCUMENTS_MAX, 'Máximo 10 documentos.'),
})

export type ProtocolFormValues = z.infer<typeof protocolFormObjectSchema>

export type LocationAndTeamValues = Pick<
  ProtocolFormValues,
  | 'isInstitutional'
  | 'executionLocation'
  | 'destinationIds'
  | 'principalInvestigatorId'
  | 'coinvestigatorIds'
  | 'advisorIds'
>

/** Reglas compartidas de lugar de ejecución, destinos y equipo. */
export function addLocationAndTeamIssues(values: LocationAndTeamValues, ctx: z.core.$RefinementCtx): void {
  if (!values.isInstitutional && normalizeAlnum(values.executionLocation).includes('hospitalregional')) {
    ctx.addIssue({
      code: 'custom',
      path: ['executionLocation'],
      message: 'No puede ser el Hospital Regional (ni variantes) si el protocolo no es institucional.',
    })
  }

  if (!values.isInstitutional && values.destinationIds.length > 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['destinationIds'],
      message: 'Los memorandos/destinos solo aplican a protocolos institucionales.',
    })
  }

  if (values.coinvestigatorIds.includes(values.principalInvestigatorId)) {
    ctx.addIssue({
      code: 'custom',
      path: ['coinvestigatorIds'],
      message: 'Ya es el investigador principal, no puede repetirse como coinvestigador.',
    })
  }

  if (values.advisorIds.includes(values.principalInvestigatorId)) {
    ctx.addIssue({
      code: 'custom',
      path: ['advisorIds'],
      message: 'Ya es el investigador principal, no puede repetirse como asesor.',
    })
  }

  const overlap = values.coinvestigatorIds.filter((id) => values.advisorIds.includes(id))
  if (overlap.length > 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['advisorIds'],
      message: 'Un coinvestigador no puede figurar simultáneamente como asesor.',
    })
  }
}

/** Validación compartida de documentos adjuntados duplicados. */
export function addAttachedDocumentsIssues(values: Pick<ProtocolFormValues, 'attachedDocuments'>, ctx: z.core.$RefinementCtx): void {
  const attachedDocuments = new Set<string>()
  values.attachedDocuments.forEach(({ value }, i) => {
    const normalized = value.trim().toUpperCase()
    if (!normalized) return
    if (attachedDocuments.has(normalized)) {
      ctx.addIssue({
        code: 'custom',
        path: ['attachedDocuments', i, 'value'],
        message: 'Este documento ya fue agregado.',
      })
    }
    attachedDocuments.add(normalized)
  })
}

export const protocolFormSchema = withProtocolFormNormalization(protocolFormObjectSchema.superRefine((values, ctx) => {
  addAttachedDocumentsIssues(values, ctx)

  if (values.isAmendment && !values.originalProtocolId) {
    ctx.addIssue({
      code: 'custom',
      path: ['originalProtocolId'],
      message: 'Selecciona el protocolo original.',
    })
  }

  addLocationAndTeamIssues(values, ctx)

  if (values.isAgreement && !values.agreementId) {
    ctx.addIssue({ code: 'custom', path: ['agreementId'], message: 'Selecciona el convenio.' })
  }

  // Sin enmienda ni convenio hay pago de revisión: el monto lo fija la modalidad y el comprobante es obligatorio.
  if (!values.isAmendment && !values.isAgreement) {
    if (values.reviewPayment === undefined || Number.isNaN(values.reviewPayment)) {
      ctx.addIssue({ code: 'custom', path: ['reviewPayment'], message: 'Selecciona la modalidad para establecer el pago.' })
    }
    if (!values.receiptType) {
      ctx.addIssue({ code: 'custom', path: ['receiptType'], message: 'Selecciona boleta, factura o transferencia.' })
    }
    if (!values.reviewReceipt.trim()) {
      ctx.addIssue({ code: 'custom', path: ['reviewReceipt'], message: 'Ingresa el N° de comprobante.' })
    } else if (values.receiptType) {
      const message = comprobanteError(values.receiptType, values.reviewReceipt)
      if (message) ctx.addIssue({ code: 'custom', path: ['reviewReceipt'], message })
    }
  }

  if (values.usesClinicalHistory && values.requiresClinicalHistoryReview && !values.isAgreement && !values.isAmendment) {
    if (values.clinicalHistoryReviewAmount === undefined || Number.isNaN(values.clinicalHistoryReviewAmount) || values.clinicalHistoryReviewAmount <= 0) {
      ctx.addIssue({ code: 'custom', path: ['clinicalHistoryReviewAmount'], message: 'Ingresa el monto de revisión de HC.' })
    }
    if (!values.clinicalHistoryReceiptType || values.clinicalHistoryReceiptType.trim() === '') {
      ctx.addIssue({ code: 'custom', path: ['clinicalHistoryReceiptType'], message: 'Selecciona el tipo de comprobante.' })
    }
    if (!values.clinicalHistoryReceiptNumber || values.clinicalHistoryReceiptNumber.trim() === '') {
      ctx.addIssue({ code: 'custom', path: ['clinicalHistoryReceiptNumber'], message: 'Ingresa el N° de comprobante.' })
    } else if (values.clinicalHistoryReceiptType) {
      const message = comprobanteError(values.clinicalHistoryReceiptType, values.clinicalHistoryReceiptNumber)
      if (message) ctx.addIssue({ code: 'custom', path: ['clinicalHistoryReceiptNumber'], message })
    }
  }
}))

export type ProtocolStepKey = 'tipo' | 'expediente' | 'equipoInstitucion' | 'pagoTecnicas' | 'documentos' | 'resumen'

export const protocolStepFields: Record<ProtocolStepKey, (keyof ProtocolFormValues)[]> = {
  tipo: ['isAmendment', 'originalProtocolId'],
  expediente: [
    'expedientNumber',
    'receptionDate',
    'title',
    'executionLocation',
    'isInstitutional',
    'destinationIds',
    'studyDesign',
    'hrlResearchLineId',
    'meta2030ResearchLineId',
  ],
  equipoInstitucion: [
    'principalInvestigatorId',
    'coinvestigatorIds',
    'advisorIds',
    'institutionId',
    'facultyId',
  ],
  pagoTecnicas: [
    'reviewPurpose',
    'modalityId',
    'isAgreement',
    'agreementId',
    'reviewPayment',
    'receiptType',
    'reviewReceipt',
    'informedConsent',
    'usesClinicalHistory',
    'requiresClinicalHistoryReview',
    'clinicalHistoryReviewAmount',
    'clinicalHistoryReceiptType',
    'clinicalHistoryReceiptNumber',
    'goodPracticesCertificate',
  ],
  documentos: ['attachedDocuments'],
  resumen: [],
}

export const protocolFormDefaultValues: ProtocolFormValues = {
  expedientNumber: '',
  receptionDate: new Date().toISOString().slice(0, 10),
  title: '',
  executionLocation: 'HOSPITAL REGIONAL DE LORETO',
  isInstitutional: true,

  principalInvestigatorId: '',
  coinvestigatorIds: [],
  advisorIds: [],
  hrlResearchLineId: '',
  meta2030ResearchLineId: '',

  institutionId: '',
  facultyId: '',
  destinationIds: [],
  studyDesign: '',
  modalityId: '',

  reviewPurpose: '',

  isAmendment: false,
  originalProtocolId: '',
  isAgreement: false,
  agreementId: '',
  reviewPayment: undefined,
  receiptType: '',
  reviewReceipt: '',

  usesClinicalHistory: false,
  requiresClinicalHistoryReview: false,
  clinicalHistoryReviewAmount: HC_REVIEW_FEE,
  clinicalHistoryReceiptType: '',
  clinicalHistoryReceiptNumber: '',

  goodPracticesCertificate: false,
  informedConsent: false,
  attachedDocuments: [],
}

/**
 * RHF puede entregar claves sin valor para controles condicionales. Los vacíos
 * deben pasar por las reglas cruzadas, sin inventar fechas, lugares ni decisiones.
 * Se comparte entre el indicador de pasos, los resolvers y la carga de borradores.
 */
export function withProtocolFormNormalization<T extends Record<string, unknown>, Input extends Record<string, unknown> = T>(
  schema: z.ZodType<T, Input>,
  extraDefaults: Record<string, unknown> = {},
) {
  return z.custom<Input>().transform((input, ctx) => {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      const result = schema.safeParse(input)
      if (!result.success) result.error.issues.forEach((issue) => ctx.addIssue({ ...issue }))
      return z.NEVER
    }
    const values: Record<string, unknown> = { ...input }
    const missingBooleans: string[] = []
    for (const [key, defaultValue] of Object.entries({ ...protocolFormDefaultValues, ...extraDefaults })) {
      if (values[key] !== undefined) continue
      if (typeof defaultValue === 'string') values[key] = ''
      else if (Array.isArray(defaultValue)) values[key] = []
      else if (typeof defaultValue === 'boolean') {
        values[key] = false
        missingBooleans.push(key)
      }
      // Los montos opcionales se conservan ausentes, incluso si tienen un default.
    }
    let result = schema.safeParse(values)
    // El NaN rechazado por el esquema no debe ocultar las reglas cruzadas.
    // Se conserva su error original; los esquemas que admiten NaN no cambian.
    const nanIssue = !result.success && Number.isNaN(values.reviewPayment)
      ? result.error.issues.find((issue) => issue.code === 'invalid_type' && issue.path[0] === 'reviewPayment')
      : undefined
    if (nanIssue) {
      ctx.addIssue({ ...nanIssue })
      result = schema.safeParse({ ...values, reviewPayment: undefined })
    }
    if (!result.success) result.error.issues.forEach((issue) => ctx.addIssue({ ...issue }))
    for (const key of missingBooleans) {
      ctx.addIssue({ code: 'invalid_type', expected: 'boolean', path: [key], message: 'Selecciona una opción.' })
    }
    return result.success ? result.data : z.NEVER
  })
}

/** Crea valores independientes y calcula la fecha al iniciar o reiniciar el registro. */
export function createProtocolFormDefaultValues(): ProtocolFormValues {
  return {
    ...protocolFormDefaultValues,
    receptionDate: new Date().toISOString().slice(0, 10),
    coinvestigatorIds: [],
    advisorIds: [],
    destinationIds: [],
    attachedDocuments: [],
  }
}

/**
 * Precarga el formulario con los datos de un protocolo FINALIZED para registrar una enmienda.
 * El N° de expediente queda vacío (lo asigna la OADI al recibir la enmienda) y las fechas son de hoy.
 */
export function protocolToAmendmentFormValues(protocol: Protocol): ProtocolFormValues {
  const today = new Date().toISOString().slice(0, 10)
  return {
    expedientNumber: '',
    receptionDate: today,
    title: protocol.title,
    executionLocation: protocol.executionLocation,
    isInstitutional: protocol.isInstitutional,

    principalInvestigatorId: protocol.principalInvestigator.id,
    coinvestigatorIds: protocol.coinvestigators.map((researcher) => researcher.id),
    advisorIds: protocol.advisors.map((researcher) => researcher.id),
    hrlResearchLineId: protocol.hrlResearchLine.id,
    meta2030ResearchLineId: protocol.meta2030ResearchLine.id,

    institutionId: protocol.institution?.id ?? '',
    facultyId: protocol.faculty?.id ?? '',
    destinationIds: protocol.destinations.map((destination) => destination.id),
    studyDesign: protocol.studyDesign,
    modalityId: protocol.modality.id,

    reviewPurpose: protocol.reviewPurpose ?? '',

    isAmendment: true,
    originalProtocolId: protocol.id,
    isAgreement: Boolean(protocol.agreement),
    agreementId: protocol.agreement?.id ?? '',
    // La enmienda está exonerada del pago de revisión: no se arrastra el pago del original.
    reviewPayment: undefined,
    receiptType: '',
    reviewReceipt: '',

    usesClinicalHistory: protocol.usesClinicalHistory,
    requiresClinicalHistoryReview: protocol.requiresClinicalHistoryReview,
    clinicalHistoryReviewAmount: 0,
    clinicalHistoryReceiptType: '',
    clinicalHistoryReceiptNumber: '',

    goodPracticesCertificate: protocol.goodPracticesCertificate,
    informedConsent: protocol.informedConsent,
    attachedDocuments: [],
  }
}
