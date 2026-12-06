import test from 'node:test'
import assert from 'node:assert/strict'
import {
  REVIEW_TEXT_MAX_LENGTH, REVIEW_MAX_OBSERVATIONS, REQUESTED_DOCUMENT_MAX_LENGTH, REQUESTED_DOCUMENTS_MAX,
  newReviewObservation, normalizeRequestedName, addRequestedName, renameRequestedName, removeRequestedName,
  observationIssues, observationIssueMessage, addedDocumentSuffix, expandObservation, expandObservations,
  expandedObservationCount, validateWizardObservations, canObserveProtocol, reviewCommitteeFor, isCicClosed,
  observationSummaryLines, basicIssues, requestIssues,
} from '../src/features/protocolos/components/review-wizard-model.ts'

function obs(overrides = {}) {
  return { ...newReviewObservation('o1'), typeId: 't1', text: '  Corregir el protocolo  ', ...overrides }
}

test('constantes y observación inicial con listas independientes', () => {
  assert.deepEqual([REVIEW_TEXT_MAX_LENGTH, REVIEW_MAX_OBSERVATIONS, REQUESTED_DOCUMENT_MAX_LENGTH, REQUESTED_DOCUMENTS_MAX], [1700, 20, 200, 10])
  assert.deepEqual(newReviewObservation('key'), {
    key: 'key', typeId: '', text: '', modifyDocuments: false, fileIds: [],
    addDocuments: false, requestedDocuments: [], enableFields: false, editableFields: [],
  })
  const first = newReviewObservation('1')
  first.fileIds.push('f')
  assert.deepEqual(newReviewObservation('2').fileIds, [])
})

for (let mask = 0; mask < 8; mask += 1) {
  const modifyDocuments = Boolean(mask & 1)
  const addDocuments = Boolean(mask & 2)
  const enableFields = Boolean(mask & 4)
  test(`expansión de toggles ${mask}: modificar=${modifyDocuments}, agregar=${addDocuments}, campos=${enableFields}`, () => {
    const original = obs({
      modifyDocuments, addDocuments, enableFields,
      fileIds: ['f1', 'f2', 'f1'], requestedDocuments: [' consentimiento  informado ', 'Cronograma'],
      editableFields: ['studyDesign', 'title', 'title', 'unknown'],
    })
    const snapshot = structuredClone(original)
    const children = expandObservation(original, 'g1')
    const expected = []
    const base = { typeId: 't1', text: 'Corregir el protocolo', groupId: 'g1' }
    if (modifyDocuments) expected.push({ ...base, fileId: 'f1' }, { ...base, fileId: 'f2' })
    if (addDocuments) expected.push(
      { ...base, text: base.text + '\n\nDOCUMENTO A AGREGAR: CONSENTIMIENTO INFORMADO', requiresNewDocument: true },
      { ...base, text: base.text + '\n\nDOCUMENTO A AGREGAR: CRONOGRAMA', requiresNewDocument: true },
    )
    if (!expected.length) expected.push({ ...base })
    if (enableFields) expected[0].editableFields = ['title', 'studyDesign']
    assert.deepEqual(children, expected)
    assert.equal(children.some((child) => 'fileId' in child && 'requiresNewDocument' in child), false)
    assert.equal(children.slice(1).some((child) => 'editableFields' in child), false)
    assert.equal(expandedObservationCount([original]), expected.length)
    assert.deepEqual(original, snapshot)
  })
}

test('toggles sin listas útiles producen un hijo general sin campos desconocidos', () => {
  assert.deepEqual(expandObservation(obs({ modifyDocuments: true, addDocuments: true, enableFields: true, editableFields: ['unknown'] }), 'g1'), [
    { typeId: 't1', text: 'Corregir el protocolo', groupId: 'g1' },
  ])
  assert.deepEqual(expandObservations([obs(), obs({ typeId: 't2' })]).map((child) => child.typeId), ['t1', 't2'])
  assert.deepEqual(expandObservations([]), [])
  assert.equal(addedDocumentSuffix('  autorización\t institucional '), '\n\nDOCUMENTO A AGREGAR: AUTORIZACIÓN INSTITUCIONAL')
  const longest = expandObservation(obs({ text: 'x'.repeat(1700), addDocuments: true, requestedDocuments: ['Á'.repeat(200)] }))[0]
  assert.equal(longest.text.length < 2000, true)
})

test('todas las hijas de una observación comparten el groupId recibido', () => {
  const children = expandObservation(obs({
    modifyDocuments: true, fileIds: ['f1', 'f2'],
    addDocuments: true, requestedDocuments: ['Consentimiento', 'Cronograma'],
  }), 'grupo-compartido')
  assert.equal(children.length, 4)
  assert.deepEqual(children.map((child) => child.groupId), Array(4).fill('grupo-compartido'))
})

test('expandObservations genera un groupId por observación aunque compartan key', () => {
  let calls = 0
  const children = expandObservations([
    obs({ modifyDocuments: true, fileIds: ['f1', 'f2'] }),
    obs({ addDocuments: true, requestedDocuments: ['Consentimiento', 'Cronograma'] }),
  ], () => ['g1', 'g2'][calls++])
  assert.equal(calls, 2)
  assert.deepEqual(children.map((child) => child.groupId), ['g1', 'g1', 'g2', 'g2'])
})

test('una observación con una sola hija también lleva groupId', () => {
  assert.deepEqual(expandObservation(obs(), 'g1'), [
    { typeId: 't1', text: 'Corregir el protocolo', groupId: 'g1' },
  ])
})

test('la expansión por defecto genera UUID para cada observación', () => {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu
  assert.match(expandObservation(obs())[0].groupId, uuid)
  const children = expandObservations([
    obs({ modifyDocuments: true, fileIds: ['f1', 'f2'] }), obs(),
  ])
  for (const child of children) assert.match(child.groupId, uuid)
  assert.equal(children[0].groupId, children[1].groupId)
  assert.notEqual(children[0].groupId, children[2].groupId)
})

test('agregar nombres normaliza y rechaza vacíos, largos, duplicados con tildes y más de diez', () => {
  assert.equal(normalizeRequestedName('  autorización \n de\t institución  '), 'AUTORIZACIÓN DE INSTITUCIÓN')
  assert.deepEqual(addRequestedName([], ' consentimiento  informado '), { list: ['CONSENTIMIENTO INFORMADO'], error: null })
  for (const name of ['', ' \t ', 'a'.repeat(201)]) {
    const result = addRequestedName([], name)
    assert.ok(result.error)
    assert.deepEqual(result.list, [])
  }
  assert.equal(addRequestedName([], 'a'.repeat(200)).error, null)
  const list = Object.freeze(['AUTORIZACIÓN INSTITUCIONAL'])
  for (const name of ['autorizacion institucional', ' AUTORIZACIO\u0301N   institucional ']) {
    assert.ok(addRequestedName(list, name).error)
    assert.deepEqual(addRequestedName(list, name).list, list)
  }
  const full = Array.from({ length: 10 }, (_, i) => `DOC ${i}`)
  assert.ok(addRequestedName(full, 'NUEVO').error)
  assert.deepEqual(addRequestedName(full, 'NUEVO').list, full)
  assert.equal(addRequestedName(full.slice(0, 9), 'NUEVO').list.length, 10)
})

test('renombrar y quitar son puros; renombrar permite el mismo nombre y valida duplicados', () => {
  const list = Object.freeze(['AUTORIZACIÓN', 'CRONOGRAMA'])
  assert.deepEqual(renameRequestedName(list, 0, ' autorizacion '), { list: ['AUTORIZACION', 'CRONOGRAMA'], error: null })
  assert.deepEqual(renameRequestedName(list, 1, ' instrumento  de datos '), { list: ['AUTORIZACIÓN', 'INSTRUMENTO DE DATOS'], error: null })
  for (const name of ['', '  ', 'x'.repeat(201), 'autorizacion']) {
    assert.ok(renameRequestedName(list, 1, name).error)
    assert.deepEqual(renameRequestedName(list, 1, name).list, list)
  }
  assert.equal(renameRequestedName(Array.from({ length: 10 }, (_, i) => `DOC ${i}`), 0, 'OTRO').error, null)
  assert.deepEqual(removeRequestedName(list, 0), { list: ['CRONOGRAMA'], error: null })
  assert.deepEqual(removeRequestedName(list, 1), { list: ['AUTORIZACIÓN'], error: null })
  for (const index of [-1, 2, 0.5, NaN]) {
    assert.ok(renameRequestedName(list, index, 'Otro').error)
    assert.ok(removeRequestedName(list, index).error)
    assert.deepEqual(removeRequestedName(list, index).list, list)
  }
})

test('issues en orden, texto límite y listas activas requeridas', () => {
  assert.deepEqual(observationIssues(newReviewObservation('')), ['TYPE', 'TEXT'])
  const invalid = obs({ typeId: ' ', text: ' ', modifyDocuments: true, addDocuments: true, enableFields: true })
  const issues = ['TYPE', 'TEXT', 'DOCUMENTS', 'REQUESTED', 'FIELDS']
  assert.deepEqual(observationIssues(invalid), issues)
  for (const issue of issues) assert.ok(observationIssueMessage(issue).length > 10)
  assert.deepEqual(observationIssues(obs()), [])
  assert.deepEqual(observationIssues(obs({ text: ' x'.trim().repeat(1701) })), ['TEXT'])
  assert.deepEqual(observationIssues(obs({ text: ` ${'x'.repeat(1700)} ` })), [])
  assert.deepEqual(observationIssues(obs({ enableFields: true, editableFields: ['unknown'] })), ['FIELDS'])
  assert.deepEqual(observationIssues(obs({ modifyDocuments: true, fileIds: ['f'], addDocuments: true, requestedDocuments: ['DOC'], enableFields: true, editableFields: ['title'] })), [])
})

test('issues básicos y de solicitudes son independientes y no modifican la observación', () => {
  const source = obs({ typeId: '', text: '', modifyDocuments: true, addDocuments: true, enableFields: true })
  const snapshot = structuredClone(source)
  assert.deepEqual(basicIssues(source), ['TYPE', 'TEXT'])
  assert.deepEqual(requestIssues(source), ['DOCUMENTS', 'REQUESTED', 'FIELDS'])
  assert.deepEqual([...basicIssues(source), ...requestIssues(source)], observationIssues(source))
  assert.deepEqual(source, snapshot)
  assert.deepEqual(basicIssues(obs({ modifyDocuments: true })), [])
  assert.deepEqual(requestIssues(obs({ text: '' })), [])
  assert.deepEqual(basicIssues(obs({ text: 'x'.repeat(1701) })), ['TEXT'])
  assert.deepEqual(requestIssues(obs({ enableFields: true, editableFields: ['unknown'] })), ['FIELDS'])
  assert.deepEqual(requestIssues(obs({ fileIds: ['f'], requestedDocuments: ['DOC'], editableFields: ['unknown'] })), [])
  assert.deepEqual(requestIssues(obs({ modifyDocuments: true, fileIds: ['f'], addDocuments: true, requestedDocuments: ['DOC'], enableFields: true, editableFields: ['title'] })), [])
})

test('validación informa lista vacía, primera observación inválida y límite expandido', () => {
  assert.ok(validateWizardObservations([]))
  assert.match(validateWizardObservations([obs(), obs({ text: '' }), obs({ typeId: '' })]), /Observación 2:/u)
  const twenty = obs({ modifyDocuments: true, fileIds: Array.from({ length: 20 }, (_, i) => `f${i}`) })
  assert.equal(validateWizardObservations([twenty]), null)
  const twentyOne = [twenty, obs()]
  assert.equal(expandedObservationCount(twentyOne), 21)
  assert.match(validateWizardObservations(twentyOne), /21.*20/u)
  assert.equal(validateWizardObservations([obs()]), null)
})

test('roles y comité dependen del cierre del CIC', () => {
  for (const closed of [false, true]) {
    assert.equal(canObserveProtocol(['SUPERADMIN'], closed), true)
    assert.equal(canObserveProtocol(['ADMIN'], closed), false)
    assert.equal(canObserveProtocol(['ADMIN', 'INVESTIGADOR'], closed), false)
    assert.equal(canObserveProtocol(['ADMIN', 'SUPERADMIN'], closed), true)
    assert.equal(canObserveProtocol(['ADMIN', 'CIC'], closed), !closed)
    assert.equal(canObserveProtocol(['ADMIN', 'CIEI'], closed), closed)
    assert.equal(canObserveProtocol(['INVESTIGADOR'], closed), false)
    assert.equal(canObserveProtocol([], closed), false)
    assert.equal(canObserveProtocol(['CIC'], closed), !closed)
    assert.equal(canObserveProtocol(['CIEI'], closed), closed)
    assert.equal(canObserveProtocol(['ADMIN', 'CIC', 'CIEI'], closed), true)
    assert.equal(reviewCommitteeFor(closed), closed ? 'CIEI' : 'CIC')
  }
})

test('cierre del CIC replica la cabecera para cada estado y dictamen', () => {
  for (const status of [undefined, null, 'CREATED', 'CIC_OBSERVED', 'CIC_CORRECTED', 'CIEI_OBSERVED', 'CIEI_CORRECTED', 'FINALIZED']) {
    for (const outcome of [undefined, null, 'OBSERVED', 'APPROVED', 'FINALIZED']) {
      assert.equal(isCicClosed(status, outcome), ['CIEI_OBSERVED', 'CIEI_CORRECTED', 'FINALIZED'].includes(status) || outcome === 'APPROVED')
    }
  }
})

test('resumen usa nombres legibles y respeta toggles', () => {
  const source = obs({ modifyDocuments: true, fileIds: ['f1', 'f1'], addDocuments: true, requestedDocuments: [' consentimiento '], enableFields: true, editableFields: ['title', 'unknown', 'title'] })
  const context = { documentLabel: (id) => id === 'f1' ? 'Protocolo (v2)' : 'No disponible' }
  assert.deepEqual(observationSummaryLines(source, context), [
    'Documento a modificar: Protocolo (v2)', 'Documento a agregar: CONSENTIMIENTO', 'Campo editable: Título del proyecto',
  ])
  assert.deepEqual(observationSummaryLines({ ...source, modifyDocuments: false, addDocuments: false, enableFields: false }, context), [])
})
