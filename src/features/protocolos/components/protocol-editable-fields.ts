import type { ResearcherEditableValues } from '../../../types/entities.ts'

// Lista blanca cerrada de campos del protocolo que el comité puede habilitar para corregir.
// El orden de la tupla es el orden canónico usado en respuestas y comparativas.
export const PROTOCOL_EDITABLE_FIELDS = [
  'title',
  'studyDesign',
  'executionLocation',
  'hrlResearchLineId',
  'meta2030ResearchLineId',
  'informedConsent',
  'usesClinicalHistory',
  'requiresClinicalHistoryReview',
  'goodPracticesCertificate',
] as const

export type ProtocolEditableField = (typeof PROTOCOL_EDITABLE_FIELDS)[number]

export type EditableFieldKind = 'text' | 'line' | 'boolean'

export type EditableValue = string | boolean

export type EditableValues = Record<ProtocolEditableField, EditableValue>

export type ProposedData = Partial<Record<ProtocolEditableField, EditableValue>>

export const EDITABLE_FIELD_KIND: Record<ProtocolEditableField, EditableFieldKind> = {
  title: 'text',
  studyDesign: 'text',
  executionLocation: 'text',
  hrlResearchLineId: 'line',
  meta2030ResearchLineId: 'line',
  informedConsent: 'boolean',
  usesClinicalHistory: 'boolean',
  requiresClinicalHistoryReview: 'boolean',
  goodPracticesCertificate: 'boolean',
}

export const EDITABLE_FIELD_LABELS: Record<ProtocolEditableField, string> = {
  title: 'Título del proyecto',
  studyDesign: 'Diseño del estudio',
  executionLocation: 'Lugar de ejecución',
  hrlResearchLineId: 'Línea de investigación HRL',
  meta2030ResearchLineId: 'Línea de investigación Meta 2030',
  informedConsent: 'Consentimiento informado',
  usesClinicalHistory: 'Uso de historias clínicas',
  requiresClinicalHistoryReview: 'Requiere revisión de HC de estadística',
  goodPracticesCertificate: 'Certificado de buenas prácticas',
}

type EditableTextField = 'title' | 'studyDesign' | 'executionLocation'

export const EDITABLE_TEXT_MAX_LENGTH: Record<EditableTextField, number> = {
  title: 500,
  studyDesign: 500,
  executionLocation: 255,
}

export const EDITABLE_FIELD_GROUPS: { label: string; fields: readonly ProtocolEditableField[] }[] = [
  {
    label: 'Metodológicos / Expediente',
    fields: ['title', 'studyDesign', 'executionLocation', 'hrlResearchLineId', 'meta2030ResearchLineId'],
  },
  {
    label: 'Éticos / Técnicos',
    fields: ['informedConsent', 'usesClinicalHistory', 'requiresClinicalHistoryReview', 'goodPracticesCertificate'],
  },
]

const ETHICS_GROUP: readonly ProtocolEditableField[] = [
  'informedConsent',
  'usesClinicalHistory',
  'requiresClinicalHistoryReview',
  'goodPracticesCertificate',
]

const METHODOLOGY_GROUP: readonly ProtocolEditableField[] = [
  'title',
  'studyDesign',
  'executionLocation',
  'hrlResearchLineId',
  'meta2030ResearchLineId',
]

const ETHICS_KEYWORDS = ['etic', 'consentimiento', 'historia', 'buenas practicas']

const METHODOLOGY_KEYWORDS = ['metodolog', 'diseno', 'titulo', 'linea', 'lugar', 'cientific']

export function isEditableField(value: unknown): value is ProtocolEditableField {
  return typeof value === 'string' && (PROTOCOL_EDITABLE_FIELDS as readonly string[]).includes(value)
}

/** Minúsculas sin diacríticos para comparar nombres de tipo de observación. */
function normalizeTypeName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

/**
 * Sugiere campos editables según el nombre del tipo de observación. La sugerencia es
 * solo una ayuda: el comité elige al final la lista definitiva.
 */
export function suggestedEditableFields(typeName: string | null | undefined): ProtocolEditableField[] {
  if (!typeName) return []

  const normalized = normalizeTypeName(typeName)
  if (normalized.trim().length === 0) return []

  const ethics = ETHICS_KEYWORDS.some((keyword) => normalized.includes(keyword))
  const methodology = METHODOLOGY_KEYWORDS.some((keyword) => normalized.includes(keyword))
  if (!ethics && !methodology) return []

  const selected = new Set<ProtocolEditableField>()
  if (ethics) ETHICS_GROUP.forEach((field) => selected.add(field))
  if (methodology) METHODOLOGY_GROUP.forEach((field) => selected.add(field))

  return PROTOCOL_EDITABLE_FIELDS.filter((field) => selected.has(field))
}

export interface EditableFieldOption {
  value: ProtocolEditableField
  label: string
  suggested: boolean
}

/** Opciones para el selector, con las sugeridas primero y el resto en orden canónico. */
export function editableFieldOptions(
  suggested: readonly ProtocolEditableField[] = [],
): EditableFieldOption[] {
  const selected = new Set<ProtocolEditableField>(suggested)
  const ordered = [
    ...PROTOCOL_EDITABLE_FIELDS.filter((field) => selected.has(field)),
    ...PROTOCOL_EDITABLE_FIELDS.filter((field) => !selected.has(field)),
  ]

  return ordered.map((field) => ({
    value: field,
    label: EDITABLE_FIELD_LABELS[field],
    suggested: selected.has(field),
  }))
}

/** Unión de listas en orden canónico, ignorando claves desconocidas. */
export function unionEditableFields(
  lists: ReadonlyArray<ReadonlyArray<string> | null | undefined>,
): ProtocolEditableField[] {
  const selected = new Set<ProtocolEditableField>()
  for (const list of lists) {
    if (!list) continue
    for (const item of list) {
      if (isEditableField(item)) selected.add(item)
    }
  }

  return PROTOCOL_EDITABLE_FIELDS.filter((field) => selected.has(field))
}

/** Etiquetas de los campos en orden canónico, separadas por coma. */
export function editableFieldsLabel(fields: readonly string[]): string {
  return unionEditableFields([fields])
    .map((field) => EDITABLE_FIELD_LABELS[field])
    .join(', ')
}

/** Forma mínima del protocolo necesaria para leer sus valores editables. */
export interface EditableProtocolSource {
  title: string
  studyDesign: string
  executionLocation: string
  hrlResearchLine: { id: string }
  meta2030ResearchLine: { id: string }
  informedConsent: boolean
  usesClinicalHistory: boolean
  requiresClinicalHistoryReview: boolean
  goodPracticesCertificate: boolean
}

export function editableValuesFromProtocol(protocol: EditableProtocolSource): EditableValues {
  return {
    title: protocol.title,
    studyDesign: protocol.studyDesign,
    executionLocation: protocol.executionLocation,
    hrlResearchLineId: protocol.hrlResearchLine.id,
    meta2030ResearchLineId: protocol.meta2030ResearchLine.id,
    informedConsent: protocol.informedConsent,
    usesClinicalHistory: protocol.usesClinicalHistory,
    requiresClinicalHistoryReview: protocol.requiresClinicalHistoryReview,
    goodPracticesCertificate: protocol.goodPracticesCertificate,
  }
}

export function editableValuesFromResearcher(values: ResearcherEditableValues): EditableValues {
  return {
    title: values.title,
    studyDesign: values.studyDesign,
    executionLocation: values.executionLocation,
    hrlResearchLineId: values.hrlResearchLine.id,
    meta2030ResearchLineId: values.meta2030ResearchLine.id,
    informedConsent: values.informedConsent,
    usesClinicalHistory: values.usesClinicalHistory,
    requiresClinicalHistoryReview: values.requiresClinicalHistoryReview,
    goodPracticesCertificate: values.goodPracticesCertificate,
  }
}

/** Copia coherente del borrador sin modificar los valores recibidos. */
export function normalizeClinicalHistoryDraft(values: EditableValues): EditableValues {
  return values.usesClinicalHistory === false
    ? { ...values, requiresClinicalHistoryReview: false, goodPracticesCertificate: false }
    : { ...values }
}

/** Borrador inmutable con el nuevo valor y sus dependencias de historias clínicas coherentes. */
export function changeDraftValue(
  draft: EditableValues,
  field: ProtocolEditableField,
  value: EditableValue,
): EditableValues {
  return normalizeClinicalHistoryDraft({ ...draft, [field]: value })
}

function normalizeTextValue(value: EditableValue): EditableValue {
  return typeof value === 'string' ? value.trim().toUpperCase() : value
}

/**
 * Datos propuestos con solo las claves permitidas que difieren del original. Los textos se
 * comparan y se envían normalizados (trim + mayúsculas). Sin cambios devuelve `undefined`.
 */
export function buildProposedData(
  original: EditableValues,
  draft: EditableValues,
  fields: readonly string[],
): ProposedData | undefined {
  const proposed: ProposedData = {}

  for (const field of unionEditableFields([fields])) {
    const next = draft[field]
    if (next === undefined) continue

    if (EDITABLE_FIELD_KIND[field] === 'text') {
      if (typeof next !== 'string') continue
      const normalizedNext = normalizeTextValue(next)
      const normalizedOriginal = normalizeTextValue(original[field])
      if (normalizedNext !== normalizedOriginal) proposed[field] = normalizedNext
      continue
    }

    if (next !== original[field]) proposed[field] = next
  }

  return Object.keys(proposed).length > 0 ? proposed : undefined
}

/** Primer error de validación del borrador entre los campos permitidos (o `null`). */
export function validateProposedDraft(draft: EditableValues, fields: readonly string[]): string | null {
  if (draft.usesClinicalHistory === false
    && (draft.requiresClinicalHistoryReview === true || draft.goodPracticesCertificate === true)) {
    return 'Si el protocolo no usa historias clínicas, no puede requerir su revisión ni el certificado de buenas prácticas.'
  }

  for (const field of unionEditableFields([fields])) {
    const label = EDITABLE_FIELD_LABELS[field]
    const value = draft[field]

    if (EDITABLE_FIELD_KIND[field] === 'text') {
      const text = typeof value === 'string' ? value.trim() : ''
      if (text.length === 0) return `${label} es obligatorio.`
      if (text.length > EDITABLE_TEXT_MAX_LENGTH[field as EditableTextField]) {
        return `${label} no puede superar ${EDITABLE_TEXT_MAX_LENGTH[field as EditableTextField]} caracteres.`
      }
      continue
    }

    if (EDITABLE_FIELD_KIND[field] === 'line') {
      const selected = typeof value === 'string' ? value.trim() : ''
      if (selected.length === 0) return `Selecciona la ${label.toLowerCase()}.`
    }
  }

  return null
}

/** Representación legible de un valor propuesto o anterior, igual que el backend. */
export function formatDataValue(
  field: string,
  value: string | boolean | null | undefined,
  lineNames?: Record<string, string>,
): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'boolean') return value ? 'Sí' : 'No'

  const kind = isEditableField(field) ? EDITABLE_FIELD_KIND[field] : null
  if (kind === 'line') {
    return lineNames?.[value] ?? 'Línea no disponible'
  }

  return value
}
