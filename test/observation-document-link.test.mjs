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

test('linkFromObservation precarga el nombre del documento nuevo desde la observación o el texto', () => {
  assert.deepEqual(
    linkFromObservation({ requiresNewDocument: true, requestedDocumentName: 'ANEXO', text: 'Corregir' }),
    { mode: 'NEW', fileId: '', documentName: 'ANEXO' },
  )
  assert.deepEqual(
    linkFromObservation({ requiresNewDocument: true, requestedDocumentName: null, text: 'Corregir\n\nDOCUMENTO A AGREGAR: CONSENTIMIENTO' }),
    { mode: 'NEW', fileId: '', documentName: 'CONSENTIMIENTO' },
  )
  assert.deepEqual(
    linkFromObservation({ requiresNewDocument: true, text: 'Corregir\n\nDOCUMENTO A AGREGAR: ANEXO' }),
    { mode: 'NEW', fileId: '', documentName: 'ANEXO' },
  )
  assert.deepEqual(linkFromObservation({ requiresNewDocument: true, requestedDocumentName: '  ' }), { mode: 'NEW', fileId: '' })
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

test('normalizeLink conserva el nombre normalizado solo en NEW', () => {
  assert.deepEqual(normalizeLink({ mode: 'NEW', fileId: '', documentName: '  anexo   uno ' }), { mode: 'NEW', fileId: '', documentName: 'ANEXO UNO' })
  assert.deepEqual(normalizeLink({ mode: 'NEW', fileId: '', documentName: '   ' }), { mode: 'NEW', fileId: '' })
  assert.deepEqual(normalizeLink({ mode: 'EXISTING', fileId: 'f1', documentName: 'ANEXO' }), { mode: 'EXISTING', fileId: 'f1' })
  assert.deepEqual(normalizeLink({ mode: 'GENERAL', fileId: '', documentName: 'ANEXO' }), GENERAL_LINK)
})

test('linksEqual compara la forma normalizada', () => {
  assert.equal(linksEqual(GENERAL_LINK, { mode: 'GENERAL', fileId: 'f1' }), true)
  assert.equal(linksEqual({ mode: 'EXISTING', fileId: 'f1' }, { mode: 'EXISTING', fileId: 'f2' }), false)
  assert.equal(linksEqual({ mode: 'NEW', fileId: '' }, { mode: 'GENERAL', fileId: '' }), false)
})

test('linksEqual compara el nombre del documento nuevo normalizado', () => {
  const base = { mode: 'NEW', fileId: '', documentName: 'ANEXO' }
  assert.equal(linksEqual(base, { mode: 'NEW', fileId: '', documentName: 'anexo' }), true)
  assert.equal(linksEqual(base, { mode: 'NEW', fileId: '', documentName: '  Anexo  ' }), true)
  assert.equal(linksEqual(base, { mode: 'NEW', fileId: '', documentName: 'AUTORIZACIÓN' }), false)
  assert.equal(linksEqual({ mode: 'NEW', fileId: '', documentName: 'AUTORIZACIÓN' }, { mode: 'NEW', fileId: '', documentName: 'autorizacion' }), true)
  assert.equal(linksEqual({ mode: 'NEW', fileId: '', documentName: 'ANEXO' }, { mode: 'NEW', fileId: '' }), false)
  assert.equal(linksEqual({ mode: 'NEW', fileId: '' }, { mode: 'NEW', fileId: '' }), true)
})

test('linkToCreateFields mapea GENERAL, EXISTING y NEW', () => {
  assert.deepEqual(linkToCreateFields(GENERAL_LINK), {})
  assert.deepEqual(linkToCreateFields({ mode: 'EXISTING', fileId: 'f1' }), { fileId: 'f1' })
  assert.deepEqual(linkToCreateFields({ mode: 'EXISTING', fileId: '' }), {})
  assert.deepEqual(linkToCreateFields({ mode: 'NEW', fileId: '' }), { requiresNewDocument: true })
})

test('linkToCreateFields y linkToUpdateFields incluyen el nombre normalizado del documento nuevo', () => {
  assert.deepEqual(linkToCreateFields({ mode: 'NEW', fileId: '', documentName: ' anexo  uno ' }), { requiresNewDocument: true, requestedDocumentName: 'ANEXO UNO' })
  assert.deepEqual(linkToUpdateFields({ mode: 'NEW', fileId: '', documentName: ' anexo  uno ' }), { fileId: null, requiresNewDocument: true, requestedDocumentName: 'ANEXO UNO' })
  assert.deepEqual(linkToUpdateFields({ mode: 'NEW', fileId: '', documentName: '  ' }), { fileId: null, requiresNewDocument: true })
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
  assert.equal(validateLink({ mode: 'NEW', fileId: '', documentName: 'ANEXO' }), null)
})

test('validateLink exige nombre al cambiar a documento nuevo y conserva los vínculos sin cambios', () => {
  assert.equal(validateLink({ mode: 'NEW', fileId: '' }), 'Indica el nombre del documento nuevo.')
  assert.equal(validateLink({ mode: 'NEW', fileId: '', documentName: 'anexo' }, { mode: 'NEW', fileId: '' }), null)
  assert.equal(validateLink({ mode: 'NEW', fileId: '' }, { mode: 'NEW', fileId: '' }), null)
  assert.equal(validateLink({ mode: 'NEW', fileId: '' }, { mode: 'GENERAL', fileId: '' }), 'Indica el nombre del documento nuevo.')
})

test('validateLink ya no bloquea nombres vigentes ni pendientes', () => {
  assert.equal(
    validateLink({ mode: 'NEW', fileId: '', documentName: 'consentimiento  informado' }, { mode: 'GENERAL', fileId: '' }),
    null,
  )
  assert.equal(
    validateLink({ mode: 'NEW', fileId: '', documentName: 'ANEXO' }, { mode: 'GENERAL', fileId: '' }),
    null,
  )
})

test('linkableDocuments filtra no vigentes y kinds de reporte', () => {
  const documents = linkableDocuments([
    { id: 'f1', kind: 'ATTACHMENT', documentName: 'Consentimiento', version: 2, current: true },
    { id: 'f2', kind: 'ATTACHMENT', documentName: null, version: 3, current: true },
    { id: 'f3', kind: 'ATTACHMENT', documentName: 'Protocolo', version: 1, current: false },
    { id: 'f4', kind: 'REVIEW_REPORT', documentName: 'Informe', version: 1, current: true },
    { id: 'f5', kind: 'ATTACHMENT', documentName: 'Carta', version: 1, current: true },
  ])
  assert.deepEqual(documents, [
    { id: 'f5', label: 'Carta · v1' },
    { id: 'f1', label: 'Consentimiento · v2' },
    { id: 'f2', label: 'Documento · v3' },
  ])
})

test('linkableDocuments agrega el vínculo previo al final cuando ya no está vigente', () => {
  const documents = linkableDocuments(
    [{ id: 'f1', kind: 'ATTACHMENT', documentName: 'Protocolo', version: 3, current: true }],
    { fileId: 'old', label: 'Protocolo · v2' },
  )
  assert.deepEqual(documents, [
    { id: 'f1', label: 'Protocolo · v3' },
    { id: 'old', label: 'Protocolo · v2' },
  ])
})

test('linkableDocuments numera los documentos con el mismo nombre', () => {
  const documents = linkableDocuments([
    { id: 'x1', kind: 'ATTACHMENT', documentName: 'X', version: 1, current: true, documentId: 'doc-x1', createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'x2', kind: 'ATTACHMENT', documentName: 'X', version: 1, current: true, documentId: 'doc-x2', createdAt: '2026-01-02T00:00:00.000Z' },
  ])
  assert.deepEqual(documents.map((document) => document.label).sort(), ['X (2) · v1', 'X · v1'])
})

test('linkableDocuments mantiene el texto sin repetidos', () => {
  const documents = linkableDocuments([
    { id: 'a', kind: 'ATTACHMENT', documentName: 'Anexo', version: 1, current: true, documentId: 'doc-a', createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'b', kind: 'ATTACHMENT', documentName: 'Carta', version: 2, current: true, documentId: 'doc-b', createdAt: '2026-01-02T00:00:00.000Z' },
  ])
  assert.deepEqual(documents, [
    { id: 'a', label: 'Anexo · v1' },
    { id: 'b', label: 'Carta · v2' },
  ])
})

test('linkableDocuments no duplica el vínculo previo vigente', () => {
  const documents = linkableDocuments(
    [{ id: 'f1', kind: 'ATTACHMENT', documentName: 'Protocolo', version: 3, current: true }],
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
    { text: 'Documento: Documento (v1)', superseded: true },
  )
  assert.deepEqual(
    observationDocumentLabel({ requiresNewDocument: true }),
    { text: 'Requiere documento nuevo', superseded: false },
  )
  assert.equal(observationDocumentLabel({}), null)
})
