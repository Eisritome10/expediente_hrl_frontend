import test from 'node:test'
import assert from 'node:assert/strict'
import { computeStepperProgress } from '../src/components/shared/form-stepper-progress.ts'

test('computeStepperProgress devuelve 0% cuando no hay pasos completados', () => {
  assert.deepEqual(
    computeStepperProgress([
      { state: 'current', completed: false },
      { state: 'pending', completed: false },
      { state: 'pending', completed: false },
      { state: 'pending', completed: false },
      { state: 'pending', completed: false },
      { state: 'pending', isSummary: true },
    ]),
    { completedCount: 0, totalCount: 5, percent: 0 },
  )
})

test('computeStepperProgress cuenta el paso actual si ya está válido (completed: true)', () => {
  assert.deepEqual(
    computeStepperProgress([
      { state: 'current', completed: true },
      { state: 'complete', completed: true },
      { state: 'complete', completed: true },
      { state: 'complete', completed: true },
      { state: 'complete', completed: true },
      { state: 'pending', isSummary: true },
    ]),
    { completedCount: 5, totalCount: 5, percent: 100 },
  )
})

test('computeStepperProgress alcanza 100% en el paso de resumen cuando los 5 pasos de datos están completos', () => {
  assert.deepEqual(
    computeStepperProgress([
      { state: 'complete', completed: true },
      { state: 'complete', completed: true },
      { state: 'complete', completed: true },
      { state: 'complete', completed: true },
      { state: 'complete', completed: true },
      { state: 'current', isSummary: true },
    ]),
    { completedCount: 5, totalCount: 5, percent: 100 },
  )
})

test('computeStepperProgress excluye pasos con estado error aunque completed sea true', () => {
  assert.deepEqual(
    computeStepperProgress([
      { state: 'complete', completed: true },
      { state: 'error', completed: true },
      { state: 'complete', completed: true },
      { state: 'incomplete', completed: false },
      { state: 'pending', completed: false },
      { state: 'pending', isSummary: true },
    ]),
    { completedCount: 2, totalCount: 5, percent: 40 },
  )
})

test('computeStepperProgress calcula sobre todos los pasos si ninguno es isSummary', () => {
  assert.deepEqual(
    computeStepperProgress([
      { state: 'complete' },
      { state: 'complete' },
      { state: 'current', completed: false },
      { state: 'pending' },
    ]),
    { completedCount: 2, totalCount: 4, percent: 50 },
  )
})

test('computeStepperProgress maneja lista vacía sin NaN', () => {
  assert.deepEqual(computeStepperProgress([]), { completedCount: 0, totalCount: 0, percent: 0 })
})

test('computeStepperProgress acumula progreso granular por campo cuando se provee progress y limita a 99% si falta algún paso', () => {
  const summary = computeStepperProgress([
    { state: 'complete', completed: true, progress: { done: 1, total: 1 } },
    { state: 'current', completed: false, progress: { done: 3, total: 6 } },
    { state: 'pending', completed: false, progress: { done: 0, total: 1 } },
    { state: 'pending', completed: false, progress: { done: 0, total: 4 } },
    { state: 'pending', completed: false, progress: { done: 0, total: 1 } },
    { state: 'pending', isSummary: true },
  ])
  assert.equal(summary.completedCount, 1)
  assert.equal(summary.totalCount, 5)
  assert.equal(summary.percent, 31)

  const capped = computeStepperProgress([
    { state: 'complete', completed: true, progress: { done: 100, total: 100 } },
    { state: 'incomplete', completed: false, progress: { done: 0, total: 1 } },
  ])
  assert.equal(capped.percent, 99)
})
