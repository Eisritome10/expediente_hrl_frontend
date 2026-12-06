import test from 'node:test'
import assert from 'node:assert/strict'
import { canMarkCorrected } from '../src/features/protocolos/components/protocol-correction-submissions.ts'
import { filterCorrectionSubmissions, sortCorrectionSubmissions, reviewReportAction, isReviewDialogLocked, reportForReviewAction, effectiveCorrectionObservationId, canReviewCorrectionSubmission, canRegisterCorrection, allowedRegisterResolutions } from '../src/features/protocolos/components/protocol-correction-submissions.ts'

for (const { roles, committeeReview, register, resolutions } of [
  { roles: ['SUPERADMIN'], committeeReview: ['CIC', 'CIEI'], register: ['CIC', 'CIEI'], resolutions: ['IN_REVIEW', 'ACCEPTED'] },
  { roles: ['ADMIN'], committeeReview: [], register: ['CIC', 'CIEI'], resolutions: ['IN_REVIEW'] },
  { roles: ['CIC'], committeeReview: ['CIC'], register: ['CIC'], resolutions: ['IN_REVIEW', 'ACCEPTED'] },
  { roles: ['CIEI'], committeeReview: ['CIEI'], register: ['CIEI'], resolutions: ['IN_REVIEW', 'ACCEPTED'] },
  { roles: ['INVESTIGADOR'], committeeReview: [], register: [], resolutions: [] },
  { roles: ['OTRO'], committeeReview: [], register: [], resolutions: [] },
  { roles: [], committeeReview: [], register: [], resolutions: [] },
  { roles: [null, undefined], committeeReview: [], register: [], resolutions: [] },
  { roles: ['ADMIN', 'CIC'], committeeReview: ['CIC'], register: ['CIC', 'CIEI'], resolutions: ['IN_REVIEW', 'ACCEPTED'] },
  { roles: ['ADMIN', 'CIEI'], committeeReview: ['CIEI'], register: ['CIC', 'CIEI'], resolutions: ['IN_REVIEW', 'ACCEPTED'] },
  { roles: ['ADMIN', 'SUPERADMIN'], committeeReview: ['CIC', 'CIEI'], register: ['CIC', 'CIEI'], resolutions: ['IN_REVIEW', 'ACCEPTED'] },
]) {
  test(`tabla de evaluar y registrar por rol: ${roles.join(',') || 'sin rol'}`, () => {
    const frozenRoles = Object.freeze([...roles])
    assert.deepEqual(allowedRegisterResolutions(frozenRoles), resolutions)
    for (const committee of ['CIC', 'CIEI']) {
      const status = `${committee}_OBSERVED`
      const observation = { committee, status: 'IN_REVIEW', resolvedAt: null }
      const canReview = committeeReview.includes(committee)
      assert.equal(canMarkCorrected(status, frozenRoles), canReview)
      assert.equal(canReviewCorrectionSubmission('staff', observation, status, frozenRoles), canReview)
      assert.equal(canRegisterCorrection(status, frozenRoles), register.includes(committee))
      assert.equal(canRegisterCorrection(status, frozenRoles) && allowedRegisterResolutions(frozenRoles).includes('IN_REVIEW'), register.includes(committee))
      assert.equal(canRegisterCorrection(status, frozenRoles) && canMarkCorrected(status, frozenRoles) && allowedRegisterResolutions(frozenRoles).includes('ACCEPTED'), canReview)
    }
    for (const status of [undefined, 'CREATED', 'CIC_CORRECTED', 'CIEI_CORRECTED', 'FINALIZED']) {
      assert.equal(canMarkCorrected(status, frozenRoles), false)
      assert.equal(canRegisterCorrection(status, frozenRoles), false)
    }
  })
}

test('el cierre solo se bloquea mientras hay un envío en curso con informe', () => {
  const report = new File(['informe'], 'informe.pdf')
  for (const busy of [false, true]) {
    assert.equal(isReviewDialogLocked(busy, null), false)
    assert.equal(isReviewDialogLocked(busy, report), busy)
  }
})

test('solo observar envía el informe seleccionado', () => {
  const report = new File(['informe'], 'informe.pdf')
  assert.equal(reportForReviewAction('observe', report), report)
  assert.equal(reportForReviewAction('approve', report), null)
  assert.equal(reportForReviewAction('observe', null), null)
  assert.equal(reportForReviewAction('approve', null), null)
})

test('sin observaciones conserva el id recibido, incluidos valores ausentes y vacíos', () => {
  for (const id of [undefined, null, '', 'a']) assert.equal(effectiveCorrectionObservationId([], id), id)
})

test('resuelve la selección explícita sin sustituir ids obsoletos, nulos o vacíos', () => {
  const items = [{ observationId: 'a' }, { observationId: 'b' }]
  assert.equal(effectiveCorrectionObservationId(items, 'b'), 'b')
  for (const id of ['missing', null, '']) assert.equal(effectiveCorrectionObservationId(items, id), undefined)
  assert.equal(effectiveCorrectionObservationId([{ observationId: 'a' }], null), undefined)
  assert.equal(effectiveCorrectionObservationId([{ observationId: '' }], ''), '')
  assert.equal(effectiveCorrectionObservationId([{ observationId: 1 }], '1'), undefined)
})

test('solo infiere una observación seleccionable cuando el id es undefined', () => {
  assert.equal(effectiveCorrectionObservationId([{ observationId: 'a' }], undefined), 'a')
  assert.equal(effectiveCorrectionObservationId([{}, { observationId: '' }, { observationId: 'a' }], undefined), 'a')
  for (const items of [[{}], [{ observationId: '' }], [{ observationId: 'a' }, { observationId: 'b' }], [{ observationId: 'a' }, { observationId: 'a' }]]) {
    assert.equal(effectiveCorrectionObservationId(items, undefined), undefined)
  }
})

test('permite revisar al comité correspondiente o superadministrador en la etapa observada', () => {
  for (const committee of ['CIC', 'CIEI']) {
    const observation = { committee, status: 'IN_REVIEW', resolvedAt: null }
    for (const roles of [[committee], ['SUPERADMIN'], [null, undefined, 'ADMIN', committee]]) {
      assert.equal(canReviewCorrectionSubmission('staff', observation, `${committee}_OBSERVED`, roles), true)
    }
    assert.equal(canReviewCorrectionSubmission('staff', { ...observation, resolvedAt: '' }, `${committee}_OBSERVED`, [committee]), true)
  }
})

test('deniega la revisión al fallar cualquier condición y conserva comparaciones estrictas', () => {
  const observation = { committee: 'CIC', status: 'IN_REVIEW', resolvedAt: null }
  const cases = [
    ['mine', observation, 'CIC_OBSERVED', ['SUPERADMIN']],
    [new String('staff'), observation, 'CIC_OBSERVED', ['CIC']],
    ...['ACCEPTED', 'REJECTED', 'SUPERSEDED', new String('IN_REVIEW')].map((status) => ['staff', { ...observation, status }, 'CIC_OBSERVED', ['CIC']]),
    ['staff', { ...observation, resolvedAt: '2026-01-01' }, 'CIC_OBSERVED', ['CIC']],
    ...[undefined, 'CIEI_OBSERVED', 'CIC_CORRECTED', 'FINALIZED', new String('CIC_OBSERVED')].map((status) => ['staff', observation, status, ['SUPERADMIN']]),
    ...[[], ['CIEI'], ['ADMIN'], ['INVESTIGADOR'], [null, undefined], [new String('CIC')], [new String('SUPERADMIN')]].map((roles) => ['staff', observation, 'CIC_OBSERVED', roles]),
  ]
  for (const args of cases) assert.equal(canReviewCorrectionSubmission(...args), false)
})

const submissions = Object.freeze([
  { id: 'old', createdAt: '2026-01-01T10:00:00Z', observations: [{ id: 'a' }, { id: 'b' }] },
  { id: 'other', createdAt: '2026-03-01T10:00:00Z', observations: [{ id: 'c' }] },
  { id: 'new', createdAt: '2026-02-01T10:00:00Z', observations: [{ id: 'a' }] },
])

test('ordena por fecha descendente sin modificar la entrada', () => {
  assert.deepEqual(sortCorrectionSubmissions(submissions).map((item) => item.id), ['other', 'new', 'old'])
  assert.deepEqual(submissions.map((item) => item.id), ['old', 'other', 'new'])
  assert.deepEqual(sortCorrectionSubmissions([]), [])
})

test('filtra solo por id efectivo y conserva subsanaciones con varias citas', () => {
  assert.deepEqual(filterCorrectionSubmissions(submissions, 'a').map((item) => item.id), ['new', 'old'])
  assert.deepEqual(filterCorrectionSubmissions(submissions, 'b').map((item) => item.id), ['old'])
  for (const id of [undefined, null, '', 'missing']) assert.deepEqual(filterCorrectionSubmissions(submissions, id), [])
})

test('reemplaza solo el informe vigente del mismo dictamen', () => {
  const report = { kind: 'REVIEW_REPORT', reviewId: 'r', current: true }
  assert.equal(reviewReportAction([report], 'r'), 'Reemplazar informe')
  for (const files of [[], [{ ...report, current: false }], [{ ...report, reviewId: 'other' }], [{ ...report, kind: 'PROTOCOL' }]]) {
    assert.equal(reviewReportAction(files, 'r'), 'Adjuntar informe')
  }
})
