import test from 'node:test'
import assert from 'node:assert/strict'
import { pendingReviews } from '../src/features/protocolos/components/pending-reviews.ts'
const review = (id, committee, outcome, observations) => ({ id, committee, outcome, observations })
const observation = (id, resolvedAt = null) => ({ id, resolvedAt })
test('muestra todas las observaciones pendientes de la etapa activa', () => {
  const reviews = [review('a', 'CIEI', 'OBSERVED', [observation('uno'), observation('dos')]), review('b', 'CIEI', 'OBSERVED', [observation('tres')]), review('other', 'CIC', 'OBSERVED', [observation('cuatro')])]
  assert.deepEqual(pendingReviews('CIEI_OBSERVED', reviews).flatMap((item) => item.observations.map((o) => o.id)), ['uno', 'dos', 'tres'])
})
test('oculta solo las observaciones ya subsanadas y las etapas inactivas', () => {
  const reviews = [review('a', 'CIEI', 'OBSERVED', [observation('uno', '2026-01-05T00:00:00Z'), observation('dos')])]
  assert.deepEqual(pendingReviews('CIEI_OBSERVED', reviews).flatMap((item) => item.observations.map((o) => o.id)), ['dos'])
  assert.deepEqual(pendingReviews('CIEI_CORRECTED', reviews), [])
})
