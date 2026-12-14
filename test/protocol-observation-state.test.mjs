import test from 'node:test'
import assert from 'node:assert/strict'
import { observationStates, effectiveObservationStatus, canRespondToObservation, partitionObservations, initialProtocolTab, hasSubmissionInReview, protocolObservationItems, pendingCorrectionSummary, pendingCorrectionMessage, observationStateLabel } from '../src/features/protocolos/components/protocol-observation-state.ts'
import { canEditReview, pendingObservations, pendingObservationGroups } from '../src/features/protocolos/components/protocol-review-edit.ts'
import { registrationObservations } from '../src/features/protocolos/components/protocol-correction-submissions.ts'

const states = ['CREATED', 'PENDING_VERIFICATION', 'IN_DISCHARGE', 'REJECTED', 'CORRECTED']
const observation = status => ({ id: status, status, text: 'Revisar', resolvedAt: null, type: null, document: null, editableFields: [], requiresNewDocument: false })
test('los cinco estados tienen etiqueta y variante existente', () => {
  assert.deepEqual(states.map(state => observationStates[state].label), ['Creada', 'Pendiente de verificación', 'En descargo', 'Rechazada', 'Corregida'])
  assert.deepEqual(states.map(state => observationStates[state].variant), ['outline', 'secondary', 'secondary', 'destructive', 'default'])
})
test('el estado del servidor prevalece sobre la fecha; solo cuatro estados son activos', () => {
  const items = states.map(observation)
  const result = partitionObservations(items)
  assert.deepEqual(result.active.map(item => item.status), states.slice(0, 4))
  assert.deepEqual(result.history.map(item => item.status), ['CORRECTED'])
  assert.equal(effectiveObservationStatus({ status: 'REJECTED', resolvedAt: '2026-11-01' }), 'REJECTED')
  assert.equal(effectiveObservationStatus({ resolvedAt: null }), 'CREATED')
  assert.equal(effectiveObservationStatus({ resolvedAt: '2026-11-01' }), 'CORRECTED')
  assert.deepEqual(partitionObservations([]), { active: [], history: [] })
  assert.deepEqual(states.map(status => canRespondToObservation(observation(status))), [true, false, false, true, false])
})
test('pestaña inicial por estado y enlace de observación', () => {
  for (const status of ['OBSERVED', 'CIC_OBSERVED', 'CIEI_OBSERVED']) assert.equal(initialProtocolTab(status), 'observations')
  for (const status of ['CREATED', 'CIC_CORRECTED', 'FINALIZED']) {
    assert.equal(initialProtocolTab(status), 'information')
    assert.equal(initialProtocolTab(status, 'id'), 'observations')
  }
})
test('la pestaña inicial respeta el parámetro pestana de la URL', () => {
  assert.equal(initialProtocolTab('CREATED', null, 'observaciones'), 'observations')
  assert.equal(initialProtocolTab('CREATED', null, 'informacion'), 'information')
  assert.equal(initialProtocolTab('CREATED', null, 'historial'), 'history')
  assert.equal(initialProtocolTab('CREATED', null, 'otra'), 'information')
  assert.equal(initialProtocolTab('CREATED', null, null), 'information')
  assert.equal(initialProtocolTab('CIC_OBSERVED', null, 'informacion'), 'observations')
  assert.equal(initialProtocolTab('CREATED', 'id', 'historial'), 'observations')
})
test('detecta si hay una observación en revisión en algún envío', () => {
  assert.equal(hasSubmissionInReview([]), false)
  assert.equal(hasSubmissionInReview([{ observations: [] }]), false)
  assert.equal(hasSubmissionInReview([{ observations: [{ status: 'CREATED' }] }, { observations: [{ status: 'CORRECTED' }] }]), false)
  assert.equal(hasSubmissionInReview([{ observations: [{ status: 'CREATED' }] }, { observations: [{ status: 'IN_REVIEW' }] }]), true)
})
test('resume las correcciones pendientes y distingue el aviso completo del parcial', () => {
  const onlyReview = [observation('PENDING_VERIFICATION'), observation('IN_DISCHARGE'), observation('CORRECTED')]
  assert.deepEqual(pendingCorrectionSummary(onlyReview), { unanswered: 0, inReview: 2, total: 2, complete: true })
  assert.equal(pendingCorrectionMessage(pendingCorrectionSummary(onlyReview), 'CIEI'), 'Tu subsanación fue enviada. El CIEI la está verificando; no necesitas hacer nada por ahora.')

  const withPending = [observation('PENDING_VERIFICATION'), observation('CREATED'), observation('REJECTED')]
  assert.deepEqual(pendingCorrectionSummary(withPending), { unanswered: 2, inReview: 1, total: 3, complete: false })
  assert.equal(pendingCorrectionMessage(pendingCorrectionSummary(withPending), 'CIC'), 'Enviaste parte de la subsanación. Te faltan 2 observaciones por responder.')

  const one = [observation('IN_DISCHARGE'), observation('CREATED')]
  assert.equal(pendingCorrectionMessage(pendingCorrectionSummary(one), 'CIC'), 'Enviaste parte de la subsanación. Te falta 1 observación por responder.')

  assert.deepEqual(pendingCorrectionSummary([]), { unanswered: 0, inReview: 0, total: 0, complete: false })
  assert.equal(pendingCorrectionMessage(pendingCorrectionSummary([]), 'CIC'), null)
})
test('el contador fusiona documentos de una observación y separa sus estados', () => {
  const review = { id: 'r', outcome: 'OBSERVED', observations: [{ ...observation('CREATED'), id: 'a', groupId: 'g' }, { ...observation('CREATED'), id: 'b', groupId: 'g' }, { ...observation('CORRECTED'), id: 'c', groupId: 'g' }] }
  const items = protocolObservationItems([review])
  assert.equal(items.length, 2)
  assert.deepEqual(partitionObservations(items).active[0].memberIds, ['a', 'b'])
  assert.equal(partitionObservations(items).history.length, 1)
})
test('dictamen: únicamente CREATED es editable, los demás estados quedan fuera del payload', () => {
  const review = { id: 'r', outcome: 'OBSERVED', committee: 'CIC', observations: states.map(observation) }
  const user = { role: 'CIC' }
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user, review), true)
  assert.deepEqual(pendingObservations(review).map(item => item.id), ['CREATED'])
  assert.deepEqual(pendingObservationGroups(review).flatMap(item => item.memberIds), ['CREATED'])
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user, { ...review, observations: review.observations.slice(1) }), false)
  assert.deepEqual(registrationObservations('CIC_OBSERVED', [review], []).registrable.map(item => item.id), ['CREATED', 'REJECTED'])
})
test('el investigador lee CREATED como «Pendiente de subsanar»; personal y comité conservan «Creada»', () => {
  assert.equal(observationStateLabel('CREATED', 'researcher'), 'Pendiente de subsanar')
  assert.equal(observationStateLabel('CREATED', 'staff'), 'Creada')
  assert.equal(observationStates.CREATED.label, 'Creada')
  for (const status of ['PENDING_VERIFICATION', 'IN_DISCHARGE', 'REJECTED', 'CORRECTED']) {
    assert.equal(observationStateLabel(status, 'researcher'), observationStates[status].label)
    assert.equal(observationStateLabel(status, 'staff'), observationStates[status].label)
  }
})
