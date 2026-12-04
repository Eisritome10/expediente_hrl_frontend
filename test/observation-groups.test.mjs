import test from 'node:test'
import assert from 'node:assert/strict'
import {
  groupObservationsByReview,
  observationCountLabel,
  observationEditableFieldsLabel,
  summarizeObservationTypes,
} from '../src/features/protocolos/components/observation-groups.ts'

function observation(overrides = {}) {
  return { id: 'o1', text: 'Observación', resolvedAt: null, type: { name: 'Formato' }, ...overrides }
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
