import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EDITABLE_FIELD_GROUPS,
  EDITABLE_FIELD_KIND,
  EDITABLE_FIELD_LABELS,
  EDITABLE_TEXT_MAX_LENGTH,
  PROTOCOL_EDITABLE_FIELDS,
  buildProposedData,
  changeDraftValue,
  editableFieldOptions,
  editableFieldsLabel,
  editableValuesFromProtocol,
  editableValuesFromResearcher,
  formatDataValue,
  isEditableField,
  normalizeClinicalHistoryDraft,
  suggestedEditableFields,
  unionEditableFields,
  validateProposedDraft,
} from '../src/features/protocolos/components/protocol-editable-fields.ts'

const CANONICAL = [
  'title',
  'studyDesign',
  'executionLocation',
  'hrlResearchLineId',
  'meta2030ResearchLineId',
  'informedConsent',
  'usesClinicalHistory',
  'requiresClinicalHistoryReview',
  'goodPracticesCertificate',
]

const ETHICS = ['informedConsent', 'usesClinicalHistory', 'requiresClinicalHistoryReview', 'goodPracticesCertificate']

const METHODOLOGY = ['title', 'studyDesign', 'executionLocation', 'hrlResearchLineId', 'meta2030ResearchLineId']

function values(overrides = {}) {
  return {
    title: 'ESTUDIO DE PRUEBA',
    studyDesign: 'DESCRIPTIVO',
    executionLocation: 'HOSPITAL REGIONAL DE LORETO',
    hrlResearchLineId: '11111111-1111-4111-8111-111111111111',
    meta2030ResearchLineId: '22222222-2222-4222-8222-222222222222',
    informedConsent: true,
    usesClinicalHistory: true,
    requiresClinicalHistoryReview: true,
    goodPracticesCertificate: true,
    ...overrides,
  }
}

test('la lista canónica tiene 9 claves y sus etiquetas coinciden con el backend', () => {
  assert.deepEqual([...PROTOCOL_EDITABLE_FIELDS], CANONICAL)
  assert.equal(PROTOCOL_EDITABLE_FIELDS.length, 9)
  assert.deepEqual(Object.keys(EDITABLE_FIELD_LABELS), CANONICAL)
  assert.equal(EDITABLE_FIELD_LABELS.title, 'Título del proyecto')
  assert.equal(EDITABLE_FIELD_LABELS.hrlResearchLineId, 'Línea de investigación HRL')
  assert.equal(EDITABLE_FIELD_LABELS.requiresClinicalHistoryReview, 'Requiere revisión de HC de estadística')
  assert.equal(EDITABLE_FIELD_LABELS.goodPracticesCertificate, 'Certificado de buenas prácticas')
  assert.deepEqual(EDITABLE_TEXT_MAX_LENGTH, { title: 500, studyDesign: 500, executionLocation: 255 })
  assert.equal(EDITABLE_FIELD_KIND.hrlResearchLineId, 'line')
  assert.equal(EDITABLE_FIELD_KIND.requiresClinicalHistoryReview, 'boolean')
  assert.deepEqual(
    EDITABLE_FIELD_GROUPS.map((group) => group.label),
    ['Metodológicos / Expediente', 'Éticos / Técnicos'],
  )
  assert.deepEqual([...EDITABLE_FIELD_GROUPS[0].fields], METHODOLOGY)
  assert.deepEqual([...EDITABLE_FIELD_GROUPS[1].fields], ETHICS)
})

test('isEditableField acepta solo claves conocidas', () => {
  assert.equal(isEditableField('title'), true)
  assert.equal(isEditableField('goodPracticesCertificate'), true)
  assert.equal(isEditableField('observations'), false)
  assert.equal(isEditableField(''), false)
  assert.equal(isEditableField(null), false)
  assert.equal(isEditableField(7), false)
})

test('suggestedEditableFields sugiere el grupo ético por palabras clave', () => {
  assert.deepEqual(suggestedEditableFields('Observación ética'), ETHICS)
  assert.deepEqual(suggestedEditableFields('Falta consentimiento informado'), ETHICS)
  assert.deepEqual(suggestedEditableFields('Corregir historia clínica'), ETHICS)
  assert.deepEqual(suggestedEditableFields('Buenas prácticas'), ETHICS)
})

test('suggestedEditableFields sugiere el grupo metodológico, con acentos', () => {
  assert.deepEqual(suggestedEditableFields('Metodológica'), METHODOLOGY)
  assert.deepEqual(suggestedEditableFields('Línea de investigación'), METHODOLOGY)
  assert.deepEqual(suggestedEditableFields('Diseño del estudio'), METHODOLOGY)
  assert.deepEqual(suggestedEditableFields('Título del proyecto'), METHODOLOGY)
  assert.deepEqual(suggestedEditableFields('Lugar de ejecución'), METHODOLOGY)
  assert.deepEqual(suggestedEditableFields('Rigor científico'), METHODOLOGY)
})

test('suggestedEditableFields une ambos grupos en orden canónico', () => {
  assert.deepEqual(suggestedEditableFields('Metodológica y ética'), CANONICAL)
})

test('suggestedEditableFields devuelve vacío sin coincidencias o sin nombre', () => {
  assert.deepEqual(suggestedEditableFields('Legal'), [])
  assert.deepEqual(suggestedEditableFields(''), [])
  assert.deepEqual(suggestedEditableFields('   '), [])
  assert.deepEqual(suggestedEditableFields(null), [])
  assert.deepEqual(suggestedEditableFields(undefined), [])
})

test('editableFieldOptions coloca las sugeridas primero en orden canónico', () => {
  const options = editableFieldOptions(['informedConsent', 'title'])
  assert.deepEqual(options.slice(0, 2), [
    { value: 'title', label: 'Título del proyecto', suggested: true },
    { value: 'informedConsent', label: 'Consentimiento informado', suggested: true },
  ])
  assert.equal(options.length, 9)
  assert.deepEqual(
    options.slice(2).map((option) => option.value),
    CANONICAL.filter((field) => field !== 'title' && field !== 'informedConsent'),
  )
  assert.equal(options.slice(2).every((option) => option.suggested === false), true)
})

test('editableFieldOptions sin sugerencias conserva el orden canónico', () => {
  assert.deepEqual(editableFieldOptions().map((option) => option.value), CANONICAL)
})

test('unionEditableFields une en orden canónico e ignora desconocidas y null', () => {
  assert.deepEqual(
    unionEditableFields([
      ['usesClinicalHistory', 'title'],
      ['desconocida', 'informedConsent'],
      null,
      undefined,
    ]),
    ['title', 'informedConsent', 'usesClinicalHistory'],
  )
  assert.deepEqual(unionEditableFields([]), [])
  assert.deepEqual(unionEditableFields([['nada']]), [])
})

test('editableFieldsLabel usa etiquetas separadas por coma e ignora desconocidas', () => {
  assert.equal(
    editableFieldsLabel(['usesClinicalHistory', 'title', 'desconocida']),
    'Título del proyecto, Uso de historias clínicas',
  )
  assert.equal(editableFieldsLabel([]), '')
})

test('editableValuesFromResearcher mapea los ids de las líneas', () => {
  const result = editableValuesFromResearcher({
    title: 'TÍTULO',
    studyDesign: 'DISEÑO',
    executionLocation: 'LUGAR',
    hrlResearchLine: { id: 'hrl-1', name: 'Línea HRL' },
    meta2030ResearchLine: { id: 'meta-1', name: 'Línea Meta' },
    informedConsent: false,
    usesClinicalHistory: true,
    requiresClinicalHistoryReview: false,
    goodPracticesCertificate: true,
  })
  assert.deepEqual(result, values({
    title: 'TÍTULO',
    studyDesign: 'DISEÑO',
    executionLocation: 'LUGAR',
    hrlResearchLineId: 'hrl-1',
    meta2030ResearchLineId: 'meta-1',
    informedConsent: false,
    usesClinicalHistory: true,
    requiresClinicalHistoryReview: false,
    goodPracticesCertificate: true,
  }))
})

test('editableValuesFromProtocol usa la forma del Protocol del frontend', () => {
  const result = editableValuesFromProtocol({
    title: 'TÍTULO',
    studyDesign: 'DISEÑO',
    executionLocation: 'LUGAR',
    hrlResearchLine: { id: 'hrl-1', name: 'Línea HRL' },
    meta2030ResearchLine: { id: 'meta-1', name: 'Línea Meta' },
    informedConsent: true,
    usesClinicalHistory: false,
    requiresClinicalHistoryReview: false,
    goodPracticesCertificate: false,
  })
  assert.deepEqual(result, values({
    title: 'TÍTULO',
    studyDesign: 'DISEÑO',
    executionLocation: 'LUGAR',
    hrlResearchLineId: 'hrl-1',
    meta2030ResearchLineId: 'meta-1',
    informedConsent: true,
    usesClinicalHistory: false,
    requiresClinicalHistoryReview: false,
    goodPracticesCertificate: false,
  }))
})

test('normalizeClinicalHistoryDraft corrige dependencias sin mutar el borrador', () => {
  const draft = Object.freeze(values({ usesClinicalHistory: false }))
  const normalized = normalizeClinicalHistoryDraft(draft)
  assert.deepEqual(normalized, { ...draft, requiresClinicalHistoryReview: false, goodPracticesCertificate: false })
  assert.notEqual(normalized, draft)
  assert.equal(draft.requiresClinicalHistoryReview, true)
  assert.equal(draft.goodPracticesCertificate, true)
  assert.equal(validateProposedDraft(normalized, CANONICAL), null)
  assert.deepEqual(normalizeClinicalHistoryDraft(normalized), normalized)
})

test('normalizeClinicalHistoryDraft conserva el contenido de borradores coherentes', () => {
  for (const draft of [values(), values({ usesClinicalHistory: false, requiresClinicalHistoryReview: false, goodPracticesCertificate: false })]) {
    const normalized = normalizeClinicalHistoryDraft(Object.freeze(draft))
    assert.deepEqual(normalized, draft)
    assert.notEqual(normalized, draft)
  }
})

test('changeDraftValue normaliza dependencias al modificar cualquier campo', () => {
  const draft = values({ usesClinicalHistory: false })
  const next = changeDraftValue(draft, 'title', 'NUEVO TÍTULO')
  assert.equal(next.title, 'NUEVO TÍTULO')
  assert.equal(next.requiresClinicalHistoryReview, false)
  assert.equal(next.goodPracticesCertificate, false)
  assert.equal(validateProposedDraft(next, CANONICAL), null)
})

test('buildProposedData no propone diferencias al normalizar dependencias ya vigentes en false', () => {
  const original = values({ usesClinicalHistory: false, requiresClinicalHistoryReview: false, goodPracticesCertificate: false })
  const draft = normalizeClinicalHistoryDraft({ ...original, requiresClinicalHistoryReview: true, goodPracticesCertificate: true })
  assert.equal(buildProposedData(original, draft, CANONICAL), undefined)
})

test('changeDraftValue apaga revisión y certificado al desactivar historias clínicas', () => {
  const original = values()
  const next = changeDraftValue(original, 'usesClinicalHistory', false)
  assert.equal(next.usesClinicalHistory, false)
  assert.equal(next.requiresClinicalHistoryReview, false)
  assert.equal(next.goodPracticesCertificate, false)
  assert.equal(next.title, original.title)
  assert.equal(original.usesClinicalHistory, true)
  assert.equal(original.requiresClinicalHistoryReview, true)
  assert.equal(original.goodPracticesCertificate, true)
})

test('changeDraftValue no apaga los otros campos al activar historias clínicas', () => {
  const original = values({ usesClinicalHistory: false, requiresClinicalHistoryReview: false, goodPracticesCertificate: false })
  const next = changeDraftValue(original, 'usesClinicalHistory', true)
  assert.equal(next.usesClinicalHistory, true)
  assert.equal(next.requiresClinicalHistoryReview, false)
  assert.equal(next.goodPracticesCertificate, false)
})

test('buildProposedData devuelve undefined sin cambios', () => {
  assert.equal(buildProposedData(values(), values(), CANONICAL), undefined)
})

test('buildProposedData no envía textos que solo cambian en espacios o mayúsculas', () => {
  const draft = values({ title: '  estudio de prueba ', studyDesign: ' descriptivo ' })
  assert.equal(buildProposedData(values(), draft, ['title', 'studyDesign']), undefined)
})

test('buildProposedData normaliza los textos enviados (trim + mayúsculas)', () => {
  const draft = values({ title: '  nuevo título  ', executionLocation: ' nuevo lugar ' })
  assert.deepEqual(buildProposedData(values(), draft, ['title', 'executionLocation']), {
    title: 'NUEVO TÍTULO',
    executionLocation: 'NUEVO LUGAR',
  })
})

test('buildProposedData solo incluye claves permitidas', () => {
  const draft = values({ title: 'NUEVO TÍTULO', informedConsent: false })
  assert.deepEqual(buildProposedData(values(), draft, ['title']), { title: 'NUEVO TÍTULO' })
  assert.equal(buildProposedData(values(), draft, ['studyDesign']), undefined)
})

test('buildProposedData envía booleanos y líneas tal cual', () => {
  const draft = values({
    informedConsent: false,
    usesClinicalHistory: false,
    requiresClinicalHistoryReview: false,
    goodPracticesCertificate: false,
    hrlResearchLineId: '33333333-3333-4333-8333-333333333333',
  })
  assert.deepEqual(buildProposedData(values(), draft, ['informedConsent', 'usesClinicalHistory', 'hrlResearchLineId']), {
    hrlResearchLineId: '33333333-3333-4333-8333-333333333333',
    informedConsent: false,
    usesClinicalHistory: false,
  })
})

test('validateProposedDraft exige textos no vacíos', () => {
  assert.equal(validateProposedDraft(values({ title: '   ' }), ['title']), 'Título del proyecto es obligatorio.')
  assert.equal(validateProposedDraft(values({ studyDesign: '' }), ['studyDesign']), 'Diseño del estudio es obligatorio.')
  assert.equal(validateProposedDraft(values({ executionLocation: '' }), ['executionLocation']), 'Lugar de ejecución es obligatorio.')
})

test('validateProposedDraft respeta los máximos por texto', () => {
  assert.equal(
    validateProposedDraft(values({ title: 'x'.repeat(501) }), ['title']),
    'Título del proyecto no puede superar 500 caracteres.',
  )
  assert.equal(
    validateProposedDraft(values({ executionLocation: 'x'.repeat(256) }), ['executionLocation']),
    'Lugar de ejecución no puede superar 255 caracteres.',
  )
})

test('validateProposedDraft exige un valor en las líneas', () => {
  assert.equal(
    validateProposedDraft(values({ hrlResearchLineId: '  ' }), ['hrlResearchLineId']),
    'Selecciona la línea de investigación hrl.',
  )
  assert.equal(
    validateProposedDraft(values({ meta2030ResearchLineId: '' }), ['meta2030ResearchLineId']),
    'Selecciona la línea de investigación meta 2030.',
  )
})

test('validateProposedDraft devuelve null con un borrador válido y respeta los campos permitidos', () => {
  assert.equal(validateProposedDraft(values(), CANONICAL), null)
  assert.equal(validateProposedDraft(values({ title: '' }), ['studyDesign']), null)
  assert.equal(
    validateProposedDraft(values({ title: '', studyDesign: '' }), ['title', 'studyDesign']),
    'Título del proyecto es obligatorio.',
  )
})

for (const includesClinicalHistory of [true, false]) {
  for (const field of ['goodPracticesCertificate', 'requiresClinicalHistoryReview']) {
    test(`valida ${field} con usos de HC ${includesClinicalHistory ? 'incluido' : 'ausente'} en el snapshot`, () => {
      const fields = includesClinicalHistory ? ['usesClinicalHistory', field] : [field]
      const original = values({
        usesClinicalHistory: false,
        requiresClinicalHistoryReview: false,
        goodPracticesCertificate: false,
      })
      assert.equal(validateProposedDraft(original, fields), null)
      assert.equal(buildProposedData(original, { ...original }, fields), undefined)

      const draft = { ...original, [field]: true }
      assert.equal(
        validateProposedDraft(draft, fields),
        'Si el protocolo no usa historias clínicas, no puede requerir su revisión ni el certificado de buenas prácticas.',
      )
      assert.equal(validateProposedDraft({ ...draft, usesClinicalHistory: true }, fields), null)
      assert.deepEqual(buildProposedData(original, draft, fields), { [field]: true })
      assert.deepEqual(changeDraftValue(original, field, true), original)
    })
  }
}

test('la cascada de historias clínicas no envía dependencias sin cambios', () => {
  const original = values({ requiresClinicalHistoryReview: false, goodPracticesCertificate: false })
  const draft = changeDraftValue(original, 'usesClinicalHistory', false)
  assert.equal(validateProposedDraft(draft, ETHICS), null)
  assert.deepEqual(buildProposedData(original, draft, ETHICS), { usesClinicalHistory: false })
})

test('formatDataValue muestra Sí/No y el guion para valores ausentes', () => {
  assert.equal(formatDataValue('informedConsent', true), 'Sí')
  assert.equal(formatDataValue('informedConsent', false), 'No')
  assert.equal(formatDataValue('title', null), '—')
  assert.equal(formatDataValue('title', undefined), '—')
})

test('formatDataValue resuelve los nombres de línea', () => {
  const names = { 'hrl-1': 'Salud materna' }
  assert.equal(formatDataValue('hrlResearchLineId', 'hrl-1', names), 'Salud materna')
  assert.equal(formatDataValue('hrlResearchLineId', 'hrl-1'), 'Línea no disponible')
  assert.equal(formatDataValue('hrlResearchLineId', 'hrl-2', names), 'Línea no disponible')
  assert.equal(formatDataValue('title', 'TÍTULO'), 'TÍTULO')
})
