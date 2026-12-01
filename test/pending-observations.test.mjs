import test from 'node:test'
import assert from 'node:assert/strict'
import { pendingObservations } from '../src/features/protocolos/utils/pending-observations.ts'

const review = (outcome, resolvedAt = null) => ({ outcome, observations: [{ resolvedAt }] })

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
