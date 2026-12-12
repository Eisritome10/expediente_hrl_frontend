import test from 'node:test'
import assert from 'node:assert/strict'
import {
  countWizardGroups,
  groupWizardObservations,
  isGeneralObservation,
  observationTasks,
  proposedDocumentName,
  replaceLegacyAddRequests,
  requestedDocumentName,
  requiredFileCount,
  summarizeTasks,
  wizardChangeSections,
  wizardDocumentSlots,
  wizardObservationsFromReviews,
} from '../src/features/protocolos/components/correction-wizard-tasks.ts'

const DOCUMENT = {
  fileId: 'f1',
  documentId: 'd1',
  kind: 'ATTACHMENT',
  documentName: 'Consentimiento',
  version: 1,
  superseded: false,
}

test('el wizard conserva el status real de cada hija', () => {
  const statuses = ['CREATED', 'REJECTED', 'PENDING_VERIFICATION', 'CORRECTED']
  const observations = statuses.map((status) => ({ ...obs(), id: status, status, resolvedAt: null, type: null, text: 'Grupo', groupId: 'g' }))
  const result = wizardObservationsFromReviews([{ id: 'r', committee: 'CIC', observations }], new Set(statuses))
  assert.deepEqual(result.map((o) => o.status), statuses)
  assert.deepEqual(groupWizardObservations(result)[0].observations.map((o) => o.status), statuses)
})

test('requiredFileCount cuenta solo reemplazos y altas, incluso cuando supera 11', () => {
  assert.equal(requiredFileCount([]), 0)
  assert.equal(requiredFileCount(observationTasks(obs())), 0)
  assert.equal(requiredFileCount(observationTasks(obs({ editableFields: ['title'] }))), 0)
  const tasks = observationTasks(obs({ document: DOCUMENT, requiresNewDocument: true }))
  assert.equal(requiredFileCount(tasks), 2)
  assert.equal(requiredFileCount(Array.from({ length: 6 }, () => tasks).flat()), 12)
  assert.equal(requiredFileCount([
    { kind: 'REPLACE', targetFileId: 'f1' },
    { kind: 'REPLACE', targetFileId: 'f1' },
    { kind: 'REPLACE', targetFileId: 'f2' },
    { kind: 'ADD' }, { kind: 'ADD' },
  ]), 4)
})

test('el nombre propuesto y la tarea usan el pedido del comité, sin inventar nombres', () => {
  const request = obs({ requiresNewDocument: true, text: 'Adjuntar\n\nDOCUMENTO A AGREGAR: Consentimiento informado  ' })
  assert.equal(requestedDocumentName(request), 'Consentimiento informado')
  assert.deepEqual(observationTasks(request), [{ kind: 'ADD', label: 'Agregar «Consentimiento informado»' }])
  assert.equal(proposedDocumentName([request], []), 'Consentimiento informado')
  assert.equal(requestedDocumentName(obs({ text: request.text })), null)
  for (const text of [undefined, 'Sin nombre', 'Texto\n\nDOCUMENTO A AGREGAR:   ']) {
    assert.equal(requestedDocumentName({ requiresNewDocument: true, text }), null)
    assert.equal(proposedDocumentName([{ requiresNewDocument: true, text }], []), null)
  }
})

test('el nombre propuesto omite pedidos ocupados y conserva el pedido ya elegido', () => {
  const requests = ['Consentimiento', 'Ficha', 'Cuestionario'].map((name) => ({
    requiresNewDocument: true, text: `Corregir\n\nDOCUMENTO A AGREGAR: ${name}`,
  }))
  assert.equal(proposedDocumentName(requests, [' consentimiento ']), 'Ficha')
  assert.equal(proposedDocumentName(requests, [], ' cuestionario '), 'Cuestionario')
  assert.equal(proposedDocumentName(requests, ['Consentimiento', 'FICHA', 'Cuestionario']), null)
  assert.equal(proposedDocumentName([], []), null)
})

function obs(overrides = {}) {
  return { editableFields: [], requiresNewDocument: false, document: null, ...overrides }
}

test('wizardObservationsFromReviews filtra por correctableIds y descarta id null y resueltas', () => {
  const reviews = [
    {
      id: 'r1',
      committee: 'CIC',
      observations: [
        obs({ id: 'o1', text: 'Uno', resolvedAt: null, type: { name: 'Formato' } }),
        obs({ id: null, text: 'Sin id', resolvedAt: null, type: null }),
        obs({
          id: 'o2',
          text: 'Resuelta',
          resolvedAt: '2026-02-01T00:00:00.000Z',
          type: { name: 'Ética' },
        }),
        obs({ id: 'o3', text: 'No corregible', resolvedAt: null, type: { name: 'Ética' } }),
      ],
    },
    {
      id: 'r2',
      committee: 'CEI',
      observations: [
        obs({ id: 'o4', text: 'Cuatro', resolvedAt: null, type: null }),
        obs({ id: 'o5', text: 'Cinco', resolvedAt: null, type: { name: 'Metodología' } }),
      ],
    },
  ]

  const result = wizardObservationsFromReviews(reviews, new Set(['o1', 'o2', 'o4', 'o5']))

  assert.deepEqual(result.map((observation) => observation.id), ['o1', 'o4', 'o5'])
})

test('wizardObservationsFromReviews mapea committee, reviewId, typeName e ignora editableFields', () => {
  const editableFields = ['title']
  const reviews = [
    {
      id: 'r1',
      committee: 'CIC',
      observations: [
        obs({ id: 'o1', groupId: 'g1', text: 'Uno', resolvedAt: null, type: { name: 'Formato' }, editableFields }),
      ],
    },
    {
      id: 'r2',
      committee: 'CEI',
      observations: [obs({ id: 'o2', text: 'Dos', resolvedAt: null, type: null })],
    },
  ]

  const result = wizardObservationsFromReviews(reviews, new Set(['o1', 'o2']))

  assert.deepEqual(result, [
    {
      id: 'o1',
      groupId: 'g1',
      text: 'Uno',
      committee: 'CIC',
      reviewId: 'r1',
      typeName: 'Formato',
      editableFields: [],
      requiresNewDocument: false,
      document: null,
    },
    {
      id: 'o2',
      groupId: null,
      text: 'Dos',
      committee: 'CEI',
      reviewId: 'r2',
      typeName: null,
      editableFields: [],
      requiresNewDocument: false,
      document: null,
    },
  ])
  assert.notEqual(result[0].editableFields, editableFields)
})

function wizardObs(overrides = {}) {
  return obs({ id: 'o1', groupId: null, reviewId: 'r1', committee: 'CIC', typeName: 'Formato', text: 'Corregir', ...overrides })
}

test('groupWizardObservations fusiona tres hijas con campos, reemplazo y documento nuevo', () => {
  const observations = [
    wizardObs({ groupId: 'g1', editableFields: ['studyDesign', 'title', 'desconocido'] }),
    wizardObs({ id: 'o2', groupId: 'g1', document: DOCUMENT, editableFields: ['title'] }),
    wizardObs({ id: 'o3', groupId: 'g1', requiresNewDocument: true, text: 'Corregir\n\nDOCUMENTO A AGREGAR: Anexo' }),
  ]
  const before = structuredClone(observations)

  assert.deepEqual(groupWizardObservations(observations), [{
    id: 'o1', memberIds: ['o1', 'o2', 'o3'], observations,
    committee: 'CIC', reviewId: 'r1', typeName: 'Formato', text: 'Corregir',
    editableFields: [],
    replaceDocuments: [{ fileId: 'f1', name: 'Consentimiento', version: 1, superseded: false }],
    addDocuments: ['Anexo'], general: false,
  }])
  assert.deepEqual(observations, before)
  assert.equal(countWizardGroups(observations), 1)
})

test('groupWizardObservations separa hijas sin groupId y respeta dictámenes y orden global', () => {
  const observations = [
    wizardObs({ groupId: 'g1' }),
    wizardObs({ id: 'o2', groupId: 'g1', reviewId: 'r2', committee: 'CIEI' }),
    wizardObs({ id: 'o3' }),
    wizardObs({ id: 'o4', groupId: 'g1' }),
    wizardObs({ id: 'o5' }),
  ]
  const groups = groupWizardObservations(observations)

  assert.deepEqual(groups.map((group) => group.memberIds), [['o1', 'o4'], ['o2'], ['o3'], ['o5']])
  assert.deepEqual(groups.map((group) => [group.reviewId, group.committee]), [
    ['r1', 'CIC'], ['r2', 'CIEI'], ['r1', 'CIC'], ['r1', 'CIC'],
  ])
  assert.equal(countWizardGroups(observations), 4)
  assert.equal(countWizardGroups([]), 0)
  assert.deepEqual(groupWizardObservations([]), [])
})

test('groupWizardObservations es general si ninguna hija pide documentos', () => {
  const general = wizardObs({ groupId: 'g1', editableFields: ['desconocido'] })
  assert.equal(groupWizardObservations([general, wizardObs({ id: 'o2', groupId: 'g1' })])[0].general, true)
  for (const request of [{ document: DOCUMENT }, { requiresNewDocument: true }]) {
    assert.equal(groupWizardObservations([general, wizardObs({ id: 'o2', groupId: 'g1', ...request })])[0].general, false)
  }
})

test('wizardChangeSections usa orden fijo, etiquetas individuales canónicas y versiones', () => {
  assert.deepEqual(wizardChangeSections({
    editableFields: ['studyDesign', 'desconocido', 'title', 'title'],
    replaceDocuments: [{ fileId: 'f1', name: 'Consentimiento', version: 2, superseded: false }],
    addDocuments: ['Anexo', 'Ficha'], general: false,
  }), [
    { kind: 'REPLACE', title: 'Archivos a corregir', items: ['Consentimiento (v2)'] },
    { kind: 'ADD', title: 'Archivos a agregar', items: ['Anexo', 'Ficha'] },
  ])
})

test('wizardChangeSections omite secciones vacías y ofrece respuesta general sin pedidos', () => {
  const empty = { editableFields: [], replaceDocuments: [], addDocuments: [], general: true }
  assert.deepEqual(wizardChangeSections(empty), [
    { kind: 'GENERAL', title: 'Observación general', items: ['Observación general: responde con el detalle de la corrección.'] },
  ])
  const requests = [
    { editableFields: ['title'] },
    { replaceDocuments: [{ name: 'Protocolo', version: 1 }] },
    { addDocuments: ['Anexo'] },
  ]
  requests.forEach((request, index) => {
    const sections = wizardChangeSections({ ...empty, ...request, general: false })
    assert.equal(sections.length, 1)
    assert.equal(sections[0].kind, ['GENERAL', 'REPLACE', 'ADD'][index])
    assert.ok(sections[0].items.length > 0)
  })
})

test('wizardObservationsFromReviews preserva el orden de dictámenes y observaciones', () => {
  const reviews = [
    {
      id: 'r2',
      committee: 'CEI',
      observations: [
        obs({ id: 'o3', text: 'Tres', resolvedAt: null, type: null }),
        obs({ id: 'o4', text: 'Cuatro', resolvedAt: null, type: null }),
      ],
    },
    {
      id: 'r1',
      committee: 'CIC',
      observations: [obs({ id: 'o1', text: 'Uno', resolvedAt: null, type: null })],
    },
  ]

  const result = wizardObservationsFromReviews(reviews, new Set(['o1', 'o3', 'o4']))

  assert.deepEqual(
    result.map((observation) => observation.id),
    ['o3', 'o4', 'o1'],
  )
  assert.deepEqual(
    result.map((observation) => observation.reviewId),
    ['r2', 'r2', 'r1'],
  )
})

test('isGeneralObservation es true sin campos, documento ni requiresNewDocument', () => {
  assert.equal(isGeneralObservation(obs()), true)
})

test('isGeneralObservation ignora campos antiguos', () => {
  assert.equal(isGeneralObservation(obs({ editableFields: ['title'] })), true)
})

test('isGeneralObservation es false con document', () => {
  assert.equal(isGeneralObservation(obs({ document: DOCUMENT })), false)
})

test('isGeneralObservation es false con requiresNewDocument', () => {
  assert.equal(isGeneralObservation(obs({ requiresNewDocument: true })), false)
})

test('isGeneralObservation es true si editableFields solo contiene claves desconocidas', () => {
  assert.equal(isGeneralObservation(obs({ editableFields: ['desconocido'] })), true)
})

test('observationTasks ignora title y studyDesign antiguos', () => {
  assert.deepEqual(observationTasks(obs({ editableFields: ['title', 'studyDesign'] })), [
    { kind: 'GENERAL', label: 'Observación general: responde con el detalle de la corrección.' },
  ])
})

test('observationTasks REPLACE usa «Protocolo» cuando documentName es null', () => {
  assert.deepEqual(
    observationTasks(obs({ document: { ...DOCUMENT, documentName: null } })),
    [{ kind: 'REPLACE', label: 'Reemplazar «Protocolo»' }],
  )
})

test('observationTasks REPLACE usa el documentName del documento', () => {
  assert.deepEqual(observationTasks(obs({ document: DOCUMENT })), [
    { kind: 'REPLACE', label: 'Reemplazar «Consentimiento»' },
  ])
})

test('observationTasks ADD agrega un documento nuevo', () => {
  assert.deepEqual(observationTasks(obs({ requiresNewDocument: true })), [
    { kind: 'ADD', label: 'Agregar un documento nuevo' },
  ])
})

test('observationTasks combina REPLACE y ADD e ignora DATA', () => {
  assert.deepEqual(
    observationTasks(obs({ editableFields: ['title'], document: DOCUMENT, requiresNewDocument: true })),
    [
      { kind: 'REPLACE', label: 'Reemplazar «Consentimiento»' },
      { kind: 'ADD', label: 'Agregar un documento nuevo' },
    ],
  )
})

test('observationTasks GENERAL es la única tarea cuando no hay nada que corregir', () => {
  assert.deepEqual(observationTasks(obs()), [
    { kind: 'GENERAL', label: 'Observación general: responde con el detalle de la corrección.' },
  ])
})

test('summarizeTasks devuelve todo 0 para una lista vacía', () => {
  assert.deepEqual(summarizeTasks([]), {
    data: 0,
    replace: 0,
    add: 0,
    general: 0,
    total: 0,
  })
})

test('summarizeTasks cuenta cada tipo y total es la suma', () => {
  const observations = [
    obs({ editableFields: ['title'] }),
    obs({ editableFields: ['title', 'studyDesign'], document: DOCUMENT }),
    obs({ document: { ...DOCUMENT, documentName: null } }),
    obs({ requiresNewDocument: true }),
    obs(),
  ]

  assert.deepEqual(summarizeTasks(observations), {
    data: 0,
    replace: 2,
    add: 1,
    general: 2,
    total: 5,
  })
})

test('las ranuras coinciden con los documentos agrupados y conservan el original obsoleto', () => {
  const observations = [
    { ...obs(), id: 'o1', groupId: 'g', reviewId: 'r', text: 'Corregir', document: DOCUMENT },
    { ...obs(), id: 'o2', groupId: 'g', reviewId: 'r', text: 'Corregir', document: { ...DOCUMENT, fileId: 'f2', version: 3, superseded: true } },
    ...['Consentimiento', 'Ficha'].map((name, index) => ({ ...obs(), id: `a${index}`, groupId: 'g', reviewId: 'r', requiresNewDocument: true, text: `Corregir\n\nDOCUMENTO A AGREGAR: ${name}` })),
  ]
  const groups = groupWizardObservations(observations)
  const slots = wizardDocumentSlots(groups, [])
  assert.equal(slots.replace.length, groups[0].replaceDocuments.length)
  assert.equal(slots.replace.length, 2)
  assert.equal(slots.add.length, groups[0].addDocuments.length)
  assert.equal(slots.add.length, 2)
  assert.equal(new Set([...slots.replace, ...slots.add].map((slot) => slot.key)).size, 4)
  assert.deepEqual(slots.replace[1].document, { fileId: 'f2', name: 'Consentimiento', version: 3, superseded: true })
  assert.ok([...slots.replace, ...slots.add].every((slot) => slot.file === null))
})

test('cada archivo ocupa una sola ranura y los nombres explícitos tienen prioridad', () => {
  const groups = [{ id: 'g', replaceDocuments: [{ fileId: 'f1', name: 'Protocolo', version: 1, superseded: false }], addDocuments: ['Documento nuevo', 'Ficha'] }]
  const files = [
    { id: 'a1', action: 'ADD', targetFileId: null, documentName: ' ficha ' },
    { id: 'a2', action: 'ADD', targetFileId: null, documentName: 'Cuestionario' },
    { id: 'r1', action: 'REPLACE', targetFileId: 'f1', documentName: null },
    { id: 'extra', action: 'ADD', targetFileId: null, documentName: 'Extra' },
  ]
  const slots = wizardDocumentSlots(groups, files)
  assert.equal(slots.replace[0].file.id, 'r1')
  assert.equal(slots.add[0].file.id, 'a2')
  assert.equal(slots.add[1].file.id, 'a1')
  assert.deepEqual(slots.unassigned.map((file) => file.id), ['extra'])
  assert.equal(slots.add.length, 2)
})

test('un archivo legado con nombre distinto no cubre un pedido explícito', () => {
  const slots = wizardDocumentSlots([{ id: 'g', replaceDocuments: [], addDocuments: ['Ficha'] }], [
    { id: 'a1', action: 'ADD', targetFileId: null, documentName: 'Otro' },
  ])
  assert.equal(slots.add[0].file, null)
  assert.equal(slots.unassigned.length, 1)
})

test('el grupo mixto conserva las dos hijas, sus tareas y las ranuras de ambos documentos', () => {
  const observations = [
    { ...obs(), id: 'replace', groupId: 'g', reviewId: 'r', text: 'Corregir', document: DOCUMENT },
    { ...obs(), id: 'add', groupId: 'g', reviewId: 'r', text: 'Corregir\n\nDOCUMENTO A AGREGAR: CONSENTIMIENTO INFORMADO', requiresNewDocument: true },
  ]
  const groups = groupWizardObservations(observations)
  assert.equal(groups.length, 1)
  assert.deepEqual(groups[0].memberIds, ['replace', 'add'])
  assert.deepEqual(wizardChangeSections(groups[0]).map((section) => section.kind), ['REPLACE', 'ADD'])
  const files = [
    { id: 'replacement', action: 'REPLACE', targetFileId: DOCUMENT.fileId, documentName: null },
    { id: 'new', action: 'ADD', targetFileId: null, documentName: 'CONSENTIMIENTO INFORMADO' },
  ]
  const slots = wizardDocumentSlots(groups, files)
  assert.equal(slots.replace[0].file.id, 'replacement')
  assert.equal(slots.add[0].file.id, 'new')
  assert.deepEqual(slots.unassigned, [])
  const single = groupWizardObservations(observations.slice(0, 1))
  assert.deepEqual(single[0].memberIds, ['replace'])
  assert.equal(wizardDocumentSlots(single, []).replace.length, 1)
  assert.equal(wizardDocumentSlots(single, []).add.length, 0)
  assert.equal(groupWizardObservations([...observations, { ...observations[0], id: 'other', reviewId: 'r2' }]).length, 2)
})

test('requestedDocumentName prioriza el nombre explícito y exige requiresNewDocument', () => {
  assert.equal(requestedDocumentName({
    requiresNewDocument: true, requestedDocumentName: '  Ficha  ', text: `X${'\n\n'}DOCUMENTO A AGREGAR: Otra`,
  }), 'Ficha')
  assert.equal(requestedDocumentName({
    requiresNewDocument: true, requestedDocumentName: '   ', text: `X${'\n\n'}DOCUMENTO A AGREGAR: Otra`,
  }), 'Otra')
  assert.equal(requestedDocumentName({ requiresNewDocument: true, requestedDocumentName: 'Ficha' }), 'Ficha')
  assert.equal(requestedDocumentName({
    requestedDocumentName: 'Ficha', text: `X${'\n\n'}DOCUMENTO A AGREGAR: Otra`,
  }), null)
  assert.equal(requestedDocumentName({ requiresNewDocument: false, requestedDocumentName: 'Ficha' }), null)
  assert.equal(requestedDocumentName({ requiresNewDocument: true }), null)
})

test('wizardObservationsFromReviews propaga requestedDocumentName solo cuando viene definido', () => {
  const reviews = [{
    id: 'r',
    committee: 'CIC',
    observations: [
      obs({ id: 'o1', resolvedAt: null, type: null, requiresNewDocument: true, requestedDocumentName: 'Ficha' }),
      obs({ id: 'o2', resolvedAt: null, type: null }),
    ],
  }]
  const [first, second] = wizardObservationsFromReviews(reviews, new Set(['o1', 'o2']))
  assert.equal(first.requestedDocumentName, 'Ficha')
  assert.equal('requestedDocumentName' in second, false)
})

test('replaceLegacyAddRequests convierte el alta antigua en reemplazo del adjunto vigente', () => {
  const add = wizardObs({
    id: 'add', groupId: 'g1', requiresNewDocument: true,
    text: 'Corregir\n\nDOCUMENTO A AGREGAR: Consentimiento Informado',
  })
  const untouched = wizardObs({ id: 'other', groupId: 'g1', text: 'Otra' })
  const files = [{
    id: 'f9', kind: 'ATTACHMENT', documentName: '  consentimiento   informádo ',
    documentId: 'd9', version: 3, current: true,
  }]
  const result = replaceLegacyAddRequests([add, untouched], files)
  assert.equal(result.length, 2)
  assert.equal(result[0].requiresNewDocument, false)
  assert.deepEqual(result[0].document, {
    fileId: 'f9', documentId: 'd9', kind: 'ATTACHMENT',
    documentName: '  consentimiento   informádo ', version: 3, superseded: false,
  })
  assert.equal(result[1], untouched)
})

test('replaceLegacyAddRequests no convierte sin adjunto vigente, coincidencia o documento previo', () => {
  const add = () => wizardObs({
    id: 'add', requiresNewDocument: true, text: 'Corregir\n\nDOCUMENTO A AGREGAR: Consentimiento',
  })
  const file = { id: 'f1', kind: 'ATTACHMENT', documentName: 'Consentimiento', documentId: 'd1', version: 1, current: true }
  const cases = [
    [add(), [{ ...file, kind: 'PROTOCOL' }]],
    [add(), [{ ...file, current: false }]],
    [add(), [{ ...file, documentName: 'Otro' }]],
    [add(), [{ ...file, documentName: null }]],
    [add(), []],
    [wizardObs({ id: 'add', requiresNewDocument: true, document: DOCUMENT, text: 'Corregir' }), [file]],
  ]
  for (const [observation, files] of cases) {
    const [result] = replaceLegacyAddRequests([observation], files)
    assert.equal(result, observation)
    assert.equal(result.requiresNewDocument, true)
  }
})

test('un alta antigua convertida pasa a «Archivos a corregir» y ocupa la ranura de reemplazo', () => {
  const observations = [wizardObs({
    id: 'add', groupId: 'g1', requiresNewDocument: true,
    text: 'Corregir\n\nDOCUMENTO A AGREGAR: Consentimiento',
  })]
  const files = [{
    id: 'f1', kind: 'ATTACHMENT', documentName: 'CONSENTIMIENTO',
    documentId: 'd1', version: 2, current: true,
  }]
  const groups = groupWizardObservations(replaceLegacyAddRequests(observations, files))
  assert.equal(groups.length, 1)
  assert.deepEqual(groups[0].addDocuments, [])
  assert.deepEqual(groups[0].replaceDocuments, [
    { fileId: 'f1', name: 'CONSENTIMIENTO', version: 2, superseded: false },
  ])
  assert.deepEqual(wizardChangeSections(groups[0]).map((section) => section.kind), ['REPLACE'])
  const slots = wizardDocumentSlots(groups, [
    { id: 'r1', action: 'REPLACE', targetFileId: 'f1', documentName: null },
  ])
  assert.equal(slots.replace[0].file.id, 'r1')
  assert.equal(slots.add.length, 0)
  assert.deepEqual(slots.unassigned, [])
})
