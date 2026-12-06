import test from 'node:test'
import assert from 'node:assert/strict'
import { attemptLabels, countPendingCorrections, latestRejection, observationStatus, pendingAfterRejectionLabel } from '../src/features/protocolos/components/observation-status.ts'
import { countObservationGroups } from '../src/features/protocolos/components/observation-groups.ts'
import { mergeObservationGroups } from '../src/features/protocolos/components/observation-merge.ts'
const attempt = (id, createdAt, status) => ({ id, createdAt, observations: [{ id: 'o1', status }] })

test('una observación con 2 documentos cuenta 1, cruda o ya fusionada', () => {
  const observations = ['o1', 'o2'].map((id, index) => ({
    id, text: 'Corregir ambos documentos', groupId: 'grupo-1', resolvedAt: null,
    document: { fileId: `file-${index}`, documentName: `Documento ${index}`, version: 1 },
  }))
  for (const input of [observations, mergeObservationGroups(observations)]) {
    assert.deepEqual(countPendingCorrections(input, []), { pending: countObservationGroups(observations), inReview: 0 })
    assert.deepEqual(countPendingCorrections(input, [attempt('a', '2026-11-01', 'IN_REVIEW')]), { pending: 0, inReview: 1 })
    assert.deepEqual(countPendingCorrections(input, [attempt('a', '2026-11-01', 'REJECTED')]), { pending: 1, inReview: 0 })
  }
  const resolved = observations.map(o => ({ ...o, resolvedAt: '2026-11-03' }))
  assert.deepEqual(countPendingCorrections(resolved, []), { pending: 0, inReview: 0 })
})

test('el grupo toma el estado del primer miembro con id', () => {
  const observations = [null, 'o1', 'o2'].map(id => ({ id, text: 'Pedido', groupId: 'g', resolvedAt: null }))
  const submissions = [attempt('a', '2026-11-01', 'IN_REVIEW')]
  assert.deepEqual(countPendingCorrections(observations, submissions), { pending: 0, inReview: 1 })
  assert.deepEqual(countPendingCorrections(mergeObservationGroups(observations), submissions), { pending: 0, inReview: 1 })
  const separate = observations.map(o => ({ ...o, groupId: null }))
  const counts = countPendingCorrections(separate, submissions)
  assert.equal(counts.pending + counts.inReview, countObservationGroups(separate))
})
const rejection = (id, createdAt, reviewedAt, fields = {}) => ({
  ...attempt(id, createdAt, 'REJECTED'),
  observations: [{ id: 'o1', status: 'REJECTED', reviewedAt, reviewComment: 'Corrige el documento.\nAdjunta la versión completa.', reviewerName: 'Revisora', report: { id: 'report-1' }, ...fields }],
})

test('latestRejection sin rechazos, para otra observación o con id null devuelve null', () => {
  assert.equal(latestRejection('o1', []), null)
  assert.equal(latestRejection('o1', [attempt('a', '2026-11-01', 'IN_REVIEW')]), null)
  assert.equal(latestRejection('o2', [rejection('a', '2026-11-01', '2026-11-02')]), null)
  assert.equal(latestRejection(null, [rejection('a', '2026-11-01', '2026-11-02')]), null)
})

test('latestRejection devuelve motivo, revisor, fecha e informe del rechazo', () => {
  assert.deepEqual(latestRejection('o1', [rejection('a', '2026-11-01', '2026-11-02')]), {
    decidedAt: '2026-11-02', reviewerName: 'Revisora',
    comment: 'Corrige el documento.\nAdjunta la versión completa.', reportFileId: 'report-1',
  })
})

test('latestRejection ordena por revisión aunque los envíos lleguen desordenados', () => {
  const recent = rejection('a', '2026-11-01', '2026-11-05', { reviewComment: 'Último rechazo' })
  const old = rejection('b', '2026-11-02', '2026-11-03')
  for (const submissions of [[recent, old], [old, recent]]) {
    assert.equal(latestRejection('o1', submissions).comment, 'Último rechazo')
  }
})

test('latestRejection usa createdAt sin reviewedAt y desempata por id', () => {
  const old = rejection('a', '2026-11-01', '2026-11-02')
  const recent = rejection('b', '2026-11-03', null, { reviewComment: 'Más reciente' })
  assert.equal(latestRejection('o1', [recent, old]).comment, 'Más reciente')
  assert.equal(latestRejection('o1', [recent]).decidedAt, '2026-11-03')
  const tied = rejection('c', '2026-11-03', null, { reviewComment: 'Desempate' })
  assert.equal(latestRejection('o1', [tied, recent]).comment, 'Desempate')
})

test('latestRejection oculta el rechazo tras aceptación o reenvío en revisión', () => {
  const rejected = rejection('a', '2026-11-01', '2026-11-04')
  for (const status of ['ACCEPTED', 'IN_REVIEW']) {
    const next = attempt('b', '2026-11-03', status)
    assert.equal(latestRejection('o1', [next, rejected]), null)
    assert.equal(latestRejection('o1', [rejected, next]), null)
  }
})

test('latestRejection conserva el rechazo tras un intento anterior aceptado o en revisión', () => {
  for (const status of ['ACCEPTED', 'IN_REVIEW', 'SUPERSEDED']) {
    assert.equal(latestRejection('o1', [attempt('a', '2026-11-01', status), rejection('b', '2026-11-03', '2026-11-04')]).decidedAt, '2026-11-04')
  }
})

test('latestRejection normaliza comentario, revisor e informe ausentes a null', () => {
  assert.deepEqual(latestRejection('o1', [rejection('a', '2026-11-01', null, { reviewComment: null, reviewerName: null, report: null })]), {
    decidedAt: '2026-11-01', reviewerName: null, comment: null, reportFileId: null,
  })
})

test('vocabulario de intentos y pendiente tras rechazo', () => {
  assert.equal(attemptLabels.ACCEPTED, 'Aceptada')
  assert.equal(attemptLabels.REJECTED, 'Rechazada')
  assert.equal(pendingAfterRejectionLabel, 'Requiere nueva corrección')
})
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
