import test from 'node:test'
import assert from 'node:assert/strict'
import { formatDateOnly } from '../src/lib/date-format.ts'
import {
  NO_FIELD_CHANGES_TEXT,
  NO_FIELD_DETAIL_TEXT,
  PROTOCOL_CHANGE_KIND_LABELS,
  UNKNOWN_CHANGE_AUTHOR,
  buildProtocolChangeHistory,
  formatChangeDisplay,
  normalizeAppliedChanges,
  protocolChangeEmptyText,
} from '../src/features/protocolos/components/protocol-change-history.ts'

const edit = (overrides = {}) => ({
  id: 'edit-1',
  editedByName: 'Comité CIC',
  createdAt: '2026-02-01T10:00:00.000Z',
  ...overrides,
})

const correction = (overrides = {}) => ({
  id: 'correction-1',
  comment: 'Se corrigió el título',
  createdAt: '2026-02-02T10:00:00.000Z',
  registeredByName: 'OADI',
  appliedChanges: { fields: [], files: [] },
  ...overrides,
})

test('ordena por fecha descendente y desempata por id descendente', () => {
  const entries = buildProtocolChangeHistory({
    edits: [edit({ id: 'a', createdAt: '2026-01-01T00:00:00.000Z' })],
    corrections: [
      correction({ id: 'b', createdAt: '2026-01-03T00:00:00.000Z' }),
      correction({ id: 'c', createdAt: '2026-01-03T00:00:00.000Z' }),
    ],
  })

  assert.deepEqual(entries.map((entry) => entry.id), ['correction-c', 'correction-b', 'edit-a'])
})

test('usa las etiquetas de cada tipo de cambio', () => {
  const entries = buildProtocolChangeHistory({
    edits: [edit()],
    corrections: [correction()],
  })
  const editEntry = entries.find((entry) => entry.kind === 'EDIT')
  const correctionEntry = entries.find((entry) => entry.kind === 'CORRECTION')

  assert.equal(editEntry.kind, 'EDIT')
  assert.equal(editEntry.label, PROTOCOL_CHANGE_KIND_LABELS.EDIT)
  assert.equal(editEntry.label, 'Edición del comité')
  assert.equal(correctionEntry.kind, 'CORRECTION')
  assert.equal(correctionEntry.label, PROTOCOL_CHANGE_KIND_LABELS.CORRECTION)
  assert.equal(correctionEntry.label, 'Observación corregida')
})

test('un diff nulo es un registro antiguo sin detalle', () => {
  const entries = buildProtocolChangeHistory({
    edits: [edit({ changes: null })],
    corrections: [correction({ appliedChanges: undefined })],
  })

  for (const entry of entries) {
    assert.equal(entry.hasDetail, false)
    assert.deepEqual(entry.fields, [])
    assert.deepEqual(entry.files, [])
    assert.equal(protocolChangeEmptyText(entry), NO_FIELD_DETAIL_TEXT)
  }
})

test('un diff vacío es un registro nuevo sin cambios de datos', () => {
  const [entry] = buildProtocolChangeHistory({
    corrections: [correction({ appliedChanges: { fields: [], files: [] } })],
  })

  assert.equal(entry.hasDetail, true)
  assert.equal(protocolChangeEmptyText(entry), NO_FIELD_CHANGES_TEXT)
})

test('usa el autor de respaldo y normaliza el comentario vacío', () => {
  const entries = buildProtocolChangeHistory({
    corrections: [
      correction({ id: 'sin-autor', registeredByName: null, comment: '   ' }),
      correction({ id: 'con-autor', registeredByName: 'Ana Pérez', comment: 'Texto' }),
    ],
  })

  const sinAutor = entries.find((entry) => entry.id === 'correction-sin-autor')
  const conAutor = entries.find((entry) => entry.id === 'correction-con-autor')

  assert.equal(sinAutor.author, UNKNOWN_CHANGE_AUTHOR)
  assert.equal(sinAutor.author, 'Personal OADI')
  assert.equal(sinAutor.comment, null)
  assert.equal(conAutor.author, 'Ana Pérez')
  assert.equal(conAutor.comment, 'Texto')
})

test('las ediciones no llevan comentario y conservan su autor', () => {
  const [entry] = buildProtocolChangeHistory({
    edits: [edit({ editedByName: 'Comité CIEI' })],
  })

  assert.equal(entry.author, 'Comité CIEI')
  assert.equal(entry.comment, null)
})

test('formatea fechas YYYY-MM-DD y deja el resto igual', () => {
  const [entry] = buildProtocolChangeHistory({
    edits: [
      edit({
        changes: {
          fields: [
            {
              field: 'startDate',
              label: 'Fecha de inicio',
              previousDisplay: '2026-03-05',
              nextDisplay: 'Sin fecha',
            },
          ],
          files: [],
        },
      }),
    ],
  })

  assert.equal(formatChangeDisplay('2026-03-05'), formatDateOnly('2026-03-05'))
  assert.equal(formatChangeDisplay('Sin fecha'), 'Sin fecha')
  assert.equal(entry.fields[0].previousDisplay, formatDateOnly('2026-03-05'))
  assert.equal(entry.fields[0].nextDisplay, 'Sin fecha')
})

test('conserva los archivos de la entrada', () => {
  const files = [
    { action: 'REPLACE', documentName: 'Consentimiento', fileName: 'consentimiento-v2.pdf', fromVersion: 1, toVersion: 2 },
    { action: 'ADD', documentName: 'Anexo', fileName: 'anexo.pdf', toVersion: 1 },
  ]
  const [entry] = buildProtocolChangeHistory({
    corrections: [correction({ appliedChanges: { fields: [], files } })],
  })

  assert.deepEqual(entry.files, files)
  assert.equal(protocolChangeEmptyText(entry), null)
})

test('normaliza fields y files inválidos a listas vacías', () => {
  const normalized = normalizeAppliedChanges({ fields: 'nada', files: 42 })

  assert.equal(normalized.hasDetail, true)
  assert.deepEqual(normalized.fields, [])
  assert.deepEqual(normalized.files, [])

  const [entry] = buildProtocolChangeHistory({
    corrections: [correction({ appliedChanges: { fields: 'nada', files: null } })],
  })
  assert.deepEqual(entry.fields, [])
  assert.deepEqual(entry.files, [])
  assert.equal(protocolChangeEmptyText(entry), NO_FIELD_CHANGES_TEXT)
})

test('ignora entradas nulas sin romper el orden', () => {
  const entries = buildProtocolChangeHistory({
    edits: [null, edit({ id: 'viva' })],
    corrections: [null, correction({ id: 'tambien-viva' })],
  })

  assert.deepEqual(entries.map((entry) => entry.id), ['correction-tambien-viva', 'edit-viva'])
})

test('sin argumentos devuelve una lista vacía', () => {
  assert.deepEqual(buildProtocolChangeHistory(), [])
  assert.deepEqual(buildProtocolChangeHistory({ edits: null, corrections: undefined }), [])
})
