import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildDocumentTypeOptions,
  hasDocumentType,
  normalizeDocumentType,
  resolveDocumentTypeValue,
  shouldShowDocumentTypeBadge,
} from '../src/features/protocolos/components/document-type-field.ts'

const CATALOG = ['CONSENTIMIENTO INFORMADO', 'ASENTIMIENTO INFORMADO', 'INSTRUMENTO DE RECOLECCIÓN DE DATOS']

test('normalizeDocumentType limpia vacíos y devuelve null', () => {
  for (const value of [null, undefined, '', '   ', '\t\n']) {
    assert.equal(normalizeDocumentType(value), null, JSON.stringify(value))
  }
})

test('normalizeDocumentType colapsa espacios y pasa a mayúsculas', () => {
  assert.equal(normalizeDocumentType('consentimiento informado'), 'CONSENTIMIENTO INFORMADO')
  assert.equal(normalizeDocumentType('  Asentimiento   Informado  '), 'ASENTIMIENTO INFORMADO')
  assert.equal(normalizeDocumentType('Instrumento de recolección de datos'), 'INSTRUMENTO DE RECOLECCIÓN DE DATOS')
})

test('buildDocumentTypeOptions normaliza, descarta vacíos y evita duplicados', () => {
  assert.deepEqual(
    buildDocumentTypeOptions(['  consentimiento informado ', '', '   ', 'CONSENTIMIENTO INFORMADO', 'Asentimiento informado']),
    ['CONSENTIMIENTO INFORMADO', 'ASENTIMIENTO INFORMADO'],
  )
})

test('buildDocumentTypeOptions conserva un valor vigente o recién creado que aún no llegó en el catálogo', () => {
  assert.deepEqual(
    buildDocumentTypeOptions(CATALOG, '  ficha de recolección '),
    [...CATALOG, 'FICHA DE RECOLECCIÓN'],
  )
  assert.deepEqual(
    buildDocumentTypeOptions(CATALOG, 'consentimiento informado'),
    CATALOG,
  )
})

test('resolveDocumentTypeValue devuelve el texto normalizado o cadena vacía', () => {
  assert.equal(resolveDocumentTypeValue('  consentimiento informado '), 'CONSENTIMIENTO INFORMADO')
  for (const value of [null, undefined, '', '  ']) {
    assert.equal(resolveDocumentTypeValue(value), '', JSON.stringify(value))
  }
})

test('shouldShowDocumentTypeBadge evita repetir el mismo texto que el nombre del documento', () => {
  assert.equal(shouldShowDocumentTypeBadge('CONSENTIMIENTO INFORMADO', 'CONSENTIMIENTO INFORMADO'), false)
  assert.equal(shouldShowDocumentTypeBadge('consentimiento informado.docx', 'CONSENTIMIENTO INFORMADO'), false)
  assert.equal(shouldShowDocumentTypeBadge('ANEXO 1', 'CONSENTIMIENTO INFORMADO'), true)
  assert.equal(shouldShowDocumentTypeBadge('CORRECCIONES', null), false)
  assert.equal(shouldShowDocumentTypeBadge('CORRECCIONES', '   '), false)
})

test('hasDocumentType distingue un tipo con texto de uno vacío', () => {
  for (const value of [null, undefined, '', '   ', '\t\n']) {
    assert.equal(hasDocumentType(value), false, JSON.stringify(value))
  }
  assert.equal(hasDocumentType('consentimiento informado'), true)
  assert.equal(hasDocumentType('  X  '), true)
})
