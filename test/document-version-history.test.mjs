import test from 'node:test'
import assert from 'node:assert/strict'
import {
  acceptanceNotice,
  groupVersionsByDocument,
  hasHistory,
  replacedVersionLabel,
  submissionFileActions,
  submissionItemView,
  versionBadgeLabel,
  versionGroupForFile,
} from '../src/features/protocolos/components/document-version-history.ts'

const protocolFile = (overrides = {}) => ({
  id: 'file-1',
  kind: 'ATTACHMENT',
  documentName: 'Consentimiento',
  documentId: 'doc-1',
  version: 1,
  reviewId: null,
  committee: null,
  originalName: 'consentimiento.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 10,
  current: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  replacedAt: null,
  ...overrides,
})

const submissionFile = (overrides = {}) => ({
  id: 'submission-file-1',
  action: 'REPLACE',
  documentName: 'Consentimiento',
  state: 'PENDING',
  fromVersion: 1,
  toVersion: 2,
  file: protocolFile(),
  replaces: protocolFile(),
  ...overrides,
})

test('agrupa por documentId y ordena las versiones de forma descendente', () => {
  const groups = groupVersionsByDocument([
    protocolFile({ id: 'v1', version: 1, current: false, replacedAt: '2026-02-01T00:00:00.000Z' }),
    protocolFile({ id: 'v3', version: 3, current: true }),
    protocolFile({ id: 'v2', version: 2, current: false, replacedAt: '2026-03-01T00:00:00.000Z' }),
  ], 'staff')

  assert.equal(groups.length, 1)
  assert.equal(groups[0].documentId, 'doc-1')
  assert.deepEqual(groups[0].versions.map((entry) => entry.version), [3, 2, 1])
})

test('ordena los grupos por título en español', () => {
  const groups = groupVersionsByDocument([
    protocolFile({ id: 'z', documentName: 'Zeta', documentId: 'doc-z' }),
    protocolFile({ id: 'p', kind: 'ATTACHMENT', documentName: null, documentId: 'doc-p' }),
    protocolFile({ id: 'a', documentName: 'Alfa', documentId: 'doc-a' }),
  ], 'staff')

  assert.deepEqual(groups.map((group) => group.title), ['ALFA', 'DOCUMENTO', 'ZETA'])
})

test('numera los documentos con el mismo nombre', () => {
  const groups = groupVersionsByDocument([
    protocolFile({ id: 'x1', documentId: 'doc-x1', documentName: 'X', createdAt: '2026-01-01T00:00:00.000Z' }),
    protocolFile({ id: 'x2', documentId: 'doc-x2', documentName: 'X', createdAt: '2026-01-02T00:00:00.000Z' }),
  ], 'staff')

  assert.deepEqual(groups.map((group) => group.title).sort(), ['X', 'X (2)'])
})

test('ignora REVIEW_REPORT y los archivos sin documentId', () => {
  const groups = groupVersionsByDocument([
    protocolFile({ id: 'report', kind: 'REVIEW_REPORT', documentId: 'doc-report', documentName: 'Informe' }),
    protocolFile({ id: 'no-document', documentId: null }),
    protocolFile({ id: 'valid', documentId: 'doc-valid' }),
  ], 'staff')

  assert.equal(groups.length, 1)
  assert.equal(groups[0].documentId, 'doc-valid')
})

test('etiqueta Vigente/Reemplazada y usa replacedAt como fecha cuando existe', () => {
  const groups = groupVersionsByDocument([
    protocolFile({ id: 'old', version: 1, current: false, createdAt: '2026-01-01T00:00:00.000Z', replacedAt: '2026-04-05T00:00:00.000Z' }),
    protocolFile({ id: 'new', version: 2, current: true, createdAt: '2026-05-01T00:00:00.000Z' }),
  ], 'staff')

  const [newer, older] = groups[0].versions
  assert.equal(newer.label, 'Vigente')
  assert.equal(newer.isCurrent, true)
  assert.equal(newer.date, '2026-05-01T00:00:00.000Z')
  assert.equal(older.label, 'Reemplazada')
  assert.equal(older.date, '2026-04-05T00:00:00.000Z')
  assert.equal(versionBadgeLabel({ current: true }), 'Vigente')
  assert.equal(versionBadgeLabel({ current: false }), 'Reemplazada')
})

test('oculta el nombre del autor en scope mine y lo muestra en staff', () => {
  const files = [protocolFile({ uploadedBy: { id: 'user-1', fullName: 'Ana Pérez' } })]

  assert.equal(groupVersionsByDocument(files, 'mine')[0].versions[0].uploadedByName, null)
  assert.equal(groupVersionsByDocument(files, 'staff')[0].versions[0].uploadedByName, 'Ana Pérez')
  assert.equal(groupVersionsByDocument([protocolFile()], 'staff')[0].versions[0].uploadedByName, null)
})

test('hasHistory indica si el documento tiene más de una versión', () => {
  assert.equal(hasHistory({ versions: [] }), false)
  assert.equal(hasHistory({ versions: [{}] }), false)
  assert.equal(hasHistory({ versions: [{}, {}] }), true)
})

test('versionGroupForFile devuelve el grupo del archivo con sus versiones descendentes', () => {
  const v1 = protocolFile({ id: 'v1', version: 1, current: false, replacedAt: '2026-02-01T00:00:00.000Z' })
  const v2 = protocolFile({ id: 'v2', version: 2, current: true })
  const group = versionGroupForFile([v1, v2], v1, 'staff')

  assert.ok(group)
  assert.equal(group.documentId, 'doc-1')
  assert.deepEqual(group.versions.map((entry) => entry.version), [2, 1])
})

test('versionGroupForFile devuelve null con una sola versión', () => {
  const file = protocolFile()
  assert.equal(versionGroupForFile([file], file, 'staff'), null)
})

test('versionGroupForFile devuelve null si documentId es null', () => {
  const file = protocolFile({ documentId: null })
  assert.equal(versionGroupForFile([file, protocolFile({ id: 'v2', version: 2, documentId: null })], file, 'staff'), null)
})

test('versionGroupForFile devuelve null para un REVIEW_REPORT', () => {
  const report = protocolFile({ id: 'report', kind: 'REVIEW_REPORT', documentName: 'Informe' })
  const other = protocolFile({ id: 'other', version: 2 })
  assert.equal(versionGroupForFile([report, other], report, 'staff'), null)
})

test('versionGroupForFile no mezcla versiones de otro documentId', () => {
  const target = protocolFile({ id: 'target', documentId: 'doc-target', version: 1 })
  const group = versionGroupForFile([
    target,
    protocolFile({ id: 'target-v2', documentId: 'doc-target', version: 2 }),
    protocolFile({ id: 'other-v1', documentId: 'doc-other', version: 1 }),
    protocolFile({ id: 'other-v2', documentId: 'doc-other', version: 4 }),
  ], target, 'staff')

  assert.ok(group)
  assert.equal(group.documentId, 'doc-target')
  assert.deepEqual(group.versions.map((entry) => entry.file.id), ['target-v2', 'target'])
})

test('submissionItemView describe un REPLACE', () => {
  assert.deepEqual(submissionItemView(submissionFile()), {
    actionLabel: 'Reemplaza',
    documentLabel: 'CONSENTIMIENTO',
    versionText: 'v1 → v2',
    statusLabel: 'Pendiente',
    statusTone: 'pending',
    canViewCurrent: true,
  })
})

test('submissionItemView describe un ADD con la versión nueva', () => {
  const view = submissionItemView(submissionFile({
    action: 'ADD',
    documentName: 'Nuevo documento',
    fromVersion: null,
    toVersion: 1,
    state: 'PROMOTED',
    replaces: null,
  }))
  assert.equal(view.actionLabel, 'Agrega')
  assert.equal(view.documentLabel, 'NUEVO DOCUMENTO')
  assert.equal(view.versionText, 'Nuevo · v1')
  assert.equal(view.statusLabel, 'Promovido')
  assert.equal(view.statusTone, 'success')
  assert.equal(view.canViewCurrent, false)

  assert.equal(submissionItemView(submissionFile({ action: 'ADD', toVersion: null })).versionText, 'Nuevo · v1')
})

test('submissionItemView describe un LEGACY y sus estados', () => {
  const legacy = submissionItemView(submissionFile({
    action: 'LEGACY',
    documentName: null,
    replaces: null,
    fromVersion: null,
    toVersion: null,
    state: 'NOT_APPLIED',
  }))
  assert.equal(legacy.actionLabel, 'Evidencia anterior')
  assert.equal(legacy.documentLabel, 'DOCUMENTO')
  assert.equal(legacy.versionText, '')
  assert.equal(legacy.statusLabel, 'Archivo de un envío anterior')
  assert.equal(legacy.statusTone, 'muted')
  assert.equal(legacy.canViewCurrent, false)

  const pending = submissionItemView(submissionFile({ state: 'PENDING' }))
  assert.equal(pending.statusLabel, 'Pendiente')
  assert.equal(pending.statusTone, 'pending')

  const promoted = submissionItemView(submissionFile({ state: 'PROMOTED' }))
  assert.equal(promoted.statusLabel, 'Promovido')
  assert.equal(promoted.statusTone, 'success')

  const notApplied = submissionItemView(submissionFile({ state: 'NOT_APPLIED' }))
  assert.equal(notApplied.statusLabel, 'No aplicado')
  assert.equal(notApplied.statusTone, 'neutral')
})

test('submissionItemView usa el documento reemplazado como respaldo del nombre', () => {
  const view = submissionItemView(submissionFile({
    documentName: null,
    replaces: protocolFile({ documentName: 'Consentimiento informado' }),
  }))
  assert.equal(view.documentLabel, 'CONSENTIMIENTO INFORMADO')

  assert.equal(submissionItemView(submissionFile({ replaces: null })).canViewCurrent, false)
})

test("submissionItemView usa «Documento» cuando no hay nombre ni documento de respaldo", () => {
  const view = submissionItemView(submissionFile({
    action: 'REPLACE',
    documentName: null,
    replaces: protocolFile({ kind: 'PROTOCOL', documentName: null }),
  }))
  assert.equal(view.documentLabel, 'DOCUMENTO')
})

test('etiqueta la versión reemplazada cuando el intento fue promovido', () => {
  assert.equal(replacedVersionLabel(submissionFile({ state: 'PROMOTED' })), 'Versión reemplazada (v1)')
  assert.equal(replacedVersionLabel(submissionFile({ state: 'PENDING' })), 'Versión actual (v1)')
  assert.equal(replacedVersionLabel(submissionFile({ state: 'NOT_APPLIED' })), 'Versión actual (v1)')
})

test('submissionFileActions habilita lo mismo en ambos scopes', () => {
  const replace = submissionFile()
  const add = submissionFile({ action: 'ADD', replaces: null })

  const expectedReplace = { viewNew: true, downloadNew: true, viewCurrent: true, downloadCurrent: true }
  const expectedAdd = { viewNew: true, downloadNew: true, viewCurrent: false, downloadCurrent: false }

  assert.deepEqual(submissionFileActions('staff', replace), expectedReplace)
  assert.deepEqual(submissionFileActions('mine', replace), expectedReplace)
  assert.deepEqual(submissionFileActions('staff', add), expectedAdd)
  assert.deepEqual(submissionFileActions('mine', add), expectedAdd)
})

test('acceptanceNotice depende de los archivos pendientes', () => {
  assert.equal(acceptanceNotice([]), null)
  assert.equal(acceptanceNotice([submissionFile({ state: 'PROMOTED' })]), null)
  assert.equal(acceptanceNotice([submissionFile({ state: 'NOT_APPLIED' })]), null)

  assert.equal(
    acceptanceNotice([submissionFile({ state: 'PENDING' })]),
    'Al aceptar se promoverá el archivo de este intento como versión vigente de su documento. Al rechazar no se aplicará.',
  )
  assert.equal(
    acceptanceNotice([
      submissionFile({ id: 'one', state: 'PENDING' }),
      submissionFile({ id: 'two', state: 'PENDING' }),
    ]),
    'Al aceptar se promoverán todos los archivos de este intento (2) como versión vigente de sus documentos. Al rechazar no se aplicará ninguno.',
  )
  assert.equal(
    acceptanceNotice([
      submissionFile({ id: 'one', state: 'PENDING' }),
      submissionFile({ id: 'two', state: 'PROMOTED' }),
    ]),
    'Al aceptar se promoverá el archivo de este intento como versión vigente de su documento. Al rechazar no se aplicará.',
  )
})
