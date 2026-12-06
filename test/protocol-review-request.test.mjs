import test from 'node:test'
import assert from 'node:assert/strict'
import { buildReviewRequestBody } from '../src/features/protocolos/components/protocol-review-request.ts'

test('sin informe devuelve el mismo payload como JSON, no como FormData', () => {
  const payload = { committee: 'CIC', outcome: 'APPROVED', observations: [] }
  const body = buildReviewRequestBody(payload, null)
  assert.equal(body, payload)
  assert.equal(body instanceof FormData, false)
  assert.deepEqual(JSON.parse(JSON.stringify(body)), payload)
})

test('con informe arma FormData con committee, outcome, observations y file', () => {
  const file = new File(['informe'], 'informe.pdf', { type: 'application/pdf' })
  const observations = [{ typeId: 't1', text: 'Corregir el título' }]
  const body = buildReviewRequestBody({ committee: 'CIEI', outcome: 'OBSERVED', observations }, file)
  assert.equal(body instanceof FormData, true)
  assert.equal(body.get('committee'), 'CIEI')
  assert.equal(body.get('outcome'), 'OBSERVED')
  assert.deepEqual(JSON.parse(body.get('observations')), observations)
  assert.equal(body.get('file'), file)
})

test('omite riskLevel y reviewTypeId cuando son undefined y los incluye cuando existen', () => {
  const file = new File(['informe'], 'informe.pdf')
  const omitted = buildReviewRequestBody({ committee: 'CIC', outcome: 'OBSERVED', observations: [] }, file)
  assert.equal(omitted.get('riskLevel'), null)
  assert.equal(omitted.get('reviewTypeId'), null)
  const included = buildReviewRequestBody({ committee: 'CIEI', outcome: 'FINALIZED', riskLevel: 'ALTO', reviewTypeId: 'rt-1' }, file)
  assert.equal(included.get('riskLevel'), 'ALTO')
  assert.equal(included.get('reviewTypeId'), 'rt-1')
})

test('serializa observations ausentes como arreglo vacío', () => {
  const file = new File(['informe'], 'informe.pdf')
  const body = buildReviewRequestBody({ committee: 'CIC', outcome: 'APPROVED' }, file)
  assert.equal(body.get('observations'), '[]')
  assert.deepEqual(JSON.parse(body.get('observations')), [])
})

test('editableFields viaja dentro del JSON de observations con archivo', () => {
  const file = new File(['informe'], 'informe.pdf')
  const observations = [{ typeId: 't1', text: 'Corregir el título', editableFields: ['title', 'studyDesign'] }]
  const body = buildReviewRequestBody({ committee: 'CIEI', outcome: 'OBSERVED', observations }, file)
  assert.deepEqual(JSON.parse(body.get('observations')), observations)
  assert.deepEqual(JSON.parse(body.get('observations'))[0].editableFields, ['title', 'studyDesign'])
})

test('sin archivo el payload con editableFields se devuelve intacto', () => {
  const observations = [{ typeId: 't1', text: 'Corregir el título', editableFields: ['title'] }]
  const payload = { committee: 'CIEI', outcome: 'OBSERVED', observations }
  const body = buildReviewRequestBody(payload, null)
  assert.equal(body, payload)
  assert.equal(body instanceof FormData, false)
  assert.deepEqual(body.observations[0].editableFields, ['title'])
})
