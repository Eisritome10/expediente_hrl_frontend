import test from 'node:test'
import assert from 'node:assert/strict'
import {
  REPEATED_CONFIRM_DELAY_SECONDS,
  findRepeatedDocument,
  repeatedDocumentMessage,
} from '../src/features/protocolos/components/document-repeat.ts'

test('la confirmación espera 3 segundos', () => {
  assert.equal(REPEATED_CONFIRM_DELAY_SECONDS, 3)
})

test('encuentra un repetido por nombre sin distinguir mayúsculas, espacios ni acentos', () => {
  const existing = [{ name: 'Consentimiento Informado', type: null }]
  assert.equal(findRepeatedDocument({ name: '  consentimiento   informado ' }, existing), 'Consentimiento Informado')
  assert.equal(findRepeatedDocument({ name: 'CONSENTIMIENTO INFORMÁDO' }, existing), 'Consentimiento Informado')
})

test('compara el nombre y el tipo del candidato contra nombre y tipo del existente', () => {
  const existing = [{ name: 'Consentimiento', type: 'CI' }]
  assert.equal(findRepeatedDocument({ name: null, type: 'ci' }, existing), 'Consentimiento')
  assert.equal(findRepeatedDocument({ name: 'Otro', type: 'Consentimiento' }, existing), 'Consentimiento')
})

test('devuelve el tipo del existente cuando no tiene nombre', () => {
  const existing = [{ name: null, type: 'Asentimiento' }]
  assert.equal(findRepeatedDocument({ type: 'ASENTIMIENTO' }, existing), 'Asentimiento')
})

test('no hay repetido cuando no coincide nada o el candidato está vacío', () => {
  const existing = [{ name: 'Consentimiento', type: 'CI' }]
  assert.equal(findRepeatedDocument({ name: 'Carta', type: 'OTRO' }, existing), null)
  assert.equal(findRepeatedDocument({ name: '   ', type: null }, existing), null)
  assert.equal(findRepeatedDocument({}, existing), null)
  assert.equal(findRepeatedDocument({ name: 'Consentimiento' }, []), null)
})

test('devuelve el primer existente coincidente', () => {
  const existing = [{ name: 'Carta' }, { name: 'Consentimiento', type: 'CI' }]
  assert.equal(findRepeatedDocument({ type: 'ci' }, existing), 'Consentimiento')
})

test('mensaje de archivo repetido', () => {
  assert.equal(
    repeatedDocumentMessage('Consentimiento Informado', 'file'),
    'Este protocolo ya cuenta con el archivo «Consentimiento Informado». ¿Desea añadirlo nuevamente?',
  )
})

test('mensaje de documento solicitado repetido', () => {
  assert.equal(
    repeatedDocumentMessage('Carta de aceptación', 'request'),
    'Ya se solicitó el documento «Carta de aceptación» en este protocolo. ¿Desea añadirlo nuevamente?',
  )
})
