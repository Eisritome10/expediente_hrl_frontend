import test from 'node:test'
import assert from 'node:assert/strict'
import { buildJourney, formatJourneyStageDate } from '../src/features/protocolos/components/protocol-journey.ts'

const protocol = (overrides = {}) => ({
  status: 'CIEI_OBSERVED',
  stage: 'OBSERVED',
  receptionDate: '2026-01-01T00:00:00.000Z',
  reviews: [{ outcome: 'APPROVED', createdAt: '2026-02-01T00:00:00.000Z' }],
  ...overrides,
})

test('registro y revisión muestran el 05 de diciembre en Lima sin invertir los días del recorrido', () => {
  const journey = buildJourney(protocol({
    createdAt: '2026-12-06T02:03:00Z',
    receptionDate: '2026-12-06T00:00:00.000Z',
    reviews: [{ outcome: 'APPROVED', createdAt: '2026-12-06T01:00:00Z' }],
  }))
  assert.deepEqual(journey.stages.map(({ id }) => id), ['registered', 'clinical', 'ethics', 'concluded'])
  const [registered, clinical] = journey.stages
  assert.equal(registered.completedAt, '2026-12-06T02:03:00Z')
  assert.equal(registered.completedAtKind, 'instant')
  assert.equal(clinical.completedAtKind, 'instant')
  assert.equal(formatJourneyStageDate(registered), '05 dic. 2026')
  assert.equal(formatJourneyStageDate(clinical), '05 dic. 2026')
})

test('los instantes a medianoche UTC también se convierten a Lima en el recorrido', () => {
  const journey = buildJourney(protocol({
    createdAt: '2026-12-06T00:00:00.000Z',
    reviews: [{ outcome: 'APPROVED', createdAt: '2026-12-06T00:00:00Z' }],
  }))
  assert.deepEqual(journey.stages.slice(0, 2).map(formatJourneyStageDate), ['05 dic. 2026', '05 dic. 2026'])
})

test('sin instante de creación, Registro conserva el día de calendario de recepción', () => {
  for (const receptionDate of ['2026-12-06', '2026-12-06T00:00:00.000Z']) {
    const [registered] = buildJourney(protocol({ receptionDate })).stages
    assert.equal(registered.completedAtKind, 'date')
    assert.equal(formatJourneyStageDate(registered), '06 dic. 2026')
  }
})

test('describe los cambios pendientes sin prometer un envío cuando no corresponde', () => {
  const journey = buildJourney(protocol())

  assert.equal(
    journey.detail,
    'El Comité de Ética en Investigación pidió cambios. Revisa las observaciones en la pestaña «Observaciones»; el investigador principal puede enviar el documento corregido de las que estén pendientes de corrección.',
  )
  assert.equal(journey.needsAction, true)
})

for (const [status, committee] of [
  ['CIC_OBSERVED', 'Comité de Investigación Científica (CIC)'],
  ['CIEI_OBSERVED', 'Comité de Ética en Investigación'],
]) {
  const observedProtocol = () => protocol({ status, reviews: [] })

  test(`${status}: conserva el aviso actual para el investigador principal y por defecto`, () => {
    const journey = buildJourney(observedProtocol(), true)

    assert.equal(journey.needsAction, true)
    assert.equal(
      journey.detail,
      `El ${committee} pidió cambios. Revisa las observaciones en la pestaña «Observaciones»; el investigador principal puede enviar el documento corregido de las que estén pendientes de corrección.`,
    )
    assert.deepEqual(buildJourney(observedProtocol()), journey)
  })

  test(`${status}: indica al coinvestigador que solo el principal puede enviar la subsanación`, () => {
    const journey = buildJourney(observedProtocol(), false)

    assert.equal(journey.needsAction, true)
    assert.equal(
      journey.detail,
      `El ${committee} pidió cambios. Revisa las observaciones en la pestaña «Observaciones». Solo el investigador principal puede enviar la subsanación.`,
    )
    assert.deepEqual(journey, { ...buildJourney(observedProtocol()), detail: journey.detail })
  })
}
