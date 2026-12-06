import test from 'node:test'
import assert from 'node:assert/strict'
import {
  countObservationGroups,
  firstObservationOfReview,
  groupObservationsByReview,
  observationCountLabel,
  observationEditableFieldsLabel,
  summarizeObservationTypes,
} from '../src/features/protocolos/components/observation-groups.ts'

test('firstObservationOfReview selecciona solo la primera observación de un dictamen', () => {
  const first = { id: 'o1', reviewId: 'r1' }
  const second = { id: 'o2', reviewId: 'r1' }
  const selected = firstObservationOfReview([first, second])
  assert.equal(selected.size, 1)
  assert.equal(selected.has(first), true)
  assert.equal(selected.has(second), false)
})

test('firstObservationOfReview selecciona las primeras de dictámenes intercalados', () => {
  const items = [
    { id: 'o1', reviewId: 'r1' },
    { id: 'o2', reviewId: 'r2' },
    { id: 'o3', reviewId: 'r1' },
    { id: 'o4', reviewId: 'r3' },
    { id: 'o5', reviewId: 'r2' },
  ]
  const selected = firstObservationOfReview(items)
  assert.deepEqual([...selected], [items[0], items[1], items[3]])
  assert.equal(selected.has(items[2]), false)
  assert.equal(selected.has(items[4]), false)
})

test('firstObservationOfReview devuelve un conjunto vacío para una lista vacía', () => {
  assert.deepEqual(firstObservationOfReview([]), new Set())
})

test('firstObservationOfReview conserva el orden recibido sin modificar la lista', () => {
  const items = Object.freeze([
    Object.freeze({ id: 'o3', reviewId: 'r3' }),
    Object.freeze({ id: 'o1', reviewId: 'r1' }),
    Object.freeze({ id: 'o2', reviewId: 'r2' }),
    Object.freeze({ id: 'o4', reviewId: 'r3' }),
  ])
  const selected = firstObservationOfReview(items)
  assert.deepEqual([...selected].map((item) => item.reviewId), ['r3', 'r1', 'r2'])
  assert.equal([...selected][0], items[0])
  assert.deepEqual(items.map((item) => item.id), ['o3', 'o1', 'o2', 'o4'])
})

function observation(overrides = {}) {
  return { id: 'o1', text: 'Observación', resolvedAt: null, type: { name: 'Formato', committees: ['CIC', 'CIEI'] }, ...overrides }
}

function review(overrides = {}) {
  return {
    id: 'r1',
    committee: 'CIC',
    createdAt: '2026-01-01T00:00:00.000Z',
    observations: [observation()],
    ...overrides,
  }
}

test('countObservationGroups cuenta tres hijas del mismo grupo como una observación', () => {
  assert.equal(countObservationGroups([
    observation({ id: 'o1', groupId: 'g1' }),
    observation({ id: 'o2', groupId: 'g1' }),
    observation({ id: 'o3', groupId: 'g1' }),
  ]), 1)
})

test('countObservationGroups cuenta por separado las observaciones sueltas', () => {
  assert.equal(countObservationGroups([
    observation({ id: 'o1' }),
    observation({ id: 'o2', groupId: null }),
    observation({ id: 'o3' }),
  ]), 3)
})

test('countObservationGroups combina grupos distintos y observaciones sueltas', () => {
  assert.equal(countObservationGroups([
    observation({ id: 'o1', groupId: 'g1' }),
    observation({ id: 'o2' }),
    observation({ id: 'o3', groupId: 'g1' }),
    observation({ id: 'o4', groupId: 'g2' }),
    observation({ id: 'o5', groupId: null }),
    observation({ id: 'o6', groupId: 'g2' }),
  ]), 4)
})

test('countObservationGroups devuelve cero para un dictamen vacío', () => {
  assert.equal(countObservationGroups([]), 0)
})

test('groupObservationsByReview pending omite resueltas y dictámenes vacíos', () => {
  const groups = groupObservationsByReview([
    review({
      observations: [
        observation({ id: 'o1' }),
        observation({ id: 'o2', resolvedAt: '2026-02-01T00:00:00.000Z' }),
        observation({ id: 'o3' }),
      ],
    }),
    review({ id: 'r2', observations: [observation({ resolvedAt: '2026-02-01T00:00:00.000Z' })] }),
  ], 'pending')

  assert.equal(groups.length, 1)
  assert.equal(groups[0].review.id, 'r1')
  assert.equal(groups[0].resolved, false)
  assert.deepEqual(groups[0].observations.map(({ observation }) => observation.id), ['o1', 'o3'])
})

test('groupObservationsByReview pending conserva el índice original de cada observación', () => {
  const groups = groupObservationsByReview([
    review({
      observations: [
        observation({ id: 'o1' }),
        observation({ id: 'o2', resolvedAt: '2026-02-01T00:00:00.000Z' }),
        observation({ id: 'o3' }),
      ],
    }),
  ], 'pending')

  assert.deepEqual(groups[0].observations.map(({ index }) => index), [0, 2])
})

test('groupObservationsByReview resolved filtra solo observaciones con resolvedAt', () => {
  const groups = groupObservationsByReview([
    review({
      observations: [
        observation({ id: 'o1' }),
        observation({ id: 'o2', resolvedAt: '2026-02-01T00:00:00.000Z' }),
      ],
    }),
  ], 'resolved')

  assert.equal(groups.length, 1)
  assert.equal(groups[0].resolved, true)
  assert.deepEqual(groups[0].observations.map(({ observation }) => observation.id), ['o2'])
  assert.deepEqual(groups[0].observations.map(({ index }) => index), [1])
})

test('groupObservationsByReview mantiene el orden de los dictámenes recibido', () => {
  const groups = groupObservationsByReview([
    review({ id: 'r2' }),
    review({ id: 'r1' }),
  ], 'pending')

  assert.deepEqual(groups.map(({ review }) => review.id), ['r2', 'r1'])
})

test('summarizeObservationTypes devuelve tipos únicos en orden con General cuando falta', () => {
  const group = {
    observations: [
      { observation: observation({ type: { name: 'Ética' } }) },
      { observation: observation({ type: null }) },
      { observation: observation({ type: { name: 'Ética' } }) },
      { observation: observation({ type: { name: 'Formato' } }) },
    ],
  }

  assert.deepEqual(summarizeObservationTypes(group), ['Ética', 'General', 'Formato'])
})

test('observationCountLabel usa singular y plural', () => {
  assert.equal(observationCountLabel(1), '1 observación')
  assert.equal(observationCountLabel(2), '2 observaciones')
  assert.equal(observationCountLabel(0), '0 observaciones')
})

test('observationEditableFieldsLabel devuelve null sin campos', () => {
  assert.equal(observationEditableFieldsLabel({}), null)
  assert.equal(observationEditableFieldsLabel({ editableFields: null }), null)
  assert.equal(observationEditableFieldsLabel({ editableFields: [] }), null)
})

test('observationEditableFieldsLabel usa el orden canónico', () => {
  assert.equal(
    observationEditableFieldsLabel({ editableFields: ['title', 'informedConsent'] }),
    'Título del proyecto, Consentimiento informado',
  )
})

test('observationEditableFieldsLabel ignora claves desconocidas', () => {
  assert.equal(
    observationEditableFieldsLabel({ editableFields: ['desconocido'] }),
    null,
  )
})
