import test from 'node:test'
import assert from 'node:assert/strict'
import { translateApiDetail } from '../src/lib/api-error-text.ts'
import { ApiError } from '../src/types/common.ts'
import { newReviewObservation, validateWizardObservations } from '../src/features/protocolos/components/review-wizard-model.ts'

const tooLarge = 'El archivo supera el tamaño máximo permitido (20 MB).'

test('traduce validaciones y errores de archivos conocidos', () => {
  for (const [input, expected] of [
    ['must be longer than or equal to 5 characters', 'Debe tener al menos 5 caracteres.'],
    ['must be shorter than or equal to 1700 characters', 'Debe tener como máximo 1700 caracteres.'],
    ['should not be empty', 'Este campo es obligatorio.'],
    ['File too large', tooLarge],
    ['Too many files', 'Se enviaron demasiados archivos.'],
    ['Unexpected field', 'Archivo o campo no esperado.'],
  ]) assert.equal(translateApiDetail(400, input), expected)
})

test('conserva el prefijo de campo seguido de dos puntos y la traducción', () => {
  assert.equal(translateApiDetail(400, 'text must be longer than or equal to 5 characters'), 'text: Debe tener al menos 5 caracteres.')
  assert.equal(translateApiDetail(400, 'observations.0.text must be shorter than or equal to 1700 characters'), 'observations.0.text: Debe tener como máximo 1700 caracteres.')
  assert.equal(translateApiDetail(400, 'title should not be empty'), 'title: Este campo es obligatorio.')
  assert.equal(translateApiDetail(400, 'file File too large'), `file: ${tooLarge}`)
})

test('conserva desconocidos, espacios y español; undefined permite el fallback', () => {
  for (const message of ['Unknown server failure', 'El documento ya existe.', '  Otro detalle  ', '']) {
    assert.equal(translateApiDetail(400, message, 'UNKNOWN_CODE'), message)
  }
  assert.equal(translateApiDetail(400, undefined), '')
})

test('413 traduce errores conocidos y usa el límite de 20 MB si no hay detalle', () => {
  for (const message of [undefined, '', '  ', 'File too large', 'Too many files', 'Payload Too Large', 'Request Entity Too Large']) {
    assert.equal(translateApiDetail(413, message), tooLarge)
  }
  for (const message of ['El archivo excede el límite configurado.', 'Unknown upload failure']) {
    assert.equal(translateApiDetail(413, message), message)
  }
})

test('ApiError traduce cada mensaje de campo y conserva status y body originales', () => {
  const body = {
    code: 'VALIDATION_ERROR', detail: 'Detalle', title: 'Título',
    errors: [{ field: 'text', messages: ['text should not be empty', 'Unknown validation'] },
      { field: 'file', messages: ['Too many files'] }],
  }
  const snapshot = structuredClone(body)
  const error = new ApiError(400, body)
  assert.equal(error.message, 'text: Este campo es obligatorio.. Unknown validation. Se enviaron demasiados archivos.')
  assert.equal(error.status, 400)
  assert.equal(error.body, body)
  assert.deepEqual(body, snapshot)
})

test('ApiError conserva la prioridad campos, detalle, título y fallback', () => {
  assert.equal(new ApiError(400, { detail: 'File too large', title: 'Otro' }).message, tooLarge)
  assert.equal(new ApiError(400, { detail: '', title: 'Unexpected field' }).message, 'Archivo o campo no esperado.')
  assert.equal(new ApiError(400, { detail: 'Error desconocido' }).message, 'Error desconocido')
  assert.equal(new ApiError(500, undefined).message, 'Error 500')
  assert.equal(new ApiError(413, undefined).message, tooLarge)
  assert.equal(new ApiError(413, { detail: 'Límite personalizado.' }).message, 'Límite personalizado.')
  assert.equal(new ApiError(413, { title: 'Límite personalizado.' }).message, 'Límite personalizado.')
})

test('wizard limita a diez documentos nuevos por solicitud tras expandir', () => {
  const observation = (key, count, active = true) => ({
    ...newReviewObservation(key), typeId: 'type', text: 'Corregir el protocolo',
    addDocuments: active, requestedDocuments: Array.from({ length: count }, (_, i) => `Documento ${i}`),
  })
  assert.equal(validateWizardObservations([observation('1', 5), observation('2', 5)]), null)
  assert.equal(validateWizardObservations([observation('1', 6), observation('2', 5)]), 'La solicitud admite como máximo 10 documentos nuevos.')
  assert.equal(validateWizardObservations([observation('1', 11)]), 'La solicitud admite como máximo 10 documentos nuevos.')
  assert.equal(validateWizardObservations([observation('1', 10), observation('2', 10, false)]), null)
})
