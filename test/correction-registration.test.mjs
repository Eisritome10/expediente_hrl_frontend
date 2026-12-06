import test from 'node:test'
import assert from 'node:assert/strict'
import { registrationObservations, registrationSelection } from '../src/features/protocolos/components/protocol-correction-submissions.ts'

const observation = (id, resolvedAt = null) => ({ id, resolvedAt, text: id ?? 'Sin id' })
const reviews = [
  { committee: 'CIC', outcome: 'OBSERVED', observations: [observation('a'), observation('b'), observation('resolved', '2026-12-01'), observation(null)] },
  { committee: 'CIC', outcome: 'APPROVED', observations: [observation('approved')] },
  { committee: 'CIEI', outcome: 'OBSERVED', observations: [observation('ethics')] },
]
const attempt = (id, status, date = '2026-12-01') => ({ id: `${id}-${status}`, createdAt: date, observations: [{ id, status }] })

test('registra solo pendientes con id del dictamen observado del comité en etapa', () => {
  const { pending, registrable } = registrationObservations('CIC_OBSERVED', reviews, [])
  assert.deepEqual(pending.map(o => o.id), ['a', 'b', null])
  assert.deepEqual(registrable.map(o => o.id), ['a', 'b'])
  assert.deepEqual(registrationObservations('CIEI_OBSERVED', reviews, []).registrable.map(o => o.id), ['ethics'])
  for (const status of [undefined, 'CIC_CORRECTED', 'FINALIZED']) {
    assert.deepEqual(registrationObservations(status, reviews, []), { pending: [], registrable: [] })
  }
})

test('usa el estado del intento más reciente y conserva en el total las que están en revisión', () => {
  const submissions = [attempt('a', 'REJECTED', '2026-11-01'), attempt('a', 'IN_REVIEW'), attempt('b', 'IN_REVIEW', '2026-11-01'), attempt('b', 'REJECTED')]
  const { pending, registrable } = registrationObservations('CIC_OBSERVED', reviews, submissions)
  assert.deepEqual(registrable.map(o => o.id), ['b'])
  assert.deepEqual(pending.map(o => o.id), ['a', 'b', null])
  assert.equal(registrationSelection(['b'], registrable, pending).coversAll, false)
})

test('solo avisa de resolución total si cubre todas las pendientes, incluidas las sin id', () => {
  const available = [{ id: 'a' }, { id: 'b' }]
  assert.deepEqual(registrationSelection(['a', 'b'], available, available), { stale: false, coversAll: true })
  assert.equal(registrationSelection(['a'], available, available).coversAll, false)
  assert.equal(registrationSelection(['a', 'b'], available, [...available, { id: null }]).coversAll, false)
  assert.equal(registrationSelection([], [], []).coversAll, false)
})

test('detecta cualquier selección obsoleta sin reducirla silenciosamente', () => {
  const selected = Object.freeze(['a', 'b'])
  assert.deepEqual(registrationSelection(selected, [{ id: 'a' }], [{ id: 'a' }]), { stale: true, coversAll: false })
  assert.deepEqual(selected, ['a', 'b'])
  assert.deepEqual(registrationSelection(selected, [], []), { stale: true, coversAll: false })
})

test('no modifica dictámenes ni envíos al calcular disponibilidad', () => {
  const before = JSON.stringify(reviews)
  const submissions = Object.freeze([attempt('a', 'IN_REVIEW')])
  registrationObservations('CIC_OBSERVED', reviews, submissions)
  assert.equal(JSON.stringify(reviews), before)
  assert.equal(submissions[0].observations[0].status, 'IN_REVIEW')
})
