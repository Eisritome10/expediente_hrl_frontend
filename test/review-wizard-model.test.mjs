import test from 'node:test'
import assert from 'node:assert/strict'
import {
  REVIEW_TEXT_MAX_LENGTH, REVIEW_MAX_OBSERVATIONS, REQUESTED_DOCUMENT_MAX_LENGTH, REQUESTED_DOCUMENTS_MAX,
  newReviewObservation, normalizeRequestedName, addRequestedName, renameRequestedName, removeRequestedName,
  observationIssues, observationIssueMessage, expandObservation, expandObservations,
  expandedObservationCount, validateWizardObservations, canObserveProtocol, reviewCommitteeFor, isCicClosed,
  observationSummaryLines, basicIssues, requestIssues,
  requestedNameKey, blockedNameReason, blockedNameMessage, buildBlocklist, currentDocuments, pendingRequestedNames,
  repeatedRequestCandidate, EMPTY_BLOCKLIST, PROTOCOL_DOCUMENTS_MAX, requestedDocumentsCapacity, requestedDocumentsCapacityMessage,
  observeBlockMessage, OBSERVE_BLOCK_MESSAGE,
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
      { ...base, requiresNewDocument: true, requestedDocumentName: 'CONSENTIMIENTO INFORMADO' },
      { ...base, requiresNewDocument: true, requestedDocumentName: 'CRONOGRAMA' },
    )
    if (!expected.length) expected.push({ ...base })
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

test('addRequestedName respeta un máximo configurado', () => {
  const single = Object.freeze(['UNO'])
  assert.deepEqual(addRequestedName(single, 'DOS', 1), {
    list: single, error: 'Puedes solicitar como máximo 1 documento por observación.',
  })
  assert.deepEqual(addRequestedName([], ' dos ', 1), { list: ['DOS'], error: null })
  assert.equal(addRequestedName([], 'LIBRE', 1).list.length, 1)
  const full = Array.from({ length: 10 }, (_, i) => `DOC ${i}`)
  assert.equal(addRequestedName(full, 'NUEVO', 10).error, 'Puedes solicitar como máximo 10 documentos por observación.')
  assert.equal(addRequestedName(full.slice(0, 9), 'NUEVO', 10).error, null)
  assert.equal(addRequestedName([], 'x'.repeat(201), 1).error, `El nombre admite como máximo ${REQUESTED_DOCUMENT_MAX_LENGTH} caracteres.`)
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
  const issues = ['TYPE', 'TEXT', 'DOCUMENTS', 'REQUESTED']
  assert.deepEqual(observationIssues(invalid), issues)
  for (const issue of issues) assert.ok(observationIssueMessage(issue).length > 10)
  assert.deepEqual(observationIssues(obs()), [])
  assert.deepEqual(observationIssues(obs({ text: ' x'.trim().repeat(1701) })), ['TEXT'])
  assert.deepEqual(observationIssues(obs({ text: ` ${'x'.repeat(1700)} ` })), [])
  assert.deepEqual(observationIssues(obs({ enableFields: true, editableFields: ['unknown'] })), [])
  assert.deepEqual(observationIssues(obs({ modifyDocuments: true, fileIds: ['f'], addDocuments: true, requestedDocuments: ['DOC'], enableFields: true, editableFields: ['title'] })), [])
})

test('issues básicos y de solicitudes son independientes y no modifican la observación', () => {
  const source = obs({ typeId: '', text: '', modifyDocuments: true, addDocuments: true, enableFields: true })
  const snapshot = structuredClone(source)
  assert.deepEqual(basicIssues(source), ['TYPE', 'TEXT'])
  assert.deepEqual(requestIssues(source), ['DOCUMENTS', 'REQUESTED'])
  assert.deepEqual([...basicIssues(source), ...requestIssues(source)], observationIssues(source))
  assert.deepEqual(source, snapshot)
  assert.deepEqual(basicIssues(obs({ modifyDocuments: true })), [])
  assert.deepEqual(requestIssues(obs({ text: '' })), [])
  assert.deepEqual(basicIssues(obs({ text: 'x'.repeat(1701) })), ['TEXT'])
  assert.deepEqual(requestIssues(obs({ enableFields: true, editableFields: ['unknown'] })), [])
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
    'Documento a modificar: Protocolo (v2)', 'Documento a agregar: CONSENTIMIENTO',
  ])
  assert.deepEqual(observationSummaryLines({ ...source, modifyDocuments: false, addDocuments: false, enableFields: false }, context), [])
})

test('requestedNameKey delega en la clave compartida', () => {
  assert.equal(requestedNameKey(' autorización  institucional '), 'AUTORIZACION INSTITUCIONAL')
  assert.equal(requestedNameKey('AUTORIZACION INSTITUCIONAL'), 'AUTORIZACION INSTITUCIONAL')
})

test('blockedNameReason compara sin acentos ni espacios y da prioridad a EXISTS', () => {
  const blocklist = { existing: ['Consentimiento Informado'], pending: ['Cronograma'] }
  assert.equal(blockedNameReason('  consentimiento   informado ', blocklist), 'EXISTS')
  assert.equal(blockedNameReason('CRONOGRÁMA', blocklist), 'PENDING')
  assert.equal(blockedNameReason('Otro', blocklist), null)
  assert.equal(blockedNameReason('consentimiento informado', { existing: ['CONSENTIMIENTO INFORMADO'], pending: ['CONSENTIMIENTO INFORMADO'] }), 'EXISTS')
  assert.equal(blockedNameReason('', blocklist), null)
})

test('blockedNameMessage usa los textos exactos y normaliza el nombre', () => {
  assert.equal(blockedNameMessage('EXISTS', ' autorización  institucional '),
    '«AUTORIZACIÓN INSTITUCIONAL» ya existe como documento vigente del protocolo. Pídelo en «Modificar documentos existentes» en lugar de agregarlo.')
  assert.equal(blockedNameMessage('PENDING', 'cronograma'),
    '«CRONOGRAMA» ya está pedido en otra observación pendiente.')
})

test('buildBlocklist descarta vacíos y excluye observaciones propias', () => {
  const pending = [
    { observationId: 'a', name: 'UNO' },
    { observationId: 'b', name: 'DOS' },
    { observationId: 'c', name: 'TRES' },
  ]
  assert.deepEqual(buildBlocklist(['VIGENTE', null, undefined, ''], pending), {
    existing: ['VIGENTE'],
    pending: ['UNO', 'DOS', 'TRES'],
  })
  assert.deepEqual(buildBlocklist(['VIGENTE'], pending, ['a', 'c']), {
    existing: ['VIGENTE'],
    pending: ['DOS'],
  })
  assert.deepEqual(buildBlocklist([], [], []), EMPTY_BLOCKLIST)
})

test('currentDocuments devuelve nombre y tipo de los adjuntos vigentes y los nombres declarados', () => {
  const files = [
    { kind: 'ATTACHMENT', documentName: 'Consentimiento', documentType: 'CONSENTIMIENTO INFORMADO', current: true },
    { kind: 'ATTACHMENT', documentName: 'Reemplazado', documentType: null, current: false },
    { kind: 'ATTACHMENT', documentName: null, documentType: 'SIN NOMBRE', current: true },
    { kind: 'PROTOCOL', documentName: 'Protocolo', documentType: null, current: true },
  ]
  assert.deepEqual(currentDocuments(files, ['Institución', ' ']), [
    { name: 'Consentimiento', type: 'CONSENTIMIENTO INFORMADO' },
    { name: 'Institución' },
  ])
  assert.deepEqual(currentDocuments(files), [{ name: 'Consentimiento', type: 'CONSENTIMIENTO INFORMADO' }])
  assert.deepEqual(currentDocuments([], ['A', 'B']), [{ name: 'A' }, { name: 'B' }])
})

test('repeatedRequestCandidate distingue un archivo vigente de un pedido pendiente', () => {
  const existing = [{ name: 'Consentimiento Informado', type: 'CONSENTIMIENTO INFORMADO' }]
  assert.deepEqual(repeatedRequestCandidate('consentimiento informado', existing, []), {
    label: 'Consentimiento Informado', source: 'file',
  })
  // Coincide también por el tipo del documento vigente.
  assert.deepEqual(repeatedRequestCandidate('CONSENTIMIENTO INFORMADO', existing, []), {
    label: 'Consentimiento Informado', source: 'file',
  })
  assert.deepEqual(repeatedRequestCandidate('ANEXO', existing, ['anexo']), { label: 'anexo', source: 'request' })
  assert.equal(repeatedRequestCandidate('Libre', existing, ['ANEXO']), null)
  // El archivo vigente tiene prioridad sobre un pedido pendiente con el mismo nombre.
  assert.deepEqual(repeatedRequestCandidate('Consentimiento Informado', existing, ['Consentimiento Informado']), {
    label: 'Consentimiento Informado', source: 'file',
  })
})

test('un nombre repetido se puede pedir: solo se confirma antes de agregarlo', () => {
  const existing = [{ name: 'Consentimiento Informado' }]
  const repeated = repeatedRequestCandidate('Consentimiento Informado', existing, [])
  assert.deepEqual(repeated, { label: 'Consentimiento Informado', source: 'file' })
  // Tras confirmar en el diálogo, agregar el nombre no tiene error.
  assert.deepEqual(addRequestedName(['OTRO'], 'Consentimiento Informado'), {
    list: ['OTRO', 'CONSENTIMIENTO INFORMADO'], error: null,
  })
})

test('currentDocuments alimenta la detección de repetidos con lo declarado en attachedDocuments', () => {
  const existing = currentDocuments([], ['PROTOCOLO'])
  assert.deepEqual(repeatedRequestCandidate('protocolo', existing, []), { label: 'PROTOCOLO', source: 'file' })
})

test('pendingRequestedNames usa el campo, cae al sufijo del texto y descarta inválidas', () => {
  const reviews = [{
    observations: [
      { id: 'o1', resolvedAt: null, requiresNewDocument: true, requestedDocumentName: 'CONSENTIMIENTO', text: 'x' },
      { id: 'o2', resolvedAt: null, requiresNewDocument: true, requestedDocumentName: null, text: 'x\n\nDOCUMENTO A AGREGAR: Cronograma' },
      { id: 'o3', resolvedAt: '2026-01-01', requiresNewDocument: true, requestedDocumentName: 'RESUELTA', text: 'x' },
      { id: null, resolvedAt: null, requiresNewDocument: true, requestedDocumentName: 'SIN ID', text: 'x' },
      { id: 'o4', resolvedAt: null, requiresNewDocument: false, requestedDocumentName: 'NO PEDIDA', text: 'x' },
      { id: 'o5', resolvedAt: null, requiresNewDocument: true, requestedDocumentName: '   ', text: 'sin sufijo' },
    ],
  }]
  assert.deepEqual(pendingRequestedNames(reviews), [
    { observationId: 'o1', name: 'CONSENTIMIENTO' },
    { observationId: 'o2', name: 'Cronograma' },
  ])
  assert.deepEqual(pendingRequestedNames([]), [])
})

test('addRequestedName y renameRequestedName no bloquean nombres vigentes ni pendientes', () => {
  const existing = [{ name: 'Consentimiento Informado' }]
  const repeated = repeatedRequestCandidate('CONSENTIMIENTO INFORMADO', existing, ['CRONOGRAMA'])
  // El diálogo se ocupa de confirmar; la lista de nombres no rechaza el repetido.
  assert.deepEqual(repeated, { label: 'Consentimiento Informado', source: 'file' })
  assert.deepEqual(addRequestedName(['OTRO'], 'consentimiento informado'), {
    list: ['OTRO', 'CONSENTIMIENTO INFORMADO'], error: null,
  })
  assert.deepEqual(addRequestedName(['OTRO'], 'cronograma'), { list: ['OTRO', 'CRONOGRAMA'], error: null })
  assert.deepEqual(renameRequestedName(['CRONOGRAMA'], 0, 'Consentimiento Informado'), {
    list: ['CONSENTIMIENTO INFORMADO'], error: null,
  })
})

test('los errores previos siguen ganando sobre la confirmación', () => {
  assert.equal(addRequestedName([], '').error, 'Ingresa el nombre del documento.')
  assert.equal(addRequestedName([], 'x'.repeat(201)).error, `El nombre admite como máximo ${REQUESTED_DOCUMENT_MAX_LENGTH} caracteres.`)
  assert.equal(addRequestedName(['CONSENTIMIENTO INFORMADO'], 'consentimiento informado').error, 'Ya solicitaste un documento con ese nombre.')
})

test('sin blocklist un nombre vigente o pendiente no agrega el problema BLOCKED', () => {
  const blocked = obs({ addDocuments: true, requestedDocuments: ['Consentimiento informado'] })
  assert.deepEqual(observationIssues(blocked), [])
  assert.deepEqual(requestIssues(blocked), [])
  assert.deepEqual(basicIssues(blocked), [])
  assert.equal(validateWizardObservations([blocked]), null)
  assert.deepEqual(observationIssues(obs({ addDocuments: true, requestedDocuments: ['Libre'] })), [])
})

test('BLOCKED aparece en issues de solicitudes y en la validación del asistente', () => {
  const blocklist = { existing: ['CONSENTIMIENTO INFORMADO'], pending: [] }
  const blocked = obs({ addDocuments: true, requestedDocuments: ['Consentimiento informado'] })
  assert.deepEqual(observationIssues(blocked, blocklist), ['BLOCKED'])
  assert.deepEqual(requestIssues(blocked, blocklist), ['BLOCKED'])
  assert.deepEqual(basicIssues(blocked), [])
  assert.equal(observationIssueMessage('BLOCKED'), 'Quita o reemplaza los documentos solicitados que ya existen o que ya fueron pedidos.')
  assert.equal(validateWizardObservations([blocked], blocklist),
    'Observación 1: Quita o reemplaza los documentos solicitados que ya existen o que ya fueron pedidos.')
  assert.equal(validateWizardObservations([blocked]), null)
  assert.deepEqual(observationIssues(obs({ addDocuments: true, requestedDocuments: ['Libre'] }), blocklist), [])
})

test('expandObservation agrega requestedDocumentName normalizado sin sufijo en el texto', () => {
  const children = expandObservation(obs({ addDocuments: true, requestedDocuments: ['  autorización\t institucional '] }), 'g1')
  assert.deepEqual(children, [{
    typeId: 't1',
    text: 'Corregir el protocolo',
    groupId: 'g1',
    requiresNewDocument: true,
    requestedDocumentName: 'AUTORIZACIÓN INSTITUCIONAL',
  }])
})

test('requestedDocumentsCapacity cuenta vigentes, pendientes y nuevos con tope de 10', () => {
  assert.equal(PROTOCOL_DOCUMENTS_MAX, 10)
  assert.deepEqual(requestedDocumentsCapacity({ existing: 3, pending: 2, requested: 5 }), {
    used: 10, max: 10, remaining: 0, exceeds: false,
  })
  assert.deepEqual(requestedDocumentsCapacity({ existing: 3, pending: 2, requested: 6 }), {
    used: 11, max: 10, remaining: -1, exceeds: true,
  })
  assert.deepEqual(requestedDocumentsCapacity({ existing: 0, pending: 0, requested: 0 }), {
    used: 0, max: 10, remaining: 10, exceeds: false,
  })
  assert.match(requestedDocumentsCapacityMessage({ used: 7, max: 10, remaining: 3, exceeds: false }), /7 de 10/)
  assert.match(requestedDocumentsCapacityMessage({ used: 11, max: 10, remaining: -1, exceeds: true }), /No puedes superar 10|superan el máximo de 10|Hay 11/)
})

test('observeBlockMessage devuelve el motivo exacto con observaciones sin resolver', () => {
  assert.equal(OBSERVE_BLOCK_MESSAGE, 'No puedes registrar un nuevo dictamen observado mientras haya observaciones sin resolver. Edita el dictamen o evalúa la subsanación pendiente.')
  assert.equal(observeBlockMessage([{ observations: [{ resolvedAt: null }, { resolvedAt: '2026-01-02T10:00:00.000Z' }] }]), OBSERVE_BLOCK_MESSAGE)
  assert.equal(observeBlockMessage([
    { observations: [{ resolvedAt: '2026-01-02T10:00:00.000Z' }] },
    { observations: [{ resolvedAt: null }] },
  ]), OBSERVE_BLOCK_MESSAGE)
})

test('observeBlockMessage no bloquea con todo resuelto ni con dictámenes vacíos', () => {
  assert.equal(observeBlockMessage([{ observations: [{ resolvedAt: '2026-01-02T10:00:00.000Z' }] }]), null)
  assert.equal(observeBlockMessage([]), null)
  assert.equal(observeBlockMessage([{ observations: [] }]), null)
  assert.equal(observeBlockMessage([{ observations: [] }, { observations: [{ resolvedAt: '2026-01-02T10:00:00.000Z' }] }]), null)
})



