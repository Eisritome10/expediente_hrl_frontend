import test from 'node:test'
import assert from 'node:assert/strict'
import { buildJourney, formatJourneyStageDate, staffJourneyProtocol } from '../src/features/protocolos/components/protocol-journey.ts'

const protocol = (overrides = {}) => ({
  status: 'CIEI_OBSERVED',
  stage: 'OBSERVED',
  receptionDate: '2026-01-01T00:00:00.000Z',
  reviews: [{ outcome: 'APPROVED', createdAt: '2026-02-01T00:00:00.000Z' }],
  ...overrides,
})

test('el adaptador de staff conserva etapas y fechas del investigador para OADI y comités', () => {
  for (const [status, stage, currentCommittee] of [
    ['CREATED', 'CREATED', 'CIC'], ['CIC_OBSERVED', 'OBSERVED', 'CIC'],
    ['CIC_CORRECTED', 'CLEAR', 'CIC'], ['CREATED', 'CLEAR', 'CIEI'],
    ['CIEI_OBSERVED', 'OBSERVED', 'CIEI'], ['CIEI_CORRECTED', 'CLEAR', 'CIEI'],
    ['FINALIZED', 'FINALIZED', null],
  ]) {
    const detail = protocol({ status, stage, currentCommittee, createdAt: '2026-01-01T18:00:00Z', reviews: [] })
    const reviews = currentCommittee === 'CIC' ? [] : [
      { committee: 'CIC', outcome: 'APPROVED', createdAt: '2026-02-01T18:00:00Z' },
      ...(status === 'FINALIZED' ? [{ committee: 'CIEI', outcome: 'FINALIZED', createdAt: '2026-03-01T18:00:00Z' }] : []),
    ]
    const adapted = staffJourneyProtocol(detail, reviews)
    const staff = buildJourney(adapted, true, 'staff')
    const researcher = buildJourney({ ...detail, reviews })
    assert.deepEqual(staff.stages, researcher.stages)
    assert.equal(staff.currentIndex, researcher.currentIndex)
    assert.equal(staff.headline, researcher.headline)
    assert.equal(staff.needsAction, researcher.needsAction)
    assert.equal(staff.concluded, researcher.concluded)
    assert.doesNotMatch(staff.detail, /tu protocolo|No necesitas|puede enviar/)
    assert.equal(staff.stages[1].completedAt, currentCommittee === 'CIC' ? null : reviews[0].createdAt)
    assert.equal(staff.stages[3].completedAt, status === 'FINALIZED' ? reviews[1].createdAt : null)
  }
})

test('staff deriva CIEI del comité actual aun sin dictámenes cargados y no inventa fechas', () => {
  const detail = protocol({ status: 'CREATED', stage: 'CLEAR', currentCommittee: 'CIEI', reviews: undefined })
  const journey = buildJourney(staffJourneyProtocol(detail), true, 'staff')
  assert.equal(journey.currentIndex, 2)
  assert.equal(journey.stages[1].state, 'done')
  assert.equal(journey.stages[1].completedAt, null)
  assert.equal(formatJourneyStageDate(journey.stages[0]), '01 ene. 2026')
})

test('staff usa dictámenes embebidos y filtra fechas por comité y resultado', () => {
  const reviews = [
    { committee: 'CIC', outcome: 'APPROVED', createdAt: '2026-02-01T18:00:00Z' },
    { committee: 'CIC', outcome: 'APPROVED', createdAt: '2026-02-02T18:00:00Z' },
    { committee: 'CIEI', outcome: 'APPROVED', createdAt: '2026-02-03T18:00:00Z' },
    { committee: 'CIEI', outcome: 'FINALIZED', createdAt: '2026-03-01T18:00:00Z' },
    { committee: 'CIC', outcome: 'FINALIZED', createdAt: '2026-03-02T18:00:00Z' },
  ]
  const adapted = staffJourneyProtocol(protocol({ status: 'FINALIZED', stage: 'FINALIZED', currentCommittee: null, reviews }))
  const journey = buildJourney(adapted, true, 'staff')
  assert.equal(journey.stages[1].completedAt, reviews[1].createdAt)
  assert.equal(journey.stages[2].completedAt, reviews[3].createdAt)
  assert.equal(journey.stages[3].completedAt, reviews[3].createdAt)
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
    'El Comité de Ética en Investigación pidió cambios. Corrige las observaciones y envía tu subsanación.',
  )
  assert.equal(journey.needsAction, true)
})

for (const [status, committee] of [
  ['CIC_OBSERVED', 'Comité de Investigación Científica (CIC)'],
  ['CIEI_OBSERVED', 'Comité de Ética en Investigación'],
]) {
  const observedProtocol = (overrides = {}) => protocol({ status, reviews: [], ...overrides })

  test(`${status}: conserva el aviso actual para el investigador principal y por defecto`, () => {
    const journey = buildJourney(observedProtocol(), true)

    assert.equal(journey.needsAction, true)
    assert.equal(
      journey.detail,
      `El ${committee} pidió cambios. Corrige las observaciones y envía tu subsanación.`,
    )
    assert.deepEqual(buildJourney(observedProtocol()), journey)
  })

  test(`${status}: indica al coinvestigador que solo el principal puede enviar la subsanación`, () => {
    const journey = buildJourney(observedProtocol(), false)

    assert.equal(journey.needsAction, true)
    assert.equal(
      journey.detail,
      `El ${committee} pidió cambios. Solo el investigador principal puede enviar la subsanación.`,
    )
    assert.equal(journey.nextStep, 'Esperar a que el investigador principal envíe la subsanación')
    assert.deepEqual(journey, { ...buildJourney(observedProtocol()), detail: journey.detail, nextStep: journey.nextStep })
  })

  test(`${status}: con subsanación enviada el investigador no necesita hacer nada, sea o no principal`, () => {
    for (const isPrincipal of [true, false]) {
      const journey = buildJourney(observedProtocol({ hasPendingSubmission: true }), isPrincipal)

      assert.equal(journey.needsAction, true)
      assert.equal(
        journey.detail,
        `Tu subsanación fue enviada. El ${committee} la está verificando; no necesitas hacer nada por ahora.`,
      )
      assert.equal(journey.nextStep, `Evaluación de la subsanación por el ${committee}`)
    }
  })

  test(`${status}: el personal conserva su copy de subsanación pendiente`, () => {
    const journey = buildJourney(observedProtocol({ hasPendingSubmission: true }), true, 'staff')

    assert.equal(journey.detail, `El investigador envió una subsanación pendiente de verificación del ${committee}.`)
    assert.equal(journey.nextStep, `Evaluar la subsanación en «Observaciones» para continuar con el ${committee}`)
  })
}
