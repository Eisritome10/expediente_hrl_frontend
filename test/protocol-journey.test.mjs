import test from 'node:test'
import assert from 'node:assert/strict'
import { buildJourney } from '../src/features/protocolos/components/protocol-journey.ts'

const protocol = (overrides = {}) => ({
  status: 'CIEI_OBSERVED',
  stage: 'OBSERVED',
  receptionDate: '2026-01-01T00:00:00.000Z',
  reviews: [{ outcome: 'APPROVED', createdAt: '2026-02-01T00:00:00.000Z' }],
  ...overrides,
})

test('describe los cambios pendientes sin prometer un envío cuando no corresponde', () => {
  const journey = buildJourney(protocol())

  assert.equal(
    journey.detail,
    'El Comité de Ética en Investigación pidió cambios. Revisa las observaciones en la pestaña «Observaciones»; el investigador principal puede enviar el documento corregido de las que estén pendientes de corrección.',
  )
  assert.equal(journey.needsAction, true)
})
