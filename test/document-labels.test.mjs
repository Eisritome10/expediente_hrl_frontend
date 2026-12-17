import test from 'node:test'
import assert from 'node:assert/strict'
import { documentDisplayNames } from '../src/features/protocolos/components/document-labels.ts'

const file = (overrides = {}) => ({
  id: 'file-1',
  documentId: 'doc-1',
  documentName: 'Consentimiento',
  createdAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
})

test('sin repetidos conserva el nombre tal cual', () => {
  const names = documentDisplayNames([
    file({ id: 'a', documentId: 'doc-a', documentName: 'Consentimiento' }),
    file({ id: 'b', documentId: 'doc-b', documentName: 'Carta' }),
  ])
  assert.equal(names.get('a'), 'Consentimiento')
  assert.equal(names.get('b'), 'Carta')
})

test('numera los documentos distintos con el mismo nombre por su primera versión', () => {
  const names = documentDisplayNames([
    file({ id: 'segundo-v1', documentId: 'doc-2', createdAt: '2026-03-01T00:00:00.000Z' }),
    file({ id: 'primero-v1', documentId: 'doc-1', createdAt: '2026-01-01T00:00:00.000Z' }),
    file({ id: 'tercero-v1', documentId: 'doc-3', createdAt: '2026-05-01T00:00:00.000Z' }),
  ])
  assert.equal(names.get('primero-v1'), 'Consentimiento')
  assert.equal(names.get('segundo-v1'), 'Consentimiento (2)')
  assert.equal(names.get('tercero-v1'), 'Consentimiento (3)')
})

test('las versiones de un mismo documento comparten la numeración', () => {
  const names = documentDisplayNames([
    file({ id: 'repetido', documentId: 'doc-2', createdAt: '2026-02-01T00:00:00.000Z' }),
    file({ id: 'primero-v2', documentId: 'doc-1', createdAt: '2026-04-01T00:00:00.000Z' }),
    file({ id: 'primero-v1', documentId: 'doc-1', createdAt: '2026-01-01T00:00:00.000Z' }),
    file({ id: 'repetido-v2', documentId: 'doc-2', createdAt: '2026-06-01T00:00:00.000Z' }),
  ])
  assert.equal(names.get('primero-v1'), 'Consentimiento')
  assert.equal(names.get('primero-v2'), 'Consentimiento')
  assert.equal(names.get('repetido'), 'Consentimiento (2)')
  assert.equal(names.get('repetido-v2'), 'Consentimiento (2)')
})

test('la numeración se recorre al quitar el más antiguo', () => {
  const names = documentDisplayNames([
    file({ id: 'segundo', documentId: 'doc-2', createdAt: '2026-03-01T00:00:00.000Z' }),
    file({ id: 'tercero', documentId: 'doc-3', createdAt: '2026-05-01T00:00:00.000Z' }),
  ])
  assert.equal(names.get('segundo'), 'Consentimiento')
  assert.equal(names.get('tercero'), 'Consentimiento (2)')
})

test('agrupa por id cuando el archivo no tiene documentId', () => {
  const names = documentDisplayNames([
    file({ id: 'suelto-1', documentId: null, createdAt: '2026-01-01T00:00:00.000Z' }),
    file({ id: 'suelto-2', documentId: null, createdAt: '2026-02-01T00:00:00.000Z' }),
  ])
  assert.equal(names.get('suelto-1'), 'Consentimiento')
  assert.equal(names.get('suelto-2'), 'Consentimiento (2)')
})

test('cuenta como repetido aunque cambien mayúsculas o acentos y muestra el nombre del más antiguo', () => {
  const names = documentDisplayNames([
    file({ id: 'primero', documentId: 'doc-1', documentName: 'Consentimiento informado', createdAt: '2026-01-01T00:00:00.000Z' }),
    file({ id: 'segundo', documentId: 'doc-2', documentName: 'CONSENTIMIENTO INFORMÁDO', createdAt: '2026-02-01T00:00:00.000Z' }),
  ])
  assert.equal(names.get('primero'), 'Consentimiento informado')
  assert.equal(names.get('segundo'), 'Consentimiento informado (2)')
})

test('usa «Documento» cuando el nombre está vacío', () => {
  const names = documentDisplayNames([
    file({ id: 'sin-nombre', documentId: 'doc-1', documentName: null }),
    file({ id: 'con-nombre', documentId: 'doc-2', documentName: 'Carta', createdAt: '2026-02-01T00:00:00.000Z' }),
  ])
  assert.equal(names.get('sin-nombre'), 'Documento')
  assert.equal(names.get('con-nombre'), 'Carta')
})
