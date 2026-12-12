import test from 'node:test'
import assert from 'node:assert/strict'
import {
  customOptionText,
  filterOptions,
  moveActiveIndex,
  normalizeSearch,
  toggleSelection,
} from '../src/lib/selection-list.ts'

test('normalizeSearch quita diacríticos, la ñ y diferencia mayúsculas, y recorta extremos', () => {
  assert.equal(normalizeSearch('  ACCIÓN  '), 'accion')
  assert.equal(normalizeSearch('Añadir'), 'anadir')
  assert.equal(normalizeSearch('CICLO'), 'ciclo')
  assert.equal(normalizeSearch('  '), '')
})

test('normalizeSearch colapsa los espacios internos y filterOptions ignora espacios múltiples', () => {
  assert.equal(normalizeSearch('  consentimiento    informado '), 'consentimiento informado')
  assert.equal(
    filterOptions([{ id: 'a', label: 'CONSENTIMIENTO INFORMADO' }], 'consentimiento  informado').length,
    1,
  )
})

test('filterOptions con consulta vacía devuelve una copia completa sin compartir la referencia', () => {
  const options = [{ id: 'a', label: 'Uno' }, { id: 'b', label: 'Dos' }]
  const result = filterOptions(options, '')
  assert.deepEqual(result, options)
  assert.notEqual(result, options)
})

test('filterOptions coincide por etiqueta normalizada sin distinguir tildes', () => {
  const options = [
    { id: 'a', label: 'Observación ética' },
    { id: 'b', label: 'Documento nuevo' },
  ]
  assert.deepEqual(filterOptions(options, 'etica').map((option) => option.id), ['a'])
  assert.deepEqual(filterOptions(options, 'ÉTICA').map((option) => option.id), ['a'])
})

test('filterOptions coincide por metadato normalizado', () => {
  const options = [
    { id: 'a', label: 'Revisión', meta: 'Comité CIEI' },
    { id: 'b', label: 'Documento', meta: 'Adjunto' },
  ]
  assert.deepEqual(filterOptions(options, 'ciei').map((option) => option.id), ['a'])
  assert.deepEqual(filterOptions(options, 'adjunto').map((option) => option.id), ['b'])
})

test('filterOptions sin coincidencias devuelve un arreglo vacío', () => {
  const options = [{ id: 'a', label: 'Uno' }]
  assert.deepEqual(filterOptions(options, 'zzz'), [])
})

test('moveActiveIndex devuelve -1 con una lista vacía', () => {
  for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
    assert.equal(moveActiveIndex(key, 0, 0), -1)
    assert.equal(moveActiveIndex(key, -1, 0), -1)
  }
})

test('moveActiveIndex baja desde -1 hasta 0 y nunca sale del rango', () => {
  assert.equal(moveActiveIndex('ArrowDown', -1, 3), 0)
  assert.equal(moveActiveIndex('ArrowDown', 0, 3), 1)
  assert.equal(moveActiveIndex('ArrowDown', 2, 3), 2)
  assert.equal(moveActiveIndex('ArrowDown', 5, 3), 2)
})

test('moveActiveIndex sube sin bajar de 0', () => {
  assert.equal(moveActiveIndex('ArrowUp', -1, 3), 0)
  assert.equal(moveActiveIndex('ArrowUp', 2, 3), 1)
  assert.equal(moveActiveIndex('ArrowUp', 0, 3), 0)
})

test('moveActiveIndex salta al inicio y al final con Home y End', () => {
  assert.equal(moveActiveIndex('Home', 2, 5), 0)
  assert.equal(moveActiveIndex('End', 1, 5), 4)
})

test('toggleSelection en modo único reemplaza la selección', () => {
  assert.deepEqual(toggleSelection(['a'], 'b', false), ['b'])
  assert.deepEqual(toggleSelection([], 'a', false), ['a'])
})

test('toggleSelection en modo múltiple alterna sin duplicar ni mutar el original', () => {
  const original = ['a', 'b']
  assert.deepEqual(toggleSelection(original, 'c', true), ['a', 'b', 'c'])
  assert.deepEqual(toggleSelection(original, 'b', true), ['a'])
  assert.deepEqual(original, ['a', 'b'])
})

test('customOptionText devuelve null con texto vacío o solo espacios', () => {
  assert.equal(customOptionText('', ['Anexo']), null)
  assert.equal(customOptionText('   ', ['Anexo']), null)
})

test('customOptionText devuelve null cuando la etiqueta coincide exactamente ignorando tildes y mayúsculas', () => {
  assert.equal(customOptionText('anexo', ['ANEXO']), null)
  assert.equal(customOptionText('AUTORIZACIÓN', ['Autorizacion']), null)
  assert.equal(customOptionText('  autorización  ', ['AUTORIZACION']), null)
})

test('customOptionText recorta y colapsa espacios cuando no hay coincidencia', () => {
  assert.equal(customOptionText('  Autorización   firmada ', ['Anexo']), 'Autorización firmada')
  assert.equal(customOptionText('  Anexo  firmado  ', []), 'Anexo firmado')
})

test('customOptionText devuelve null si la coincidencia es en un único label de la lista', () => {
  assert.equal(customOptionText('Anexo', ['Otro', 'anexo']), null)
  assert.equal(customOptionText('Consentimiento', ['Consentimiento', 'Anexo']), null)
})
