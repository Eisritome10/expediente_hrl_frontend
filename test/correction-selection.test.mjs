import test from 'node:test'
import assert from 'node:assert/strict'
import { correctionSelection, correctionSelectionError } from '../src/features/protocolos/components/correction-selection.ts'

test('el modo individual asocia el documento a una sola observación vigente', () => {
  const selected = ['obsoleta', 'a', 'b']
  assert.deepEqual(correctionSelection('single', selected, new Set(['a', 'b'])), ['a'])
  assert.deepEqual(selected, ['obsoleta', 'a', 'b'])
})

test('el documento conjunto conserva varias citas sin duplicar ni enviar ids obsoletos', () => {
  assert.deepEqual(correctionSelection('multiple', ['a', 'a', 'resuelta', 'b'], new Set(['a', 'b'])), ['a', 'b'])
})

test('validación distingue selección vacía, individual y conjunta', () => {
  assert.match(correctionSelectionError('single', []), /Selecciona/)
  assert.equal(correctionSelectionError('single', ['a']), null)
  assert.match(correctionSelectionError('multiple', ['a']), /al menos dos/)
  assert.equal(correctionSelectionError('multiple', ['a', 'b']), null)
})
