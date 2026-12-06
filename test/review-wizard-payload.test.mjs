import test from 'node:test'
import assert from 'node:assert/strict'
import { buildReviewDraftPayload, reviewPayloadsEqual, restoreReviewDraft } from '../src/features/protocolos/components/review-wizard-payload.ts'
import { newReviewObservation } from '../src/features/protocolos/components/review-wizard-model.ts'

function payload() {
  return {
    observations: [{ ...newReviewObservation('key'), typeId: 't1', text: '  Texto sin terminar  ', fileIds: ['f1', 'old'], requestedDocuments: ['CONSENTIMIENTO'], editableFields: ['title'] }],
    step: 'report', maxStep: 'summary',
  }
}

test('construcción conserva datos incluso con toggles apagados y copia todas las listas', () => {
  const source = payload()
  const built = buildReviewDraftPayload(source)
  assert.deepEqual(built, { ...source, observations: source.observations.map((obs) => ({ ...obs, enableFields: false, editableFields: [] })) })
  assert.notEqual(built.observations, source.observations)
  assert.notEqual(built.observations[0], source.observations[0])
  for (const field of ['fileIds', 'requestedDocuments', 'editableFields']) {
    assert.notEqual(built.observations[0][field], source.observations[0][field])
    built.observations[0][field].push('changed')
    assert.equal(source.observations[0][field].includes('changed'), false)
  }
})

test('maxStep nunca queda detrás de step', () => {
  assert.equal(buildReviewDraftPayload({ ...payload(), step: 'summary', maxStep: 'observations' }).maxStep, 'summary')
  assert.equal(buildReviewDraftPayload({ ...payload(), step: 'observations', maxStep: 'report' }).maxStep, 'report')
})

test('igualdad compara todo el estado persistido sin depender del orden de propiedades', () => {
  const source = payload()
  assert.equal(reviewPayloadsEqual(source, structuredClone(source)), true)
  const reordered = structuredClone(source)
  reordered.observations[0] = Object.fromEntries(Object.entries(reordered.observations[0]).reverse())
  assert.equal(reviewPayloadsEqual(source, reordered), true)
  for (const field of ['step', 'maxStep']) {
    assert.equal(reviewPayloadsEqual(source, { ...source, [field]: 'observations' }), false)
  }
  for (const [field, value] of Object.entries({ key: 'other', typeId: 't2', text: 'Otro', modifyDocuments: true, addDocuments: true, fileIds: ['f2'], requestedDocuments: ['OTRO'] })) {
    const changed = structuredClone(source)
    changed.observations[0][field] = value
    assert.equal(reviewPayloadsEqual(source, changed), false, field)
  }
  assert.equal(reviewPayloadsEqual(source, { ...source, observations: [] }), false)
  const multiple = { ...source, observations: [...source.observations, newReviewObservation('2')] }
  assert.equal(reviewPayloadsEqual(multiple, { ...multiple, observations: [...multiple.observations].reverse() }), false)
})

test('restauración descarta archivos obsoletos y tipo desconocido, sin mutar el origen', () => {
  const source = payload()
  const snapshot = structuredClone(source)
  const restored = restoreReviewDraft(source, { typeIds: ['t2'], fileIds: ['f1'] })
  assert.equal(restored.dropped, true)
  assert.deepEqual(restored.observations[0], { ...source.observations[0], typeId: '', fileIds: ['f1'], enableFields: false, editableFields: [] })
  assert.equal(restored.step, 'report')
  assert.equal(restored.maxStep, 'summary')
  assert.deepEqual(source, snapshot)
  restored.observations[0].requestedDocuments.push('OTRO')
  assert.deepEqual(source, snapshot)
})

test('restauración de borrador antiguo conserva solo la primera observación sin mutar el origen', () => {
  const source = payload()
  source.observations.push({ ...newReviewObservation('second'), typeId: 't1', text: 'Segunda observación' })
  const snapshot = structuredClone(source)
  const restored = restoreReviewDraft(source, { typeIds: ['t1'], fileIds: ['f1', 'old'] })
  assert.equal(restored.observations.length, 1)
  assert.deepEqual(restored.observations[0], { ...snapshot.observations[0], enableFields: false, editableFields: [] })
  assert.equal(restored.dropped, true)
  assert.equal(restored.step, source.step)
  assert.equal(restored.maxStep, source.maxStep)
  assert.deepEqual(source, snapshot)
  restored.observations[0].fileIds.push('changed')
  assert.deepEqual(source, snapshot)
})

test('restauración distingue catálogo pendiente null y catálogo vacío', () => {
  const source = payload()
  const pending = restoreReviewDraft(source, { typeIds: null, fileIds: ['f1', 'old'] })
  assert.equal(pending.dropped, false)
  assert.equal(pending.observations[0].typeId, 't1')
  const empty = restoreReviewDraft(source, { typeIds: [], fileIds: [] })
  assert.equal(empty.dropped, true)
  assert.equal(empty.observations[0].typeId, '')
  assert.deepEqual(empty.observations[0].fileIds, [])
  assert.equal(restoreReviewDraft(source, { typeIds: ['t1'], fileIds: ['f1', 'old'] }).dropped, false)
  assert.equal(restoreReviewDraft(source, { typeIds: null, fileIds: [] }).dropped, true)
  const blank = { ...source, observations: [newReviewObservation('blank')] }
  assert.equal(restoreReviewDraft(blank, { typeIds: [], fileIds: [] }).dropped, false)
})

test('lista vacía restaura una observación vacía con clave estable y sin descarte', () => {
  const empty = { observations: [], step: 'observations', maxStep: 'observations' }
  const restored = restoreReviewDraft(empty, { typeIds: [], fileIds: [] })
  assert.equal(restored.observations.length, 1)
  assert.ok(restored.observations[0].key)
  assert.deepEqual(restored.observations[0], newReviewObservation(restored.observations[0].key))
  assert.equal(restored.dropped, false)
  assert.deepEqual(restoreReviewDraft(empty, { typeIds: null, fileIds: [] }), restored)
})

test('descarta la habilitacion antigua de campos al guardar y restaurar un dictamen', () => {
  const source = payload()
  source.observations[0].enableFields = true
  source.observations[0].editableFields = ['title', 'studyDesign']
  const built = buildReviewDraftPayload(source)
  const restored = restoreReviewDraft(source, { typeIds: ['t1'], fileIds: ['f1', 'old'] })
  for (const result of [built, restored]) {
    assert.equal(result.observations[0].enableFields, false)
    assert.deepEqual(result.observations[0].editableFields, [])
  }
  assert.equal(source.observations[0].enableFields, true)
  assert.deepEqual(source.observations[0].editableFields, ['title', 'studyDesign'])
})
