import test from 'node:test'
import assert from 'node:assert/strict'
import {
  matchDraftAttachments,
  buildWizardDraftFiles,
  unadoptedDraftAttachments,
  incompleteWizardRows,
  hasWizardDraftFiles,
  attachmentsWithoutType,
  defaultDraftFileName,
  draftFileExtension,
} from '../src/features/protocolos/components/protocol-draft-files.ts'

const draftFile = (overrides = {}) => ({
  id: 'archivo',
  draftId: 'borrador',
  kind: 'ATTACHMENT',
  documentName: null,
  documentType: null,
  originalName: 'archivo.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 1024,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
})

const rows = (...values) => values.map((value) => ({ value }))

const legacyProtocol = draftFile({
  id: 'protocolo',
  kind: 'PROTOCOL',
  documentName: null,
  originalName: 'Protocolo de investigación.pdf',
})

test('empareja adjuntos por nombre normalizado e ignora el archivo legado de protocolo', () => {
  const consentimiento = draftFile({ id: 'a', documentName: 'Consentimiento informado' })
  const informe = draftFile({ id: 'b', documentName: 'Informe final' })
  const files = [
    draftFile({ id: 'p', kind: 'PROTOCOL', documentName: 'consentimiento informado' }),
    consentimiento,
    informe,
  ]

  assert.deepEqual(
    matchDraftAttachments(rows('  consentimiento informado  ', 'INFORME final'), files),
    [consentimiento, informe],
  )
})

test('un archivo se usa una sola vez y las filas sin nombre o sin coincidencia quedan vacías', () => {
  const archivo = draftFile({ id: 'unico', documentName: 'Anexo A' })

  assert.deepEqual(matchDraftAttachments(rows('Anexo A', 'anexo a', 'ANEXO A'), [archivo]), [archivo, null, null])
  assert.deepEqual(matchDraftAttachments(rows('', '   ', 'Otro'), [archivo]), [null, null, null])
  assert.deepEqual(matchDraftAttachments([], [archivo]), [])
})

test('dos filas "X" emparejan uno a uno los dos archivos llamados "X"', () => {
  const primero = draftFile({ id: 'x1', documentName: 'X', createdAt: '2026-01-01T00:00:00.000Z' })
  const segundo = draftFile({ id: 'x2', documentName: 'X', createdAt: '2026-01-02T00:00:00.000Z' })

  assert.deepEqual(matchDraftAttachments(rows('X', 'x'), [primero, segundo]), [primero, segundo])
  assert.deepEqual(matchDraftAttachments(rows('X', 'X'), [primero]), [primero, null])
})

test('buildWizardDraftFiles solo alinea adjuntos por fila', () => {
  const consentimiento = draftFile({ id: 'a', documentName: 'Consentimiento' })
  const informe = draftFile({ id: 'b', documentName: 'Informe' })
  const files = [legacyProtocol, consentimiento, informe]

  assert.deepEqual(buildWizardDraftFiles(rows('Consentimiento', 'Informe'), files), {
    attachments: [consentimiento, informe],
  })
  assert.deepEqual(buildWizardDraftFiles(rows('Consentimiento'), [consentimiento]), {
    attachments: [consentimiento],
  })
  assert.deepEqual(buildWizardDraftFiles([], []), { attachments: [] })
})

test('unadoptedDraftAttachments ordena por createdAt ascendente y excluye adoptados y protocolos', () => {
  const adoptado = draftFile({ id: 'a', documentName: 'Adoptado', createdAt: '2026-01-04T00:00:00.000Z' })
  const nuevo = draftFile({ id: 'b', documentName: 'Nuevo', createdAt: '2026-01-03T00:00:00.000Z' })
  const viejo = draftFile({ id: 'c', documentName: 'Viejo', createdAt: '2026-01-01T00:00:00.000Z' })
  const empate = draftFile({ id: 'd', documentName: 'Empate', createdAt: '2026-01-01T00:00:00.000Z' })
  const files = [legacyProtocol, nuevo, adoptado, viejo, empate]

  assert.deepEqual(unadoptedDraftAttachments(rows('Adoptado'), files), [viejo, empate, nuevo])
  assert.deepEqual(unadoptedDraftAttachments([], files), [viejo, empate, nuevo, adoptado])
})

test('incompleteWizardRows marca filas vacías, filas sin archivo y archivos sin fila', () => {
  const a = draftFile({ id: 'a', documentName: 'A' })
  const c = draftFile({ id: 'c', documentName: 'C' })
  const files = { attachments: [a, null, c] }

  assert.deepEqual(incompleteWizardRows(files, rows('A', ' ', 'C', '')), [1, 3])
  assert.deepEqual(incompleteWizardRows({ attachments: [a, c] }, rows('A')), [1])
  assert.deepEqual(incompleteWizardRows({ attachments: [] }, rows('A', 'B')), [0, 1])
  assert.deepEqual(incompleteWizardRows({ attachments: [] }, []), [])
})

test('hasWizardDraftFiles detecta algún adjunto cargado', () => {
  assert.equal(hasWizardDraftFiles({ attachments: [] }), false)
  assert.equal(hasWizardDraftFiles({ attachments: [null, null] }), false)
  assert.equal(hasWizardDraftFiles({ attachments: [draftFile()] }), true)
  assert.equal(hasWizardDraftFiles({ attachments: [null, draftFile()] }), true)
})

test('attachmentsWithoutType marca los adjuntos con archivo pero sin tipo de documento', () => {
  const typed = draftFile({ id: 'con-tipo', documentType: 'CONSENTIMIENTO INFORMADO' })
  const empty = draftFile({ id: 'sin-tipo', documentType: null })
  const blank = draftFile({ id: 'en-blanco', documentType: '   ' })
  assert.deepEqual(attachmentsWithoutType({ attachments: [typed] }), [])
  assert.deepEqual(attachmentsWithoutType({ attachments: [typed, empty, null, blank] }).map((file) => file.id), ['sin-tipo', 'en-blanco'])
  assert.deepEqual(attachmentsWithoutType({ attachments: [null] }), [])
})

test('defaultDraftFileName quita la extensión y aplica MAYÚSCULAS sin sufijos automáticos', () => {
  assert.equal(defaultDraftFileName('Propuesta de investigación.docx'), 'PROPUESTA DE INVESTIGACIÓN')
  assert.equal(defaultDraftFileName('  Mi protocolo  .pdf'), 'MI PROTOCOLO')
  assert.equal(defaultDraftFileName('sin-extension'), 'SIN-EXTENSION')
  assert.equal(defaultDraftFileName('informe ñandú.pdf'), 'INFORME ÑANDÚ')
})

test('defaultDraftFileName usa «DOCUMENTO» cuando el nombre queda vacío', () => {
  assert.equal(defaultDraftFileName('   .pdf'), 'DOCUMENTO')
  assert.equal(defaultDraftFileName(''), 'DOCUMENTO')
})

test('dos archivos con el mismo nombre generan el mismo nombre por defecto', () => {
  assert.equal(defaultDraftFileName('Informe.pdf'), 'INFORME')
  assert.equal(defaultDraftFileName('informe final.pdf'), 'INFORME FINAL')
  assert.equal(defaultDraftFileName('Informe.pdf'), defaultDraftFileName('INFORME.pdf'))
})

test('defaultDraftFileName limita a 180 code points sin cortar emojis', () => {
  const emoji = '😀'.repeat(200)
  const result = defaultDraftFileName(`${emoji}.pdf`)

  assert.equal(Array.from(result).length, 180)
  assert.equal(result.length, 360)
  assert.equal(result, '😀'.repeat(180))
  assert.ok(result.isWellFormed())
})

test('defaultDraftFileName recorta nombres largos a 180 code points', () => {
  const long = 'a'.repeat(200)
  assert.equal(Array.from(defaultDraftFileName(`${long}.pdf`)).length, 180)
  assert.equal(defaultDraftFileName(`${long}.pdf`), 'A'.repeat(180))
})

test('draftFileExtension devuelve la extensión en minúsculas con punto o vacío', () => {
  assert.equal(draftFileExtension('Informe.PDF'), '.pdf')
  assert.equal(draftFileExtension('informe.final.DOCX'), '.docx')
  assert.equal(draftFileExtension('sin-extension'), '')
  assert.equal(draftFileExtension('.oculto'), '')
})
