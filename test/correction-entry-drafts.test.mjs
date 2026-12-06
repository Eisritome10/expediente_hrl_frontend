import test from 'node:test'
import assert from 'node:assert/strict'
import {
  attachmentCounter,
  draftsToEntries,
  emptyDraft,
  newDraftKey,
  observationDocumentHints,
  replaceableDocuments,
  suggestedAction,
  validateDrafts,
} from '../src/features/protocolos/components/correction-entry-drafts.ts'

const currentFiles = [
  { id: 'protocol', kind: 'PROTOCOL', documentName: null, current: true, version: 2, documentId: 'doc-protocol' },
  { id: 'consent', kind: 'ATTACHMENT', documentName: 'Consentimiento', current: true, version: 1, documentId: 'doc-consent' },
  { id: 'anexo', kind: 'ATTACHMENT', documentName: 'Anexo', current: true, version: 3, documentId: 'doc-anexo' },
  { id: 'old', kind: 'ATTACHMENT', documentName: 'Borrador', current: false, version: 1, documentId: 'doc-old' },
  { id: 'report', kind: 'REVIEW_REPORT', documentName: 'Informe', current: true, version: 1, documentId: null },
  { id: 'correction', kind: 'CORRECTION_SUBMISSION', documentName: 'Envío', current: true, version: 1, documentId: null },
]

const noReservations = { targetFileIds: [], documentNames: [] }
const draft = (overrides) => ({ ...emptyDraft(newDraftKey()), ...overrides })
const hint = (overrides) => ({ observationId: 'o1', kind: 'REPLACE', targetFileId: 'consent', label: 'Reemplazar «Consentimiento»', ...overrides })

test('replaceableDocuments solo ofrece vigentes PROTOCOL/ATTACHMENT en orden de protocolo y nombre', () => {
  assert.deepEqual(replaceableDocuments(currentFiles, noReservations), [
    { id: 'protocol', kind: 'PROTOCOL', label: 'Protocolo · v2' },
    { id: 'anexo', kind: 'ATTACHMENT', label: 'Anexo · v3' },
    { id: 'consent', kind: 'ATTACHMENT', label: 'Consentimiento · v1' },
  ])
})

test('replaceableDocuments excluye reservados salvo los keepIds de la propia fila', () => {
  const reservations = { targetFileIds: ['consent', 'protocol'], documentNames: [] }
  assert.deepEqual(replaceableDocuments(currentFiles, reservations), [
    { id: 'anexo', kind: 'ATTACHMENT', label: 'Anexo · v3' },
  ])
  assert.deepEqual(replaceableDocuments(currentFiles, reservations, ['consent']).map((document) => document.id), ['anexo', 'consent'])
})

test('replaceableDocuments ignora archivos no vigentes y tipos no reemplazables', () => {
  const ids = replaceableDocuments(currentFiles, noReservations).map((document) => document.id)
  assert.equal(ids.includes('old'), false)
  assert.equal(ids.includes('report'), false)
  assert.equal(ids.includes('correction'), false)
})

test('observationDocumentHints resuelve la versión vieja al vigente por documentId', () => {
  const hints = observationDocumentHints([
    { id: 'o1', document: { fileId: 'consent-v0', documentId: 'doc-consent', documentName: 'Consentimiento', kind: 'ATTACHMENT' } },
  ], currentFiles)
  assert.deepEqual(hints, [{
    observationId: 'o1',
    kind: 'REPLACE',
    targetFileId: 'consent',
    label: 'Reemplazar «Consentimiento»',
  }])
})

test('observationDocumentHints deja targetFileId nulo cuando ya no hay archivo vigente', () => {
  const hints = observationDocumentHints([
    { id: 'o1', document: { fileId: 'gone', documentId: 'doc-gone', documentName: null, kind: 'PROTOCOL' } },
    { id: 'o2', document: { fileId: 'old', documentId: null, documentName: 'Borrador', kind: 'ATTACHMENT' } },
  ], currentFiles)
  assert.deepEqual(hints, [
    { observationId: 'o1', kind: 'REPLACE', targetFileId: null, label: 'Reemplazar «Protocolo»' },
    { observationId: 'o2', kind: 'REPLACE', targetFileId: null, label: 'Reemplazar «Borrador»' },
  ])
})

test('observationDocumentHints agrega el hint ADD y ambos cuando la observación pide las dos cosas', () => {
  const hints = observationDocumentHints([
    { id: 'o1', requiresNewDocument: true },
    { id: 'o2', requiresNewDocument: true, document: { fileId: 'protocol', documentId: null, documentName: 'Protocolo', kind: 'PROTOCOL' } },
  ], currentFiles)
  assert.deepEqual(hints, [
    { observationId: 'o1', kind: 'ADD', targetFileId: null, label: 'Agregar un documento nuevo' },
    { observationId: 'o2', kind: 'REPLACE', targetFileId: 'protocol', label: 'Reemplazar «Protocolo»' },
    { observationId: 'o2', kind: 'ADD', targetFileId: null, label: 'Agregar un documento nuevo' },
  ])
})

test('suggestedAction solo propone con un único hint completo', () => {
  assert.deepEqual(suggestedAction([hint()]), { action: 'REPLACE', targetFileId: 'consent' })
  assert.deepEqual(suggestedAction([hint({ kind: 'ADD', targetFileId: null })]), { action: 'ADD', targetFileId: '' })
  assert.equal(suggestedAction([]), null)
  assert.equal(suggestedAction([hint(), hint({ observationId: 'o2' })]), null)
  assert.equal(suggestedAction([hint({ targetFileId: null })]), null)
})

test('draftsToEntries envía solo filas con archivo y acción completa, incluida un alta sin nombre', () => {
  const file = { name: 'nuevo.pdf', size: 10 }
  const entries = draftsToEntries([
    draft({}),
    draft({ file, action: 'REPLACE', targetFileId: 'consent' }),
    draft({ file, action: 'ADD', documentName: 'Nuevo anexo' }),
    draft({ file, action: 'ADD', documentName: '' }),
    draft({ file, action: 'REPLACE', targetFileId: '' }),
    draft({ file: null, action: 'ADD', documentName: 'Sin archivo' }),
  ])
  assert.deepEqual(entries, [
    { file, item: { action: 'REPLACE', targetFileId: 'consent' } },
    { file, item: { action: 'ADD', documentName: 'Nuevo anexo' } },
    { file, item: { action: 'ADD', documentName: '' } },
  ])
  assert.deepEqual(draftsToEntries([]), [])
})

test('validateDrafts devuelve el primer problema de cada fila', () => {
  const file = { name: 'x.pdf', size: 1 }
  assert.equal(validateDrafts([]), null)
  assert.equal(validateDrafts([draft({ file, action: 'ADD', documentName: '' })]), null)
  assert.equal(validateDrafts([draft({ file, action: 'REPLACE', targetFileId: 'consent' })]), null)
  assert.equal(validateDrafts([draft({})]), 'Cada fila necesita un archivo.')
  assert.equal(validateDrafts([draft({ file })]), 'Elige qué hacer con cada archivo: reemplazar un documento o agregar uno nuevo.')
  assert.equal(validateDrafts([draft({ file, action: 'REPLACE' })]), 'Elige el documento que reemplaza cada archivo.')
})

test('attachmentCounter suma adjuntos, reservas y altas del intento', () => {
  assert.deepEqual(attachmentCounter({
    attachedDocuments: ['Consentimiento', 'Anexo'],
    reservations: { targetFileIds: ['consent'], documentNames: ['Reservado'] },
    drafts: [
      draft({ action: 'ADD' }),
      draft({ action: 'REPLACE', targetFileId: 'consent' }),
      draft({ action: 'ADD' }),
    ],
  }), { used: 5, max: 10 })
  assert.deepEqual(attachmentCounter({ attachedDocuments: [], reservations: noReservations, drafts: [] }), { used: 0, max: 10 })
})

test('newDraftKey produce keys únicas y emptyDraft nace vacío', () => {
  const first = newDraftKey()
  const second = newDraftKey()
  assert.notEqual(first, second)
  assert.match(first, /^draft-\d+$/)
  assert.deepEqual(emptyDraft('fila'), { key: 'fila', file: null, action: '', targetFileId: '', documentName: '' })
})
