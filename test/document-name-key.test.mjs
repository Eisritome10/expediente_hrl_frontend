import test from 'node:test'
import assert from 'node:assert/strict'
import { documentNameKey } from '../src/features/protocolos/components/document-name-key.ts'

test('recorta extremos y colapsa espacios internos', () => {
  assert.equal(documentNameKey('  consentimiento   informado  '), 'CONSENTIMIENTO INFORMADO')
  assert.equal(documentNameKey('a\t\nb'), 'A B')
})

test('convierte a mayúsculas', () => {
  assert.equal(documentNameKey('Consentimiento Informado'), 'CONSENTIMIENTO INFORMADO')
})

test('quita acentos y diéresis (paridad con el backend)', () => {
  assert.equal(documentNameKey('AUTORIZACIÓN'), 'AUTORIZACION')
  assert.equal(documentNameKey('AÑO'), 'ANO')
  assert.equal(documentNameKey('Ü'), 'U')
})

test('misma clave para variantes de espacios y mayúsculas', () => {
  assert.equal(documentNameKey(' consentimiento   informado '), documentNameKey('CONSENTIMIENTO INFORMADO'))
  assert.equal(documentNameKey(' autorización '), documentNameKey('AUTORIZACIÓN'))
})

test('cadena vacía o solo espacios devuelve cadena vacía', () => {
  assert.equal(documentNameKey(''), '')
  assert.equal(documentNameKey('   '), '')
})
