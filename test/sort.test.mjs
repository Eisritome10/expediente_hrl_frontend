import test from 'node:test'
import assert from 'node:assert/strict'
import { compareAlphabetical, sortAlphabetical, sortByLabel } from '../src/lib/sort.ts'

test('compareAlphabetical y sortAlphabetical ordenan textos en español sin distinguir tildes ni mayúsculas', () => {
  assert.deepEqual(
    sortAlphabetical(['Único', 'Árbol', 'banco', 'Ética', 'ala']),
    ['ala', 'Árbol', 'banco', 'Ética', 'Único'],
  )
  assert.ok(compareAlphabetical('Artículo 2', 'Artículo 10') < 0)
})

test('sortByLabel ordena opciones de selectores por su etiqueta sin mutar el arreglo original', () => {
  const original = [
    { id: '3', label: 'Universidad' },
    { id: '1', label: 'Hospital' },
    { id: '2', label: 'Otra' },
  ]
  assert.deepEqual(sortByLabel(original).map((item) => item.label), ['Hospital', 'Otra', 'Universidad'])
  assert.deepEqual(original.map((item) => item.label), ['Universidad', 'Hospital', 'Otra'])
})
