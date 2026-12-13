import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createFormControl } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      return nextResolve(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context)
    }
    if (specifier.startsWith('.') && context.parentURL?.endsWith('.ts')) {
      const url = new URL(`${specifier}.ts`, context.parentURL)
      if (existsSync(fileURLToPath(url))) return nextResolve(url.href, context)
    }
    return nextResolve(specifier, context)
  },
})

const { protocolStepValidity } = await import('../src/features/protocolos/components/protocol-wizard-validation.ts')
const { createProtocolFormDefaultValues, protocolFormSchema, protocolFormObjectSchema, protocolStepFields } =
  await import('../src/features/protocolos/schemas/protocol.schema.ts')
const { createProtocolCorrectionSchema } = await import('../src/features/protocolos/schemas/protocol-correction.schema.ts')
const { protocolDraftSchema } = await import('../src/features/protocolos/schemas/protocol-draft.schema.ts')

function completeValues() {
  return {
    ...createProtocolFormDefaultValues(),
    expedientNumber: '542/2026',
    title: 'Estudio de investigación',
    principalInvestigatorId: 'investigador',
    institutionId: 'namru',
    hrlResearchLineId: 'hrl',
    meta2030ResearchLineId: 'meta',
    studyDesign: 'Observacional',
    modalityId: 'modalidad',
    reviewPurpose: 'Investigación',
    reviewPayment: 100,
    receiptType: 'BOLETA',
    reviewReceipt: 'B001-000001',
    usesClinicalHistory: true,
    requiresClinicalHistoryReview: true,
    clinicalHistoryReceiptType: 'BOLETA',
    clinicalHistoryReceiptNumber: 'B001-000002',
  }
}

function missingReceipts() {
  return { ...completeValues(), facultyId: undefined, clinicalHistoryReceiptType: '', clinicalHistoryReceiptNumber: '' }
}

function issues(schema, values) {
  const result = schema.safeParse(values)
  assert.equal(result.success, false)
  return result.error.issues
}

test('facultyId ausente no oculta comprobantes HC ni afecta al equipo', () => {
  assert.equal(protocolFormSchema.safeParse(completeValues()).success, true)
  const values = missingReceipts()
  assert.ok(issues(protocolFormObjectSchema, values).some((issue) => issue.code === 'invalid_type' && issue.path[0] === 'facultyId'))
  const validity = protocolStepValidity(values)
  assert.equal(validity.pagoTecnicas, false)
  assert.equal(validity.equipoInstitucion, true)
  const errors = issues(protocolFormSchema, values)
  for (const field of ['clinicalHistoryReceiptType', 'clinicalHistoryReceiptNumber']) {
    assert.ok(errors.some((issue) => issue.path[0] === field))
  }
  assert.equal(protocolFormSchema.parse({ ...completeValues(), facultyId: undefined }).facultyId, '')
  assert.equal(values.facultyId, undefined, 'no muta los valores de RHF')
})

test('sanea cualquier string o array undefined sin inventar defaults completos', () => {
  for (const [field, defaultValue] of Object.entries(createProtocolFormDefaultValues())) {
    if (typeof defaultValue !== 'string' && !Array.isArray(defaultValue)) continue
    const values = { ...missingReceipts(), [field]: undefined }
    const errors = issues(protocolFormSchema, values)
    assert.equal(errors.some((issue) => issue.code === 'invalid_type'), false, field)
    assert.equal(protocolStepValidity(values).pagoTecnicas, false, field)
  }
  for (const field of ['title', 'receptionDate', 'executionLocation']) {
    assert.equal(protocolStepValidity({ ...completeValues(), [field]: undefined }).expediente, false, field)
  }
  const normalized = protocolFormSchema.parse({ ...completeValues(), coinvestigatorIds: undefined })
  assert.deepEqual(normalized.coinvestigatorIds, [])
})

test('un booleano ausente conserva su error y permite las reglas de otros campos', () => {
  for (const [field, defaultValue] of Object.entries(createProtocolFormDefaultValues())) {
    if (typeof defaultValue !== 'boolean') continue
    const values = { ...missingReceipts(), [field]: undefined }
    const errors = issues(protocolFormSchema, values)
    assert.ok(errors.some((issue) => issue.code === 'invalid_type' && issue.path[0] === field), field)
    const step = Object.keys(protocolStepFields).find((key) => protocolStepFields[key].includes(field))
    assert.equal(protocolStepValidity(values)[step], false, field)
  }
  const errors = issues(protocolFormSchema, { ...missingReceipts(), isInstitutional: undefined })
  assert.ok(errors.some((issue) => issue.path[0] === 'clinicalHistoryReceiptNumber'))
})

test('NaN conserva el error numérico sin ocultar las reglas cruzadas', () => {
  const values = { ...missingReceipts(), reviewPayment: NaN, clinicalHistoryReviewAmount: NaN }
  const errors = issues(protocolFormSchema, values)
  assert.ok(errors.some((issue) => issue.code === 'invalid_type' && issue.path[0] === 'reviewPayment'))
  for (const field of ['clinicalHistoryReviewAmount', 'clinicalHistoryReceiptType', 'clinicalHistoryReceiptNumber']) {
    assert.ok(errors.some((issue) => issue.path[0] === field), field)
  }
  assert.equal(protocolStepValidity(values).pagoTecnicas, false)
  assert.equal(protocolStepValidity(values).equipoInstitucion, true)
  assert.equal(protocolFormSchema.safeParse({ ...completeValues(), isAgreement: true, agreementId: 'convenio', reviewPayment: undefined, clinicalHistoryReviewAmount: undefined }).success, true)
})

test('Continuar y enviar ejecutan las reglas cruzadas con facultyId undefined', async () => {
  const form = createFormControl({ defaultValues: missingReceipts(), resolver: zodResolver(protocolFormSchema) })
  assert.equal(await form.trigger(protocolStepFields.equipoInstitucion), true)
  assert.equal(await form.trigger(protocolStepFields.pagoTecnicas), false)
  let submitted = false
  let errors
  await form.handleSubmit(() => { submitted = true }, (value) => { errors = value })()
  assert.equal(submitted, false)
  assert.ok(errors.clinicalHistoryReceiptType)
  assert.ok(errors.clinicalHistoryReceiptNumber)
  assert.equal(errors.facultyId, undefined)
  form.setValue('clinicalHistoryReceiptType', 'BOLETA')
  form.setValue('clinicalHistoryReceiptNumber', 'B001-000002')
  await form.handleSubmit((values) => {
    submitted = true
    assert.equal(values.facultyId, '')
  })()
  assert.equal(submitted, true)
})

test('edición y Guardar y volver validan cambios HC sin falsos errores de facultad', async () => {
  const initial = {
    ...completeValues(),
    departmentDirectedPermission: '', hasEthicsCertificate: false,
    ethicsCertificateId: '', ethicsCertificateDate: '', correctionComment: '',
    usesClinicalHistory: false, requiresClinicalHistoryReview: false,
    clinicalHistoryReceiptType: '', clinicalHistoryReceiptNumber: '',
  }
  const schema = createProtocolCorrectionSchema({ initial, initialModalityFee: 100, getModalityFee: () => 100 })
  assert.equal(schema.safeParse({ ...initial, facultyId: undefined }).success, true)
  const values = { ...initial, ...missingReceipts() }
  const errors = issues(schema, values)
  assert.deepEqual(new Set(errors.map((issue) => issue.path[0])), new Set(['clinicalHistoryReceiptType', 'clinicalHistoryReceiptNumber']))
  const form = createFormControl({ defaultValues: values, resolver: zodResolver(schema) })
  let saved = false
  await form.handleSubmit(() => { saved = true })()
  assert.equal(saved, false)
  form.setValue('clinicalHistoryReceiptType', 'BOLETA')
  form.setValue('clinicalHistoryReceiptNumber', 'B001-000002')
  await form.handleSubmit((validatedValues) => {
    saved = true
    assert.equal(validatedValues.facultyId, '')
  })()
  assert.equal(saved, true)
})

test('el borrador JSON recupera strings y arrays omitidos sin completar fechas o lugares', () => {
  const values = { ...completeValues(), facultyId: undefined, title: undefined, receptionDate: undefined, executionLocation: undefined, advisorIds: undefined }
  const stored = JSON.parse(JSON.stringify({
    version: 3, userId: 'usuario', savedAt: new Date().toISOString(), stepIndex: 3, maxStepReached: 3, values,
  }))
  assert.equal(Object.hasOwn(stored.values, 'facultyId'), false)
  const loaded = protocolDraftSchema.parse(stored)
  assert.equal(loaded.values.facultyId, '')
  assert.deepEqual(loaded.values.advisorIds, [])
  assert.equal(loaded.values.receptionDate, '')
  assert.equal(loaded.values.executionLocation, '')
  assert.equal(protocolStepValidity(loaded.values).expediente, false)
  assert.equal(protocolStepValidity(loaded.values).equipoInstitucion, true)
})

test('RHF 7.87 conserva el valor de un Controller desmontado sin shouldUnregister', () => {
  const { control } = createFormControl({ defaultValues: completeValues() })
  // Secuencia de register/cleanup de useController verificada en index.esm.mjs.
  control.register('facultyId', { value: '' })
  control._fields.facultyId._f.ref = { focus() {} }
  control.register('facultyId')
  control._fields.facultyId._f.mount = false
  assert.equal(control._formValues.facultyId, '')
  control.register('facultyId', { value: '' })
  assert.equal(control._formValues.facultyId, '')
})

test('acepta documentos adjuntos repetidos y hasta 11 entradas', () => {
  const duplicated = {
    ...completeValues(),
    attachedDocuments: [{ value: 'CONSENTIMIENTO INFORMADO' }, { value: 'Consentimiento informado' }],
  }
  assert.equal(protocolFormSchema.safeParse(duplicated).success, true)

  const eleven = { ...completeValues(), attachedDocuments: Array.from({ length: 11 }, () => ({ value: 'X' })) }
  assert.equal(protocolFormSchema.safeParse(eleven).success, true)

  const twelve = { ...completeValues(), attachedDocuments: Array.from({ length: 12 }, () => ({ value: 'X' })) }
  const errors = issues(protocolFormSchema, twelve)
  assert.ok(errors.some((issue) => issue.path[0] === 'attachedDocuments'))
})

test('la edición acepta documentos adjuntos repetidos', () => {
  const initial = {
    ...completeValues(),
    departmentDirectedPermission: '', hasEthicsCertificate: false,
    ethicsCertificateId: '', ethicsCertificateDate: '', correctionComment: '',
    attachedDocuments: [{ value: 'X' }],
  }
  const schema = createProtocolCorrectionSchema({ initial, initialModalityFee: 100, getModalityFee: () => 100 })
  assert.equal(schema.safeParse({ ...initial, attachedDocuments: [{ value: 'X' }, { value: 'x' }] }).success, true)
})
