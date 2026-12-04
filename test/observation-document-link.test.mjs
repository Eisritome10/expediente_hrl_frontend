import test from 'node:test'
import assert from 'node:assert/strict'
import {
  GENERAL_LINK,
  linkFromObservation,
  normalizeLink,
  linksEqual,
  linkToCreateFields,
  linkToUpdateFields,
  validateLink,
  linkableDocuments,
  observationDocumentLabel,
} from '../src/features/protocolos/components/observation-document-link.ts'

test('linkFromObservation deriva EXISTING, NEW o GENERAL', () => {
  assert.deepEqual(linkFromObservation({ document: { fileId: 'f1' } }), { mode: 'EXISTING', fileId: 'f1' })
  assert.deepEqual(linkFromObservation({ requiresNewDocument: true }), { mode: 'NEW', fileId: '' })
  assert.deepEqual(linkFromObservation({}), GENERAL_LINK)
})

test('linkFromObservation prioriza el documento existente sobre requiresNewDocument', () => {
  assert.deepEqual(linkFromObservation({ requiresNewDocument: true, document: { fileId: 'f1' } }), { mode: 'EXISTING', fileId: 'f1' })
})

test('normalizeLink convierte EXISTING sin archivo en GENERAL y limpia fileId en otros modos', () => {
  assert.deepEqual(normalizeLink({ mode: 'EXISTING', fileId: '' }), GENERAL_LINK)
  assert.deepEqual(normalizeLink({ mode: 'EXISTING', fileId: 'f1' }), { mode: 'EXISTING', fileId: 'f1' })
  assert.deepEqual(normalizeLink({ mode: 'NEW', fileId: 'f1' }), { mode: 'NEW', fileId: '' })
  assert.deepEqual(normalizeLink({ mode: 'GENERAL', fileId: 'f1' }), GENERAL_LINK)
})

test('linksEqual compara la forma normalizada', () => {
  assert.equal(linksEqual(GENERAL_LINK, { mode: 'GENERAL', fileId: 'f1' }), true)
  assert.equal(linksEqual({ mode: 'EXISTING', fileId: 'f1' }, { mode: 'EXISTING', fileId: 'f2' }), false)
  assert.equal(linksEqual({ mode: 'NEW', fileId: '' }, { mode: 'GENERAL', fileId: '' }), false)
})

test('linkToCreateFields mapea GENERAL, EXISTING y NEW', () => {
  assert.deepEqual(linkToCreateFields(GENERAL_LINK), {})
  assert.deepEqual(linkToCreateFields({ mode: 'EXISTING', fileId: 'f1' }), { fileId: 'f1' })
  assert.deepEqual(linkToCreateFields({ mode: 'EXISTING', fileId: '' }), {})
  assert.deepEqual(linkToCreateFields({ mode: 'NEW', fileId: '' }), { requiresNewDocument: true })
})

test('linkToUpdateFields incluye cómo quitar el vínculo', () => {
  assert.deepEqual(linkToUpdateFields(GENERAL_LINK), { fileId: null, requiresNewDocument: false })
  assert.deepEqual(linkToUpdateFields({ mode: 'EXISTING', fileId: 'f1' }), { fileId: 'f1', requiresNewDocument: false })
  assert.deepEqual(linkToUpdateFields({ mode: 'NEW', fileId: '' }), { fileId: null, requiresNewDocument: true })
})

test('validateLink rechaza EXISTING sin documento y acepta el resto', () => {
  assert.equal(validateLink({ mode: 'EXISTING', fileId: '' }), 'Selecciona el documento relacionado.')
  assert.equal(validateLink({ mode: 'EXISTING', fileId: 'f1' }), null)
  assert.equal(validateLink(GENERAL_LINK), null)
  assert.equal(validateLink({ mode: 'NEW', fileId: '' }), null)
})

test('linkableDocuments filtra no vigentes y kinds de reporte', () => {
  const documents = linkableDocuments([
    { id: 'f1', kind: 'ATTACHMENT', documentName: 'Consentimiento', version: 2, current: true },
    { id: 'f2', kind: 'PROTOCOL', documentName: null, version: 3, current: true },
    { id: 'f3', kind: 'PROTOCOL', documentName: 'Protocolo', version: 1, current: false },
    { id: 'f4', kind: 'REVIEW_REPORT', documentName: 'Informe', version: 1, current: true },
    { id: 'f5', kind: 'ATTACHMENT', documentName: 'Carta', version: 1, current: true },
  ])
  assert.deepEqual(documents, [
    { id: 'f2', label: 'Protocolo · v3' },
    { id: 'f5', label: 'Carta · v1' },
    { id: 'f1', label: 'Consentimiento · v2' },
  ])
})

test('linkableDocuments agrega el vínculo previo al final cuando ya no está vigente', () => {
  const documents = linkableDocuments(
    [{ id: 'f1', kind: 'PROTOCOL', documentName: 'Protocolo', version: 3, current: true }],
    { fileId: 'old', label: 'Protocolo · v2' },
  )
  assert.deepEqual(documents, [
    { id: 'f1', label: 'Protocolo · v3' },
    { id: 'old', label: 'Protocolo · v2' },
  ])
})

test('linkableDocuments no duplica el vínculo previo vigente', () => {
  const documents = linkableDocuments(
    [{ id: 'f1', kind: 'PROTOCOL', documentName: 'Protocolo', version: 3, current: true }],
    { fileId: 'f1', label: 'Protocolo · v3' },
  )
  assert.deepEqual(documents, [{ id: 'f1', label: 'Protocolo · v3' }])
})

test('observationDocumentLabel describe documento, reemplazo y documento nuevo', () => {
  assert.deepEqual(
    observationDocumentLabel({ document: { documentName: 'Consentimiento', version: 2, superseded: false } }),
    { text: 'Documento: Consentimiento (v2)', superseded: false },
  )
  assert.deepEqual(
    observationDocumentLabel({ document: { documentName: null, version: 1, superseded: true } }),
    { text: 'Documento: Protocolo (v1)', superseded: true },
  )
  assert.deepEqual(
    observationDocumentLabel({ requiresNewDocument: true }),
    { text: 'Requiere documento nuevo', superseded: false },
  )
  assert.equal(observationDocumentLabel({}), null)
})
