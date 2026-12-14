import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyUrlObservation,
  buildDraftPayload,
  correctionDetailForSubmit,
  dataChangeRows,
  draftFileTitle,
  draftFilesToEntries,
  payloadsEqual,
  restoreDraftState,
  staleDraftFileIds,
  uncoveredDocumentTasks,
} from '../src/features/protocolos/components/correction-wizard-payload.ts'
import { validateCorrectionEntries } from '../src/features/protocolos/components/correction-submission-files.ts'
import { validateProposedDraft } from '../src/features/protocolos/components/protocol-editable-fields.ts'

const ORIGINAL = {
  title: 'TITULO',
  studyDesign: 'DISENO',
  executionLocation: 'LUGAR',
  hrlResearchLineId: 'l1',
  meta2030ResearchLineId: 'm1',
  informedConsent: false,
  usesClinicalHistory: true,
  requiresClinicalHistoryReview: true,
  goodPracticesCertificate: true,
}

const ALL_FIELDS = ['title', 'studyDesign', 'executionLocation', 'hrlResearchLineId', 'meta2030ResearchLineId', 'informedConsent', 'usesClinicalHistory', 'requiresClinicalHistoryReview', 'goodPracticesCertificate']

function payload(overrides = {}) {
  return {
    observationIds: [],
    detail: '',
    proposedData: {},
    resolution: null,
    step: 'selection',
    maxStep: 'selection',
    ...overrides,
  }
}

function draftFile(overrides = {}) {
  return {
    id: 'df1',
    action: 'ADD',
    targetFileId: null,
    documentName: null,
    documentType: null,
    originalName: 'archivo.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024,
    order: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function obs(overrides = {}) {
  return { id: 'o1', editableFields: [], requiresNewDocument: false, document: null, ...overrides }
}

test('buildDraftPayload sin cambios deja proposedData vacío', () => {
  const result = buildDraftPayload({
    observationIds: ['o1'],
    detail: '',
    resolution: null,
    values: { ...ORIGINAL },
    original: ORIGINAL,
    fields: ALL_FIELDS,
    step: 'selection',
    maxStep: 'selection',
  })

  assert.deepEqual(result.proposedData, {})
})

test('buildDraftPayload solo envía campos habilitados y normaliza los textos', () => {
  const result = buildDraftPayload({
    observationIds: [],
    detail: '',
    resolution: null,
    values: { ...ORIGINAL, title: '  nuevo titulo  ', studyDesign: 'OTRO', informedConsent: true },
    original: ORIGINAL,
    fields: ['title', 'informedConsent'],
    step: 'data',
    maxStep: 'data',
  })

  assert.deepEqual(result.proposedData, {
    title: 'NUEVO TITULO',
    informedConsent: true,
  })
})

test('buildDraftPayload copia observationIds sin compartir la referencia', () => {
  const observationIds = ['o1', 'o2']
  const result = buildDraftPayload({
    observationIds,
    detail: '',
    resolution: null,
    values: {
      ...ORIGINAL,
    },
    original: ORIGINAL,
    fields: ['title'],
    step: 'selection',
    maxStep: 'selection',
  })

  assert.deepEqual(result.observationIds, ['o1', 'o2'])
  assert.notEqual(result.observationIds, observationIds)
})

test('buildDraftPayload propaga detail, resolution, step y maxStep', () => {
  const result = buildDraftPayload({
    observationIds: ['o1'],
    detail: 'Detalle del borrador',
    resolution: 'IN_REVIEW',
    values: { ...ORIGINAL },
    original: ORIGINAL,
    fields: [],
    step: 'documents',
    maxStep: 'summary',
  })

  assert.equal(result.detail, 'Detalle del borrador')
  assert.equal(result.resolution, 'IN_REVIEW')
  assert.equal(result.step, 'documents')
  assert.equal(result.maxStep, 'summary')
})

test('restoreDraftState reproduce los valores de staff de ida y vuelta', () => {
  const values = { ...ORIGINAL, title: 'NUEVO TITULO', informedConsent: true }
  const built = buildDraftPayload({
    observationIds: ['o1'],
    detail: 'Detalle',
    resolution: 'IN_REVIEW',
    values,
    original: ORIGINAL,
    fields: ['title', 'informedConsent'],
    step: 'summary',
    maxStep: 'summary',
  })

  const restored = restoreDraftState(built, {
    observations: [obs({ id: 'o1', editableFields: ['title', 'informedConsent'] })],
    original: ORIGINAL, scope: 'staff',
  })

  assert.equal(restored.droppedCount, 0)
  assert.deepEqual(restored.values, values)
  assert.deepEqual(restored.observationIds, ['o1'])
})

test('restoreDraftState descarta observaciones no disponibles y duplicadas con droppedCount correcto', () => {
  const restored = restoreDraftState(
    payload({
      observationIds: ['o1', 'o2', 'o1', 'o3'],
      step: 'data',
      maxStep: 'documents',
    }),
    {
      observations: [
        obs({ id: 'o1', editableFields: ['title'] }),
        obs({ id: 'o3', editableFields: ['studyDesign'] }),
      ],
      original: ORIGINAL, scope: 'staff',
    },
  )

  assert.deepEqual(restored.observationIds, ['o1'])
  assert.equal(restored.droppedCount, 3)
})

test('restoreDraftState de staff acepta toda la lista blanca e ignora claves y tipos incompatibles', () => {
  const restored = restoreDraftState(
    payload({
      observationIds: ['o1'],
      proposedData: {
        title: 'NUEVO',
        studyDesign: 'OTRO',
        informedConsent: 'SI',
        desconocido: 'x',
      },
    }),
    {
      observations: [obs({ id: 'o1', editableFields: ['title', 'informedConsent'] })],
      original: ORIGINAL, scope: 'staff',
    },
  )

  assert.equal(restored.values.title, 'NUEVO')
  assert.equal(restored.values.studyDesign, 'OTRO')
  assert.equal(restored.values.informedConsent, ORIGINAL.informedConsent)
  assert.equal(restored.values.desconocido, undefined)
})

test('restoreDraftState apaga en cascada revisión de HC y certificado al apagar usesClinicalHistory', () => {
  const restored = restoreDraftState(
    payload({
      observationIds: ['o1'],
      proposedData: { usesClinicalHistory: false },
    }),
    {
      observations: [obs({ id: 'o1', editableFields: ['usesClinicalHistory'] })],
      original: ORIGINAL, scope: 'staff',
    },
  )

  assert.equal(restored.values.usesClinicalHistory, false)
  assert.equal(restored.values.requiresClinicalHistoryReview, false)
  assert.equal(restored.values.goodPracticesCertificate, false)
})

test('restoreDraftState normaliza el borrador del servidor sin proponer diferencias inexistentes', () => {
  const original = Object.freeze({
    ...ORIGINAL,
    usesClinicalHistory: false,
    requiresClinicalHistoryReview: false,
    goodPracticesCertificate: false,
  })
  const saved = payload({
    observationIds: ['o1'],
    proposedData: { usesClinicalHistory: false, requiresClinicalHistoryReview: true, goodPracticesCertificate: true },
  })
  const restored = restoreDraftState(saved, {
    observations: [obs({ editableFields: ALL_FIELDS })],
    original, scope: 'staff',
  })
  assert.deepEqual(restored.values, original)
  assert.equal(saved.proposedData.goodPracticesCertificate, true)
  assert.equal(saved.proposedData.requiresClinicalHistoryReview, true)
  assert.equal(validateProposedDraft(restored.values, ALL_FIELDS), null)
  assert.deepEqual(buildDraftPayload({ ...restored, original, fields: ALL_FIELDS }).proposedData, {})
  assert.deepEqual(dataChangeRows(original, restored.values, ALL_FIELDS), [])
})

test('restoreDraftState normaliza valores vigentes inconsistentes incluso sin propuestas', () => {
  const original = Object.freeze({ ...ORIGINAL, usesClinicalHistory: false })
  const restored = restoreDraftState(payload(), { observations: [], original })
  assert.deepEqual(restored.values, { ...original, requiresClinicalHistoryReview: false, goodPracticesCertificate: false })
  assert.equal(original.requiresClinicalHistoryReview, true)
  assert.equal(original.goodPracticesCertificate, true)
  assert.equal(validateProposedDraft(restored.values, ALL_FIELDS), null)
})

test('restoreDraftState conserva dependencias propuestas cuando el borrador usa historias clínicas', () => {
  const restored = restoreDraftState(payload({
    observationIds: ['o1'],
    proposedData: { usesClinicalHistory: true, requiresClinicalHistoryReview: true, goodPracticesCertificate: true },
  }), {
    observations: [obs({ editableFields: ALL_FIELDS })],
    original: { ...ORIGINAL, usesClinicalHistory: false, requiresClinicalHistoryReview: false, goodPracticesCertificate: false },
    scope: 'staff',
  })
  assert.deepEqual(restored.values, ORIGINAL)
  assert.equal(validateProposedDraft(restored.values, ALL_FIELDS), null)
})

test('restoreDraftState conserva detail, resolution, step y maxStep', () => {
  const restored = restoreDraftState(
    payload({
      observationIds: ['o1'],
      detail: 'Detalle conservado',
      resolution: 'ACCEPTED',
      step: 'summary',
      maxStep: 'summary',
    }),
    {
      observations: [obs({ id: 'o1', editableFields: ['title'] })],
      original: ORIGINAL, scope: 'staff',
    },
  )

  assert.equal(restored.detail, 'Detalle conservado')
  assert.equal(restored.resolution, 'ACCEPTED')
  assert.equal(restored.step, 'summary')
  assert.equal(restored.maxStep, 'summary')
})

test('payloadsEqual compara igualdad sin depender del orden de claves de proposedData', () => {
  const a = payload({
    observationIds: ['o1', 'o2'],
    detail: 'Detalle',
    proposedData: { title: 'NUEVO', informedConsent: true },
    resolution: 'IN_REVIEW',
    step: 'data',
    maxStep: 'summary',
  })
  const b = payload({
    observationIds: ['o1', 'o2'],
    detail: 'Detalle',
    proposedData: { informedConsent: true, title: 'NUEVO' },
    resolution: 'IN_REVIEW',
    step: 'data',
    maxStep: 'summary',
  })

  assert.equal(payloadsEqual(a, b), true)
})

test('payloadsEqual distingue el orden de observationIds', () => {
  const a = payload({ observationIds: ['o1', 'o2'] })
  const b = payload({ observationIds: ['o2', 'o1'] })

  assert.equal(payloadsEqual(a, b), false)
})

test('payloadsEqual detecta diferencias en detail, resolution, step, maxStep y proposedData', () => {
  const base = payload({
    observationIds: ['o1'],
    detail: 'Detalle',
    proposedData: { title: 'NUEVO' },
    resolution: 'IN_REVIEW',
    step: 'data',
    maxStep: 'summary',
  })

  assert.equal(payloadsEqual(base, payload({ ...base, detail: 'Otro detalle' })), false)
  assert.equal(payloadsEqual(base, payload({ ...base, resolution: 'ACCEPTED' })), false)
  assert.equal(payloadsEqual(base, payload({ ...base, step: 'documents' })), false)
  assert.equal(payloadsEqual(base, payload({ ...base, maxStep: 'documents' })), false)
  assert.equal(payloadsEqual(base, payload({ ...base, proposedData: { title: 'OTRO' } })), false)
})

test('draftFilesToEntries ordena por order y mapea REPLACE/ADD con null a cadena vacía', () => {
  const entries = draftFilesToEntries([
    draftFile({ id: 'd', action: 'ADD', documentName: 'Anexo', documentType: '  Consentimiento informado  ', originalName: 'anexo.pdf', sizeBytes: 1234, order: 2 }),
    draftFile({ id: 'b', action: 'REPLACE', targetFileId: 'pf1', originalName: 'protocolo.pdf', sizeBytes: 2048, order: 0 }),
    draftFile({ id: 'c', action: 'REPLACE', targetFileId: null, originalName: 'otro.pdf', sizeBytes: 512, order: 1 }),
    draftFile({ id: 'e', action: 'ADD', documentName: null, documentType: '   ', originalName: 'nuevo.pdf', sizeBytes: 100, order: 3 }),
  ])

  assert.deepEqual(entries, [
    { file: { name: 'protocolo.pdf', size: 2048 }, item: { action: 'REPLACE', targetFileId: 'pf1' } },
    { file: { name: 'otro.pdf', size: 512 }, item: { action: 'REPLACE', targetFileId: '' } },
    { file: { name: 'anexo.pdf', size: 1234 }, item: { action: 'ADD', documentName: 'Anexo', documentType: 'Consentimiento informado' } },
    { file: { name: 'nuevo.pdf', size: 100 }, item: { action: 'ADD', documentName: '' } },
  ])
})

test('draftFilesToEntries produce entradas válidas para validateCorrectionEntries', () => {
  const entries = draftFilesToEntries([
    draftFile({ action: 'REPLACE', targetFileId: 'pf1', originalName: 'protocolo-v2.pdf', sizeBytes: 2048, order: 0 }),
    draftFile({ action: 'ADD', documentName: 'Anexo', originalName: 'anexo.pdf', sizeBytes: 1024, order: 1 }),
  ])

  const message = validateCorrectionEntries({
    entries,
    requiresFiles: true,
    currentFiles: [{ id: 'pf1', kind: 'ATTACHMENT', documentName: 'Protocolo', current: true }],
    attachedDocuments: [],
    reservations: { targetFileIds: [], documentNames: [] },
  })

  assert.equal(message, null)
})

test('draftFilesToEntries con destino no vigente devuelve el mensaje de obsoleto', () => {
  const entries = draftFilesToEntries([
    draftFile({ action: 'REPLACE', targetFileId: 'pf-viejo', originalName: 'protocolo.pdf', sizeBytes: 2048, order: 0 }),
  ])

  const message = validateCorrectionEntries({
    entries,
    requiresFiles: true,
    currentFiles: [{ id: 'pf1', kind: 'PROTOCOL', documentName: 'Protocolo', current: true }],
    attachedDocuments: [],
    reservations: { targetFileIds: [], documentNames: [] },
  })

  assert.equal(message, 'El documento a reemplazar ya no está vigente. Actualiza la página.')
})

test('draftFileTitle describe un REPLACE con el documento vigente', () => {
  const title = draftFileTitle(
    { action: 'REPLACE', targetFileId: 'f2', documentName: null },
    [
      { id: 'f1', documentName: 'Protocolo', version: 1 },
      { id: 'f2', documentName: 'Consentimiento', version: 2 },
    ],
  )

  assert.equal(title, 'Reemplaza: Consentimiento (v2)')
})

test('draftFileTitle usa «Documento» cuando documentName es null', () => {
  const title = draftFileTitle(
    { action: 'REPLACE', targetFileId: 'f1', documentName: null },
    [{ id: 'f1', documentName: null, version: 1 }],
  )

  assert.equal(title, 'Reemplaza: Documento (v1)')
})

test('draftFileTitle indica documento no disponible si el destino no existe', () => {
  const title = draftFileTitle(
    { action: 'REPLACE', targetFileId: 'f9', documentName: null },
    [{ id: 'f1', documentName: 'Protocolo', version: 1 }],
  )

  assert.equal(title, 'Reemplaza: Documento no disponible')
})

test('draftFileTitle describe un ADD con y sin nombre de documento', () => {
  const withName = draftFileTitle(
    { action: 'ADD', targetFileId: null, documentName: 'Anexo' },
    [],
  )
  const withoutName = draftFileTitle(
    { action: 'ADD', targetFileId: null, documentName: null },
    [],
  )

  assert.equal(withName, 'Agrega: Anexo')
  assert.equal(withoutName, 'Agrega: Documento nuevo')
})

test('staleDraftFileIds marca solo REPLACE con destino inválido y conserva el orden', () => {
  const currentFiles = [
    { id: 'f1', kind: 'PROTOCOL', current: true },
    { id: 'f2', kind: 'ATTACHMENT', current: true },
    { id: 'f3', kind: 'OTHER', current: true },
    { id: 'f4', kind: 'PROTOCOL', current: false },
  ]

  const stale = staleDraftFileIds(
    [
      { id: 'a', action: 'REPLACE', targetFileId: 'f1' },
      { id: 'b', action: 'REPLACE', targetFileId: 'f4' },
      { id: 'c', action: 'REPLACE', targetFileId: 'f3' },
      { id: 'd', action: 'REPLACE', targetFileId: 'f9' },
      { id: 'e', action: 'REPLACE', targetFileId: null },
      { id: 'f', action: 'ADD', targetFileId: null },
      { id: 'g', action: 'REPLACE', targetFileId: 'f2' },
    ],
    currentFiles,
  )

  assert.deepEqual(stale, ['b', 'c', 'd', 'e'])
})

test('uncoveredDocumentTasks no marca un REPLACE cubierto por un archivo del mismo documento', () => {
  const currentFiles = [
    { id: 'f1', kind: 'PROTOCOL', documentName: 'Protocolo', current: true, version: 2, documentId: 'd1' },
  ]

  const uncovered = uncoveredDocumentTasks(
    [{ id: 'o1', document: { fileId: 'f1', documentId: 'd1', documentName: 'Protocolo', kind: 'PROTOCOL' } }],
    [{ action: 'REPLACE', targetFileId: 'f1' }],
    currentFiles,
  )

  assert.deepEqual(uncovered, [])
})

test('uncoveredDocumentTasks marca un REPLACE sin archivo que lo cubra', () => {
  const currentFiles = [
    { id: 'f1', kind: 'PROTOCOL', documentName: 'Protocolo', current: true, version: 2, documentId: 'd1' },
  ]

  const uncovered = uncoveredDocumentTasks(
    [{ id: 'o1', document: { fileId: 'f1', documentId: 'd1', documentName: 'Protocolo', kind: 'PROTOCOL' } }],
    [],
    currentFiles,
  )

  assert.deepEqual(uncovered, [
    { observationId: 'o1', kind: 'REPLACE', label: 'Reemplazar «Protocolo»' },
  ])
})

test('uncoveredDocumentTasks cubre por documentId aunque el REPLACE apunte a otra versión', () => {
  const currentFiles = [
    { id: 'f1', kind: 'ATTACHMENT', documentName: 'Consentimiento', current: false, version: 1, documentId: 'd1' },
    { id: 'f2', kind: 'ATTACHMENT', documentName: 'Consentimiento', current: true, version: 2, documentId: 'd1' },
  ]

  const uncovered = uncoveredDocumentTasks(
    [{ id: 'o1', document: { fileId: 'f1', documentId: 'd1', documentName: 'Consentimiento', kind: 'ATTACHMENT' } }],
    [{ action: 'REPLACE', targetFileId: 'f2' }],
    currentFiles,
  )

  assert.deepEqual(uncovered, [])
})

test('uncoveredDocumentTasks deja sin cubrir un REPLACE que apunta a otro documento', () => {
  const currentFiles = [
    { id: 'f1', kind: 'ATTACHMENT', documentName: 'Consentimiento', current: true, version: 1, documentId: 'd1' },
    { id: 'f2', kind: 'ATTACHMENT', documentName: 'Protocolo', current: true, version: 1, documentId: 'd2' },
  ]

  const uncovered = uncoveredDocumentTasks(
    [{ id: 'o1', document: { fileId: 'f1', documentId: 'd1', documentName: 'Consentimiento', kind: 'ATTACHMENT' } }],
    [{ action: 'REPLACE', targetFileId: 'f2' }],
    currentFiles,
  )

  assert.deepEqual(uncovered, [
    { observationId: 'o1', kind: 'REPLACE', label: 'Reemplazar «Consentimiento»' },
  ])
})

test('uncoveredDocumentTasks deja sin cubrir un REPLACE cuyo destino no está vigente', () => {
  const currentFiles = [
    { id: 'f1', kind: 'PROTOCOL', documentName: 'Protocolo', current: true, version: 2, documentId: 'd1' },
  ]

  const uncovered = uncoveredDocumentTasks(
    [{ id: 'o1', document: { fileId: 'f9', documentId: 'd9', documentName: 'Protocolo', kind: 'PROTOCOL' } }],
    [{ action: 'REPLACE', targetFileId: 'f1' }],
    currentFiles,
  )

  assert.deepEqual(uncovered, [
    { observationId: 'o1', kind: 'REPLACE', label: 'Reemplazar «Protocolo»' },
  ])
})

test('uncoveredDocumentTasks cuenta ADD sin emparejar nombres: un pedido con varios archivos ADD queda cubierto', () => {
  const uncovered = uncoveredDocumentTasks(
    [{ id: 'o1', requiresNewDocument: true, document: null }],
    [
      { action: 'ADD', targetFileId: null },
      { action: 'ADD', targetFileId: null },
      { action: 'ADD', targetFileId: null },
    ],
    [],
  )

  assert.deepEqual(uncovered, [])
})

test('uncoveredDocumentTasks marca un ADD sin archivos', () => {
  const uncovered = uncoveredDocumentTasks(
    [{ id: 'o1', requiresNewDocument: true, document: null }],
    [],
    [],
  )

  assert.deepEqual(uncovered, [
    { observationId: 'o1', kind: 'ADD', label: 'Agregar un documento nuevo' },
  ])
})

test('uncoveredDocumentTasks asigna los ADD faltantes a los primeros pedidos y no empareja por nombre', () => {
  const uncovered = uncoveredDocumentTasks(
    [
      { id: 'o1', requiresNewDocument: true, document: null },
      { id: 'o2', requiresNewDocument: true, document: null },
    ],
    [{ action: 'ADD', targetFileId: null }],
    [],
  )

  assert.deepEqual(uncovered, [
    { observationId: 'o1', kind: 'ADD', label: 'Agregar un documento nuevo' },
  ])
})

test('uncoveredDocumentTasks devuelve [] sin observaciones con documento', () => {
  assert.deepEqual(
    uncoveredDocumentTasks(
      [{ id: 'o1', requiresNewDocument: false, document: null }],
      [],
      [],
    ),
    [],
  )
  assert.deepEqual(uncoveredDocumentTasks([], [], []), [])
})

test('dataChangeRows sin cambios devuelve []', () => {
  assert.deepEqual(dataChangeRows(ORIGINAL, { ...ORIGINAL }, ALL_FIELDS), [])
})

test('dataChangeRows arma filas en orden canónico con labels y valores formateados', () => {
  const rows = dataChangeRows(
    ORIGINAL,
    { ...ORIGINAL, title: '  nuevo titulo ', informedConsent: true, hrlResearchLineId: 'l2' },
    ['informedConsent', 'title', 'hrlResearchLineId'],
    { l1: 'Línea Uno', l2: 'Línea Dos' },
  )

  assert.deepEqual(rows, [
    {
      field: 'title',
      label: 'Título del proyecto',
      before: 'TITULO',
      after: 'NUEVO TITULO',
    },
    {
      field: 'hrlResearchLineId',
      label: 'Línea de investigación HRL',
      before: 'Línea Uno',
      after: 'Línea Dos',
    },
    {
      field: 'informedConsent',
      label: 'Consentimiento informado',
      before: 'No',
      after: 'Sí',
    },
  ])
})

test('dataChangeRows muestra «Línea no disponible» sin mapa de nombres', () => {
  const rows = dataChangeRows(
    ORIGINAL,
    { ...ORIGINAL, hrlResearchLineId: 'l2' },
    ['hrlResearchLineId'],
  )

  assert.deepEqual(rows, [
    {
      field: 'hrlResearchLineId',
      label: 'Línea de investigación HRL',
      before: 'Línea no disponible',
      after: 'Línea no disponible',
    },
  ])
})

test('dataChangeRows respeta fields y omite cambios de campos no habilitados', () => {
  const rows = dataChangeRows(
    ORIGINAL,
    { ...ORIGINAL, title: 'NUEVO', studyDesign: 'OTRO' },
    ['studyDesign'],
  )

  assert.deepEqual(rows, [
    {
      field: 'studyDesign',
      label: 'Diseño del estudio',
      before: 'DISENO',
      after: 'OTRO',
    },
  ])
  assert.deepEqual(dataChangeRows(ORIGINAL, { ...ORIGINAL, title: 'NUEVO' }, []), [])
})

test('el objetivo por URL reemplaza el borrador y expande el grupo sin mutar la selección', () => {
  const selected = ['o1', 'o3']
  const available = [
    { id: 'o1', groupId: 'g1' }, { id: 'o2', groupId: 'g1' }, { id: 'o3' },
  ]
  assert.deepEqual(applyUrlObservation(selected, 'o2', available), ['o1', 'o2'])
  assert.deepEqual(selected, ['o1', 'o3'])
})

test('URL, borrador y legacy recuperan todas las hijas solo del mismo grupo y dictamen', () => {
  const observations = [
    obs({ id: 'replace', groupId: 'g', reviewId: 'r', document: { fileId: 'f1' } }),
    obs({ id: 'add', groupId: 'g', reviewId: 'r', requiresNewDocument: true }),
    obs({ id: 'other-review', groupId: 'g', reviewId: 'r2' }),
    obs({ id: 'ungrouped', groupId: null, reviewId: 'r' }),
  ]
  for (const id of ['replace', 'add']) {
    assert.deepEqual(applyUrlObservation([], id, observations), ['replace', 'add'])
    assert.deepEqual(applyUrlObservation([id], null, observations), ['replace', 'add'])
    for (const scope of ['staff', 'mine']) {
      const restored = restoreDraftState(payload({ observationIds: [id] }), { observations, original: ORIGINAL, scope })
      assert.deepEqual(restored.observationIds, ['replace', 'add'])
      assert.equal(restored.droppedCount, 0)
      const saved = buildDraftPayload({ ...restored, original: ORIGINAL, fields: [] })
      assert.deepEqual(saved.observationIds, ['replace', 'add'])
      assert.deepEqual(restoreDraftState(saved, { observations, original: ORIGINAL, scope }).observationIds, ['replace', 'add'])
    }
  }
  assert.deepEqual(applyUrlObservation([], 'ungrouped', observations), ['ungrouped'])
  assert.deepEqual(applyUrlObservation([], 'other-review', observations), ['other-review'])
  assert.deepEqual(applyUrlObservation([], null, observations.slice(0, 2)), ['replace', 'add'])
})

test('sin URL válida usa el primer ID disponible del borrador antiguo', () => {
  const available = [{ id: 'o1' }, { id: 'o2' }]
  for (const urlId of [null, undefined, 'inexistente']) {
    assert.deepEqual(applyUrlObservation(['vieja', 'o2', 'o1'], urlId, available), ['o2'])
  }
})

test('sin objetivo usa la única corregible; con varias requiere selección única', () => {
  assert.deepEqual(applyUrlObservation([], null, [{ id: 'o1' }]), ['o1'])
  assert.deepEqual(applyUrlObservation(['vieja'], 'inexistente', [{ id: 'o1' }]), ['o1'])
  assert.deepEqual(applyUrlObservation([], null, [{ id: 'o1' }, { id: 'o2' }]), [])
  assert.deepEqual(applyUrlObservation([], null, []), [])
})

test('staff restaura datos de la lista blanca y conserva una sola observación', () => {
  const restored = restoreDraftState(payload({
    observationIds: ['o1', 'o2'], proposedData: { title: 'Nuevo', studyDesign: 'Otro' },
  }), { observations: [obs({ id: 'o1', editableFields: ['title'] }), obs({ id: 'o2', editableFields: ['studyDesign'] })], original: ORIGINAL, scope: 'staff' })
  assert.deepEqual(restored.observationIds, ['o1'])
  assert.equal(restored.values.title, 'Nuevo')
  assert.equal(restored.values.studyDesign, 'Otro')
})

test('los pasos replace y add conservan el contrato documents del borrador', () => {
  for (const step of ['replace', 'add']) {
    const result = buildDraftPayload({ observationIds: ['o1'], detail: 'Corregido', resolution: null,
      values: ORIGINAL, original: ORIGINAL, fields: [], step, maxStep: step })
    assert.equal(result.step, 'documents')
    assert.equal(result.maxStep, 'documents')
    assert.deepEqual(result.proposedData, {})
  }
})

test('staff restaura todos los campos aunque la observacion no habilite ninguno; mine los ignora', () => {
  const saved = payload({ observationIds: ['o1'], proposedData: {
    title: 'NUEVO', studyDesign: 'NUEVO DISENO', executionLocation: 'NUEVO LUGAR',
    hrlResearchLineId: 'l2', meta2030ResearchLineId: 'm2', informedConsent: true,
    usesClinicalHistory: false, requiresClinicalHistoryReview: false, goodPracticesCertificate: false,
  } })
  for (const editableFields of [[], ALL_FIELDS]) {
    const context = { observations: [obs({ editableFields })], original: ORIGINAL }
    const staff = restoreDraftState(saved, { ...context, scope: 'staff' })
    assert.deepEqual(staff.values, { ...ORIGINAL, ...saved.proposedData })
    assert.deepEqual(restoreDraftState(saved, { ...context, scope: 'mine' }).values, ORIGINAL)
    const input = { ...staff, original: ORIGINAL, fields: ALL_FIELDS }
    assert.deepEqual(buildDraftPayload(input).proposedData, saved.proposedData)
    assert.deepEqual(buildDraftPayload({ ...input, fields: [] }).proposedData, {})
  }
})

test('Datos es opcional y solo valida cambios, incluso con valores originales incompletos', () => {
  const original = { ...ORIGINAL, studyDesign: '' }
  assert.equal(buildDraftPayload({ observationIds: ['o1'], detail: '', resolution: null,
    values: original, original, fields: ALL_FIELDS, step: 'data', maxStep: 'data' }).proposedData.title, undefined)
  assert.deepEqual(dataChangeRows(original, original, ALL_FIELDS), [])
  const changed = { ...original, title: 'TITULO NUEVO' }
  const proposed = buildDraftPayload({ observationIds: ['o1'], detail: '', resolution: null,
    values: changed, original, fields: ALL_FIELDS, step: 'data', maxStep: 'data' }).proposedData
  assert.deepEqual(proposed, { title: 'TITULO NUEVO' })
  assert.equal(validateProposedDraft(changed, Object.keys(proposed)), null)
  assert.ok(validateProposedDraft({ ...changed, title: '' }, ['title']))
})

test('correctionDetailForSubmit recorta el detalle y conserva vacío sin texto por defecto', () => {
  assert.equal(correctionDetailForSubmit(''), '')
  assert.equal(correctionDetailForSubmit('   '), '')
  assert.equal(correctionDetailForSubmit('  Corregí el título.  '), 'Corregí el título.')
})
