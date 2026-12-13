import test from 'node:test'
import assert from 'node:assert/strict'
import {
  REVIEW_STEP_ORDER, REVIEW_STEP_LABELS, reviewStepValidity, reviewStepperStates,
  reviewStepForErrorCode, clampReviewStep, nextReviewStep, prevReviewStep, reviewShortcut,
} from '../src/features/protocolos/components/review-wizard-steps.ts'
import { correctionShortcut } from '../src/features/protocolos/components/correction-wizard-steps.ts'
import { newReviewObservation, validateWizardObservations } from '../src/features/protocolos/components/review-wizard-model.ts'

function obs(overrides = {}) {
  return { ...newReviewObservation('o1'), typeId: 't1', text: 'Corregir el protocolo', ...overrides }
}

test('orden, etiquetas, navegación y extremos', () => {
  assert.deepEqual(REVIEW_STEP_ORDER, ['observations', 'requests', 'report', 'summary'])
  assert.deepEqual(REVIEW_STEP_LABELS, { observations: 'Observaciones', requests: 'Documentos', report: 'Informe', summary: 'Resumen y envío' })
  for (const [index, step] of REVIEW_STEP_ORDER.entries()) {
    assert.equal(clampReviewStep(step), step)
    assert.equal(nextReviewStep(step), REVIEW_STEP_ORDER[index + 1] ?? null)
    assert.equal(prevReviewStep(step), REVIEW_STEP_ORDER[index - 1] ?? null)
  }
  for (const step of ['', null, undefined, 'unknown', 'documents']) {
    assert.equal(clampReviewStep(step), 'observations')
    assert.equal(nextReviewStep(step), 'requests')
    assert.equal(prevReviewStep(step), null)
  }
})

test('validez separa tipo y texto de documentos y campos en todas las observaciones', () => {
  for (const patch of [{ typeId: '' }, { text: ' ' }, { text: 'x'.repeat(1701) }]) {
    const observations = [obs(), obs(patch)]
    assert.equal(reviewStepValidity({ step: 'observations', observations }), 'invalid')
    assert.equal(reviewStepValidity({ step: 'requests', observations }), 'valid')
    assert.equal(reviewStepValidity({ step: 'summary', observations }), 'invalid')
  }
  for (const patch of [{ modifyDocuments: true }, { addDocuments: true }]) {
    const observations = [obs(), obs(patch)]
    assert.equal(reviewStepValidity({ step: 'observations', observations }), 'valid')
    assert.equal(reviewStepValidity({ step: 'requests', observations }), 'invalid')
    assert.equal(reviewStepValidity({ step: 'summary', observations }), 'invalid')
  }
  const mixed = [obs({ text: '', modifyDocuments: true })]
  for (const step of ['observations', 'requests', 'summary']) {
    assert.equal(reviewStepValidity({ step, observations: mixed }), 'invalid')
  }
  assert.equal(reviewStepValidity({ step: 'report', observations: mixed, reportError: 'Error de subida' }), 'valid')
})

test('solicitudes opcionales y listas conservadas apagadas no bloquean; resumen valida todo', () => {
  const valid = obs({ fileIds: ['f'], requestedDocuments: ['DOC'], editableFields: ['unknown'] })
  const complete = obs({ modifyDocuments: true, fileIds: ['f'], addDocuments: true, requestedDocuments: ['DOC'], enableFields: true, editableFields: ['title'] })
  for (const observations of [[obs()], [valid], [complete]]) {
    for (const step of REVIEW_STEP_ORDER) assert.equal(reviewStepValidity({ step, observations, reportError: 'Error de subida' }), 'valid')
  }
  assert.equal(reviewStepValidity({ step: 'observations', observations: [] }), 'invalid')
  assert.equal(reviewStepValidity({ step: 'requests', observations: [] }), 'valid')
  const twenty = obs({ modifyDocuments: true, fileIds: Array.from({ length: 20 }, (_, i) => `f${i}`) })
  for (const observations of [[], [twenty], [twenty, obs()]]) {
    assert.equal(reviewStepValidity({ step: 'summary', observations }), validateWizardObservations(observations) ? 'invalid' : 'valid')
  }
  for (const step of ['observations', 'requests']) assert.equal(reviewStepValidity({ step, observations: [twenty, obs()] }), 'valid')
})

test('sin blocklist un nombre vigente o ya pedido no bloquea las solicitudes ni el resumen', () => {
  const repeated = obs({ addDocuments: true, requestedDocuments: ['Consentimiento Informado'] })
  assert.equal(reviewStepValidity({ step: 'observations', observations: [repeated] }), 'valid')
  assert.equal(reviewStepValidity({ step: 'requests', observations: [repeated] }), 'valid')
  assert.equal(reviewStepValidity({ step: 'summary', observations: [repeated] }), 'valid')
  assert.equal(reviewStepValidity({ step: 'requests', observations: [obs({ addDocuments: true, requestedDocuments: ['Libre'] })] }), 'valid')
  assert.equal(reviewStepValidity({ step: 'summary', observations: [obs({ addDocuments: true, requestedDocuments: ['Libre'] })] }), 'valid')
})

test('blocklist marca BLOCKED y bloquea solicitudes y resumen', () => {
  const blocklist = { existing: ['CONSENTIMIENTO INFORMADO'], pending: [] }
  const blocked = obs({ addDocuments: true, requestedDocuments: ['Consentimiento Informado'] })
  assert.equal(reviewStepValidity({ step: 'observations', observations: [blocked], blocklist }), 'valid')
  assert.equal(reviewStepValidity({ step: 'requests', observations: [blocked], blocklist }), 'invalid')
  assert.equal(reviewStepValidity({ step: 'summary', observations: [blocked], blocklist }), 'invalid')
  assert.equal(reviewStepValidity({ step: 'requests', observations: [blocked] }), 'valid')
  assert.equal(reviewStepValidity({ step: 'summary', observations: [blocked] }), 'valid')
  assert.equal(reviewStepValidity({ step: 'requests', observations: [obs({ addDocuments: true, requestedDocuments: ['Libre'] })], blocklist }), 'valid')
  assert.equal(reviewStepValidity({ step: 'summary', observations: [obs({ addDocuments: true, requestedDocuments: ['Libre'] })], blocklist }), 'valid')
})

test('validez de cada paso y resumen; informe opcional y errores de subida', () => {
  for (const observationsError of [null, 'Falta texto']) {
    for (const reportError of [null, 'Archivo inválido']) {
      assert.equal(reviewStepValidity({ step: 'observations', observationsError, reportError }), observationsError ? 'invalid' : 'valid')
      assert.equal(reviewStepValidity({ step: 'report', observationsError, reportError }), 'valid')
      assert.equal(reviewStepValidity({ step: 'summary', observationsError, reportError }), observationsError ? 'invalid' : 'valid')
    }
  }
  assert.equal(reviewStepValidity({ step: 'report', observationsError: null }), 'valid')
})

test('error de subida no bloquea summary ni report', () => {
  const reportError = 'No se pudo subir el informe'
  for (const step of ['summary', 'report']) {
    assert.equal(reviewStepValidity({ step, observationsError: null, reportError }), 'valid')
  }
  assert.equal(reviewStepValidity({ step: 'summary', observationsError: 'Falta texto', reportError }), 'invalid')
})

test('stepper marca actual, pendientes, completos y revisión', () => {
  assert.deepEqual(reviewStepperStates({ current: 'observations', maxStep: 'observations', validity: {} }), [
    { id: 'observations', state: 'current' }, { id: 'requests', state: 'pending' }, { id: 'report', state: 'pending' }, { id: 'summary', state: 'pending' },
  ])
  assert.deepEqual(reviewStepperStates({ current: 'report', maxStep: 'summary', validity: {} }), [
    { id: 'observations', state: 'complete' }, { id: 'requests', state: 'complete' }, { id: 'report', state: 'current' }, { id: 'summary', state: 'review' },
  ])
  assert.deepEqual(reviewStepperStates({ current: 'summary', maxStep: 'summary', validity: { observations: 'invalid', requests: 'invalid', report: 'incomplete' } }), [
    { id: 'observations', state: 'error' }, { id: 'requests', state: 'error' }, { id: 'report', state: 'incomplete' }, { id: 'summary', state: 'current' },
  ])
  assert.deepEqual(reviewStepperStates({ current: 'requests', maxStep: 'requests', validity: { observations: 'valid' } }), [
    { id: 'observations', state: 'complete' }, { id: 'requests', state: 'current' }, { id: 'report', state: 'pending' }, { id: 'summary', state: 'pending' },
  ])
  assert.equal(reviewStepperStates({ current: 'summary', maxStep: 'summary', validity: { requests: 'incomplete' } })[1].state, 'incomplete')
  assert.equal(reviewStepperStates({ current: 'summary', maxStep: 'summary', validity: { observations: 'valid' } })[0].state, 'complete')
  assert.deepEqual(reviewStepperStates({ current: 'unknown', maxStep: 'unknown', validity: {} }),
    reviewStepperStates({ current: 'observations', maxStep: 'observations', validity: {} }))
})

test('error servidor tiene prioridad sobre actual, pendiente y resumen', () => {
  for (const serverErrorStep of REVIEW_STEP_ORDER) {
    const states = reviewStepperStates({ current: 'observations', maxStep: 'observations', validity: {}, serverErrorStep })
    assert.equal(states.find(({ id }) => id === serverErrorStep).state, 'error')
  }
})

test('códigos del backend se asignan al paso correspondiente', () => {
  for (const code of [
    'PROTOCOL_REVIEW_OBSERVATION_PENDING', 'PROTOCOL_REVIEW_OBSERVATIONS_REQUIRED',
    'PROTOCOL_REVIEW_OBSERVATION_TYPE_INVALID', 'PROTOCOL_REVIEW_OBSERVATION_INVALID',
  ]) assert.equal(reviewStepForErrorCode(code), 'observations')
  for (const code of ['PROTOCOL_REVIEW_OBSERVATION_DOCUMENT_INVALID', 'PROTOCOL_REVIEW_OBSERVATION_EDITABLE_FIELDS_INVALID']) {
    assert.equal(reviewStepForErrorCode(code), 'requests')
  }
  for (const code of [
    'REVIEW_REPORT_NOT_ALLOWED', 'REVIEW_REPORT_FORBIDDEN', 'PROTOCOL_FILE_UPLOAD_FORBIDDEN',
    'PROTOCOL_FILE_NOT_FOUND', 'PROTOCOL_FILE_REQUIRED', 'PROTOCOL_FILE_DOCUMENT_NAME_UNKNOWN',
    'PROTOCOL_FILE_INVALID_TYPE', 'PROTOCOL_FILE_LOCKED', 'PROTOCOL_FILE_NAME_INVALID',
    'PROTOCOL_FILE_NAME_DUPLICATE', 'PROTOCOL_FILE_IN_USE', 'PROTOCOL_FILE_LIMIT_REACHED',
    'REVIEW_DRAFT_REPORT_NOT_FOUND', 'REVIEW_DRAFT_REPORT_MISSING',
  ]) assert.equal(reviewStepForErrorCode(code), 'report')
  for (const code of [null, undefined, '', 'OTHER', 'REVIEW_DRAFT_FORBIDDEN', 'PROTOCOL_REVIEW_COMMITTEE_CLOSED', 'PROTOCOL_REVIEW_NOT_FOUND']) {
    assert.equal(reviewStepForErrorCode(code), null)
  }
})

test('atajos reexportados: Alt flechas, Ctrl/Meta S y combinaciones ignoradas', () => {
  assert.equal(reviewShortcut, correctionShortcut)
  const event = { key: '', altKey: false, ctrlKey: false, metaKey: false }
  for (const [overrides, expected] of [
    [{ key: 'ArrowRight', altKey: true }, 'next'], [{ key: 'ArrowLeft', altKey: true }, 'prev'],
    [{ key: 's', ctrlKey: true }, 'save'], [{ key: 'S', metaKey: true }, 'save'],
    [{ key: 's' }, null], [{ key: 'ArrowRight' }, null], [{ key: 's', ctrlKey: true, altKey: true }, null],
  ]) assert.equal(reviewShortcut({ ...event, ...overrides }), expected)
})
