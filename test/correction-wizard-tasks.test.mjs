import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isGeneralObservation,
  observationTasks,
  summarizeTasks,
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

test('wizardObservationsFromReviews mapea committee, reviewId, typeName y copia editableFields', () => {
  const editableFields = ['title']
  const reviews = [
    {
      id: 'r1',
      committee: 'CIC',
      observations: [
        obs({ id: 'o1', text: 'Uno', resolvedAt: null, type: { name: 'Formato' }, editableFields }),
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
      text: 'Uno',
      committee: 'CIC',
      reviewId: 'r1',
      typeName: 'Formato',
      editableFields: ['title'],
      requiresNewDocument: false,
      document: null,
    },
    {
      id: 'o2',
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

test('isGeneralObservation es false con campos válidos', () => {
  assert.equal(isGeneralObservation(obs({ editableFields: ['title'] })), false)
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

test('observationTasks DATA usa las etiquetas canónicas de title y studyDesign', () => {
  assert.deepEqual(observationTasks(obs({ editableFields: ['title', 'studyDesign'] })), [
    { kind: 'DATA', label: 'Editar: Título del proyecto, Diseño del estudio' },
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

test('observationTasks combina DATA, REPLACE y ADD en ese orden', () => {
  assert.deepEqual(
    observationTasks(obs({ editableFields: ['title'], document: DOCUMENT, requiresNewDocument: true })),
    [
      { kind: 'DATA', label: 'Editar: Título del proyecto' },
      { kind: 'REPLACE', label: 'Reemplazar «Consentimiento»' },
      { kind: 'ADD', label: 'Agregar un documento nuevo' },
    ],
  )
})

test('observationTasks GENERAL es la única tarea cuando no hay nada que corregir', () => {
  assert.deepEqual(observationTasks(obs()), [
    { kind: 'GENERAL', label: 'Responder con el detalle de la corrección' },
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
    data: 2,
    replace: 2,
    add: 1,
    general: 1,
    total: 6,
  })
})
