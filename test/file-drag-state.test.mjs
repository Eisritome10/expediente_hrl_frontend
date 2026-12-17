import test from 'node:test'
import assert from 'node:assert/strict'
import { isFileDrag, nextDragDepth } from '../src/features/protocolos/components/file-drag-state.ts'

test('isFileDrag detecta solo arrastres de archivos', () => {
  assert.equal(isFileDrag(['Files']), true)
  assert.equal(isFileDrag(['text/plain']), false)
  assert.equal(isFileDrag(['text/uri-list', 'Files']), true)
  assert.equal(isFileDrag(undefined), false)
  assert.equal(isFileDrag(null), false)
  assert.equal(isFileDrag([]), false)
})

test('nextDragDepth suma al entrar y nunca baja de cero', () => {
  assert.equal(nextDragDepth(0, 'enter'), 1)
  assert.equal(nextDragDepth(1, 'enter'), 2)
  assert.equal(nextDragDepth(2, 'leave'), 1)
  assert.equal(nextDragDepth(1, 'leave'), 0)
  assert.equal(nextDragDepth(0, 'leave'), 0)
})

test('nextDragDepth reinicia el contador', () => {
  assert.equal(nextDragDepth(0, 'reset'), 0)
  assert.equal(nextDragDepth(3, 'reset'), 0)
})
