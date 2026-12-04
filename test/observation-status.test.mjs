import test from 'node:test'
import assert from 'node:assert/strict'
import { countPendingCorrections, observationStatus } from '../src/features/protocolos/components/observation-status.ts'
const attempt = (id, createdAt, status) => ({ id, createdAt, observations: [{ id: 'o1', status }] })
test('pendiente → en revisión → rechazo → reenvío → corregido', () => {
  assert.equal(observationStatus('o1', null, []), 'REJECTED')
  const first = attempt('a', '2026-11-01', 'IN_REVIEW')
  assert.equal(observationStatus('o1', null, [first]), 'IN_REVIEW')
  first.observations[0].status = 'REJECTED'
  assert.equal(observationStatus('o1', null, [first]), 'REJECTED')
  const second = attempt('b', '2026-11-02', 'IN_REVIEW')
  assert.equal(observationStatus('o1', null, [first, second]), 'IN_REVIEW')
  assert.equal(observationStatus('o1', '2026-11-03', [first, second]), 'ACCEPTED')
  assert.equal(observationStatus('o2', null, [first, second]), 'REJECTED')
})
test('separa pendientes de corrección de las que están en revisión', () => {
  const open = [{ id: 'o1', resolvedAt: null }]
  assert.deepEqual(countPendingCorrections(open, []), { pending: 1, inReview: 0 })
  assert.deepEqual(countPendingCorrections(open, [{ ...attempt('a', '2026-11-01', 'IN_REVIEW') }]), { pending: 0, inReview: 1 })
  assert.deepEqual(countPendingCorrections(open, [{ ...attempt('a', '2026-11-01', 'REJECTED') }]), { pending: 1, inReview: 0 })
  assert.deepEqual(countPendingCorrections([{ id: 'o1', resolvedAt: '2026-11-03' }], [{ ...attempt('a', '2026-11-01', 'IN_REVIEW') }]), { pending: 0, inReview: 0 })
})
