import test from 'node:test'
import assert from 'node:assert/strict'
import {
  matchDraftAttachments,
  buildWizardDraftFiles,
  unadoptedDraftAttachments,
  incompleteWizardRows,
  hasWizardDraftFiles,
  defaultDraftFileName,
  draftFileExtension,
} from '../src/features/protocolos/components/protocol-draft-files.ts'

const draftFile = (overrides = {}) => ({
  id: 'archivo',
  draftId: 'borrador',
  kind: 'ATTACHMENT',
  documentName: null,
  originalName: 'archivo.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 1024,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
})

const rows = (...values) => values.map((value) => ({ value }))

const protocol = draftFile({
  id: 'protocolo',
  kind: 'PROTOCOL',
  documentName: null,
  originalName: 'Protocolo de investigación.pdf',
})

test('empareja adjuntos por nombre normalizado e ignora el protocolo', () => {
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

test('buildWizardDraftFiles toma el primer protocolo y alinea adjuntos por fila', () => {
  const consentimiento = draftFile({ id: 'a', documentName: 'Consentimiento' })
  const informe = draftFile({ id: 'b', documentName: 'Informe' })
  const files = [protocol, consentimiento, informe]

  assert.deepEqual(buildWizardDraftFiles(rows('Consentimiento', 'Informe'), files), {
    protocol,
    attachments: [consentimiento, informe],
  })
  assert.deepEqual(buildWizardDraftFiles(rows('Consentimiento'), [consentimiento]), {
    protocol: null,
    attachments: [consentimiento],
  })
  assert.deepEqual(buildWizardDraftFiles([], []), { protocol: null, attachments: [] })
})

test('unadoptedDraftAttachments ordena por createdAt ascendente y excluye adoptados y protocolos', () => {
  const adoptado = draftFile({ id: 'a', documentName: 'Adoptado', createdAt: '2026-01-04T00:00:00.000Z' })
  const nuevo = draftFile({ id: 'b', documentName: 'Nuevo', createdAt: '2026-01-03T00:00:00.000Z' })
  const viejo = draftFile({ id: 'c', documentName: 'Viejo', createdAt: '2026-01-01T00:00:00.000Z' })
  const empate = draftFile({ id: 'd', documentName: 'Empate', createdAt: '2026-01-01T00:00:00.000Z' })
  const files = [protocol, nuevo, adoptado, viejo, empate]

  assert.deepEqual(unadoptedDraftAttachments(rows('Adoptado'), files), [viejo, empate, nuevo])
  assert.deepEqual(unadoptedDraftAttachments([], files), [viejo, empate, nuevo, adoptado])
})

test('incompleteWizardRows marca filas vacías, filas sin archivo y archivos sin fila', () => {
  const a = draftFile({ id: 'a', documentName: 'A' })
  const c = draftFile({ id: 'c', documentName: 'C' })
  const files = { protocol, attachments: [a, null, c] }

  assert.deepEqual(incompleteWizardRows(files, rows('A', ' ', 'C', '')), [1, 3])
  assert.deepEqual(incompleteWizardRows({ protocol: null, attachments: [a, c] }, rows('A')), [1])
  assert.deepEqual(incompleteWizardRows({ protocol, attachments: [] }, rows('A', 'B')), [0, 1])
  assert.deepEqual(incompleteWizardRows({ protocol: null, attachments: [] }, []), [])
})

test('hasWizardDraftFiles detecta protocolo o algún adjunto', () => {
  assert.equal(hasWizardDraftFiles({ protocol: null, attachments: [] }), false)
  assert.equal(hasWizardDraftFiles({ protocol: null, attachments: [null, null] }), false)
  assert.equal(hasWizardDraftFiles({ protocol, attachments: [] }), true)
  assert.equal(hasWizardDraftFiles({ protocol: null, attachments: [null, draftFile()] }), true)
})

test('defaultDraftFileName del protocolo quita la extensión, aplica MAYÚSCULAS y usa «PROTOCOLO» si queda vacío', () => {
  assert.equal(defaultDraftFileName('protocol', 'Propuesta de investigación.docx', []), 'PROPUESTA DE INVESTIGACIÓN')
  assert.equal(defaultDraftFileName('protocol', '  Mi protocolo  .pdf', []), 'MI PROTOCOLO')
  assert.equal(defaultDraftFileName('protocol', '   .pdf', []), 'PROTOCOLO')
  assert.equal(defaultDraftFileName('protocol', 'sin-extension', []), 'SIN-EXTENSION')
  assert.equal(defaultDraftFileName('protocol', '', []), 'PROTOCOLO')
})

test('defaultDraftFileName del protocolo limita a 180 code points sin cortar emojis', () => {
  const emoji = '😀'.repeat(200)
  const result = defaultDraftFileName('protocol', `${emoji}.pdf`, [])

  assert.equal(Array.from(result).length, 180)
  assert.equal(result.length, 360)
  assert.equal(result, '😀'.repeat(180))
  assert.ok(result.isWellFormed())
})

test('defaultDraftFileName del adjunto aplica MAYÚSCULAS y unicidad con sufijo', () => {
  assert.equal(defaultDraftFileName('attachment', 'Informe final.pdf', []), 'INFORME FINAL')
  assert.equal(defaultDraftFileName('attachment', 'Informe.pdf', ['INFORME']), 'INFORME (2)')
  assert.equal(defaultDraftFileName('attachment', 'Informe.pdf', ['informe', 'Informe (2)']), 'INFORME (3)')
  assert.equal(defaultDraftFileName('attachment', '.pdf', []), 'DOCUMENTO')
  assert.equal(defaultDraftFileName('attachment', 'informe ñandú.pdf', []), 'INFORME ÑANDÚ')
})

test('defaultDraftFileName del adjunto respeta el tope de 180 code points con sufijo', () => {
  const long = 'a'.repeat(200)
  const result = defaultDraftFileName('attachment', `${long}.pdf`, [long.slice(0, 180)])

  assert.equal(Array.from(result).length, 180)
  assert.equal(result, `${'A'.repeat(176)} (2)`)

  const unique = defaultDraftFileName('attachment', `${long}.pdf`, [long.slice(0, 180), long.slice(0, 176) + ' (2)'])
  assert.equal(Array.from(unique).length, 180)
  assert.equal(unique, `${'A'.repeat(176)} (3)`)
})

test('draftFileExtension devuelve la extensión en minúsculas con punto o vacío', () => {
  assert.equal(draftFileExtension('Informe.PDF'), '.pdf')
  assert.equal(draftFileExtension('informe.final.DOCX'), '.docx')
  assert.equal(draftFileExtension('sin-extension'), '')
  assert.equal(draftFileExtension('.oculto'), '')
})
