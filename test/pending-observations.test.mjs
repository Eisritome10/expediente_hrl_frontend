import test from 'node:test'
import assert from 'node:assert/strict'
import { pendingObservations } from '../src/features/protocolos/utils/pending-observations.ts'

const review = (outcome, resolvedAt = null) => ({ outcome, observations: [{ resolvedAt }] })

test('cuenta cada grupo pendiente una vez y cada observación sin grupo por separado', () => {
  assert.deepEqual(pendingObservations([{ outcome: 'OBSERVED', observations: [
    { resolvedAt: null, groupId: 'g1' },
    { resolvedAt: null, groupId: 'g1' },
    { resolvedAt: null, groupId: 'g1' },
    { resolvedAt: null, groupId: 'g2' },
    { resolvedAt: null, groupId: null },
    { resolvedAt: null },
  ] }]), { count: 4, hasObservations: true })
})

test('el mismo groupId en dictámenes diferentes cuenta por cada dictamen observado', () => {
  const observations = [{ resolvedAt: null, groupId: 'g1' }, { resolvedAt: null, groupId: 'g1' }]
  assert.deepEqual(pendingObservations([
    { outcome: 'OBSERVED', observations },
    { outcome: 'OBSERVED', observations },
    { outcome: 'APPROVED', observations },
  ]), { count: 2, hasObservations: true })
})

test('cuenta un grupo parcialmente resuelto y omite grupos completamente resueltos', () => {
  assert.deepEqual(pendingObservations([{ outcome: 'OBSERVED', observations: [
    { resolvedAt: '2026-12-01', groupId: 'g1' },
    { resolvedAt: null, groupId: 'g1' },
    { resolvedAt: '2026-12-01', groupId: 'g2' },
    { resolvedAt: '2026-12-01', groupId: 'g2' },
  ] }]), { count: 1, hasObservations: true })
  assert.deepEqual(pendingObservations([{ outcome: 'OBSERVED', observations: [
    { resolvedAt: '2026-12-01', groupId: 'g1' },
    { resolvedAt: '2026-12-01', groupId: 'g1' },
  ] }]), { count: 0, hasObservations: true })
})

test('cuenta solo observaciones pendientes de dictámenes OBSERVED', () => {
  assert.deepEqual(pendingObservations([
    review('OBSERVED'), review('OBSERVED'), review('OBSERVED', '2026-12-01'),
    review('ACCEPTED'), review('REJECTED'), review('APPROVED'), review('FINALIZED'),
  ]), { count: 2, hasObservations: true })
})

test('con observaciones OBSERVED resueltas conserva la pestaña sin pendientes', () => {
  assert.deepEqual(pendingObservations([
    review('OBSERVED', '2026-12-01'), review('OBSERVED', '2026-12-01'),
  ]), { count: 0, hasObservations: true })
})

test('sin observaciones en dictámenes OBSERVED no muestra el contador ni la pestaña', () => {
  for (const reviews of [[], [review('ACCEPTED'), review('REJECTED')],
    [review('APPROVED'), review('FINALIZED')],
    [{ outcome: 'OBSERVED', observations: [] }]]) {
    assert.deepEqual(pendingObservations(reviews), { count: 0, hasObservations: false })
  }
})
