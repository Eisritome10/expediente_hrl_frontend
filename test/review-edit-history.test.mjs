import test from 'node:test'
import assert from 'node:assert/strict'
import { visibleEditHistory } from '../src/features/protocolos/components/review-edit-history.ts'

const entry = (day) => ({
  editedAt: `2026-12-${String(day).padStart(2, '0')}T12:00:00Z`,
  editedByLabel: 'CIEI',
  note: `Motivo ${day}`,
})

test('conserva el orden recibido sin ordenar por fecha', () => {
  const history = [entry(3), entry(1), entry(2)]
  assert.deepEqual(visibleEditHistory(history), history)
})

test('limita a las primeras 20 entradas por defecto', () => {
  const history = Array.from({ length: 25 }, (_, index) => entry(25 - index))
  assert.deepEqual(visibleEditHistory(history), history.slice(0, 20))
})

test('respeta el límite explícito y devuelve todas si el límite supera la longitud', () => {
  const history = [entry(3), entry(2), entry(1)]
  assert.deepEqual(visibleEditHistory(history, 2), history.slice(0, 2))
  assert.deepEqual(visibleEditHistory(history, 10), history)
})

test('devuelve una lista vacía para vacío, undefined o null', () => {
  for (const history of [[], undefined, null]) {
    assert.deepEqual(visibleEditHistory(history), [])
  }
})

test('devuelve una lista vacía para límites cero o negativos', () => {
  for (const limit of [0, -1, -20]) {
    assert.deepEqual(visibleEditHistory([entry(1)], limit), [])
  }
})

test('devuelve una copia y no muta la entrada', () => {
  const history = Object.freeze([Object.freeze(entry(2)), Object.freeze(entry(1))])
  const result = visibleEditHistory(history)
  assert.notEqual(result, history)
  assert.deepEqual(result, history)
  result.pop()
  assert.deepEqual(history, [entry(2), entry(1)])
  assert.deepEqual(visibleEditHistory(history, 1), [entry(2)])
})
