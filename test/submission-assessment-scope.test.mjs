import test from 'node:test'
import assert from 'node:assert/strict'
import { buildAssessmentIds, isAssessmentComplete, splitAssessmentScope } from '../src/features/protocolos/components/submission-assessment-scope.ts'

test('clasifica cada tipo de pedido y las informativas conservando el orden', () => {
  const observations = [
    { id: 'info', document: null, editableFields: null },
    { id: 'documento', document: { fileId: 'file-1' } },
    { id: 'nuevo', requiresNewDocument: true },
    { id: 'campos', editableFields: ['title'] },
    { id: 'vacio', document: {}, requiresNewDocument: false, editableFields: [] },
    { id: 'mixto', document: { fileId: 'file-2' }, requiresNewDocument: true, editableFields: ['title'] },
  ]
  assert.deepEqual(splitAssessmentScope(observations), {
    required: ['documento', 'nuevo', 'campos', 'mixto'], optional: ['info', 'vacio'],
  })
  assert.deepEqual(splitAssessmentScope([]), { required: [], optional: [] })
  assert.deepEqual(splitAssessmentScope([{ id: 'info' }]), { required: [], optional: ['info'] })
})

test('incluye todas las requeridas y solo informativas elegidas sin duplicados', () => {
  const split = { required: ['r2', 'r1', 'r2'], optional: ['o2', 'o1', 'r1', 'o2', 'o3'] }
  assert.deepEqual(buildAssessmentIds(split, new Set(['o1', 'o2', 'r1', 'ajena'])), ['r2', 'r1', 'o2', 'o1'])
  assert.deepEqual(buildAssessmentIds(split, new Set()), ['r2', 'r1'])
  assert.deepEqual(buildAssessmentIds({ required: [], optional: ['o'] }, new Set()), [])
  assert.deepEqual(buildAssessmentIds({ required: [], optional: ['o'] }, new Set(['o'])), ['o'])
  assert.deepEqual(buildAssessmentIds({ required: [], optional: [] }, new Set(['ajena'])), [])
})

test('una evaluación es completa solo si cubre todas las requeridas pendientes', () => {
  assert.equal(isAssessmentComplete(['r1', 'r2'], ['r2', 'o', 'r1']), true)
  assert.equal(isAssessmentComplete(['r1', 'r2'], ['r1', 'o']), false)
  assert.equal(isAssessmentComplete(['r1'], []), false)
  assert.equal(isAssessmentComplete([], []), true)
  assert.equal(isAssessmentComplete([], ['o']), true)
  const split = splitAssessmentScope([{ id: 'r1', requiresNewDocument: true }, { id: 'r2', editableFields: ['title'] }, { id: 'o' }])
  for (const selected of [new Set(), new Set(['o'])]) {
    assert.equal(isAssessmentComplete(split.required, buildAssessmentIds(split, selected)), true)
  }
})
