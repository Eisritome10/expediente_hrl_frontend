import test from 'node:test'
import assert from 'node:assert/strict'
import { documentNameFromFile, viewableMimeType, PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE } from '../src/features/protocolos/components/protocol-file-rules.ts'
import { validateProtocolFile, PROTOCOL_FILE_MAX_BYTES, PROTOCOL_FILE_TOO_LARGE_MESSAGE, PROTOCOL_FILE_EMPTY_MESSAGE, PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE, groupProtocolFiles, matchProtocolAttachments, normalizeDocumentName, canUploadReviewReport } from '../src/features/protocolos/components/protocol-file-rules.ts'

test('adjuntos aceptan todos los formatos permitidos sin distinguir mayúsculas', () => {
  for (const name of ['protocolo.pdf', 'protocolo.docx', 'PROTOCOLO.PDF', 'protocolo.DoCx', 'foto.JPG', 'foto.jpeg', 'foto.png', 'foto.webp', 'respuesta.txt']) {
    assert.equal(validateProtocolFile({ name, size: 1 }, 'attachment'), null)
  }
})

test('protocolo solo admite PDF o DOCX y tiene un mensaje propio', () => {
  for (const name of ['protocolo.pdf', 'PROTOCOLO.PDF', 'protocolo.DoCx']) {
    assert.equal(validateProtocolFile({ name, size: 1 }, 'protocol'), null)
  }
  assert.equal(PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE, 'El archivo del protocolo debe ser PDF o DOCX')
  for (const name of ['foto.jpg', 'foto.JPEG', 'foto.png', 'foto.webp', 'texto.txt', 'archivo.doc', 'archivo', 'archivo.pdf.exe', 'archivo.pdf.']) {
    assert.equal(validateProtocolFile({ name, size: 1 }, 'protocol'), PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE)
  }
})

test('ambos tipos rechazan archivos vacíos y mayores de 20 MB antes de validar extensión', () => {
  for (const slot of ['protocol', 'attachment']) {
    assert.equal(validateProtocolFile({ name: 'archivo.pdf', size: PROTOCOL_FILE_MAX_BYTES }, slot), null)
    assert.equal(validateProtocolFile({ name: 'archivo.exe', size: PROTOCOL_FILE_MAX_BYTES + 1 }, slot), PROTOCOL_FILE_TOO_LARGE_MESSAGE)
    for (const size of [0, -1]) {
      assert.equal(validateProtocolFile({ name: 'archivo.exe', size }, slot), PROTOCOL_FILE_EMPTY_MESSAGE)
    }
  }
})

test('vista previa solo ofrece MIME de PDF, imágenes y texto, según la extensión final', () => {
  for (const [name, mime] of [
    ['archivo.PDF', 'application/pdf'], ['foto.JpG', 'image/jpeg'], ['foto.jpeg', 'image/jpeg'],
    ['foto.PNG', 'image/png'], ['foto.WebP', 'image/webp'], ['texto.TXT', 'text/plain'],
    ['archivo.docx', null], ['archivo.DOCX', null], ['archivo.doc', null], ['archivo', null],
    ['pdf', null], ['', null], ['archivo.pdf.exe', null], ['archivo.pdf.', null],
  ]) assert.equal(viewableMimeType(name), mime)
})

test('nombre sugerido elimina solo la última extensión, recorta espacios y usa DOCUMENTO si queda vacío', () => {
  for (const [name, expected] of [
    [' consentimiento.PDF', 'consentimiento'], ['anexo.final.docx', 'anexo.final'],
    ['sin extensión', 'sin extensión'], [' archivo .txt', 'archivo'],
    ['', 'DOCUMENTO'], ['   ', 'DOCUMENTO'], ['.pdf', 'DOCUMENTO'],
  ]) assert.equal(documentNameFromFile(name, []), expected)
})

test('nombres únicos comparan con trim y mayúsculas sin alterar los existentes', () => {
  const existing = [' ÁNEXO ', 'ánexo (2)', ' Ánexo (3) ']
  assert.equal(documentNameFromFile('ánexo.pdf', existing), 'ánexo (4)')
  assert.deepEqual(existing, [' ÁNEXO ', 'ánexo (2)', ' Ánexo (3) '])
  assert.equal(documentNameFromFile('ánexo.pdf', ['ÁNEXO', 'ÁNEXO (3)']), 'ánexo (2)')
  assert.equal(documentNameFromFile('.pdf', [' documento ']), 'DOCUMENTO (2)')
})

test('nombres y sufijos respetan el máximo de 200 incluso al truncar y llegar a dos dígitos', () => {
  const base = 'a'.repeat(200)
  assert.equal(documentNameFromFile(`${base}extra.pdf`, []), base)
  const existing = [base, ...Array.from({ length: 8 }, (_, index) => `${base.slice(0, 196)} (${index + 2})`)]
  const next = documentNameFromFile(`${base}extra.pdf`, existing)
  assert.equal(next, `${base.slice(0, 195)} (10)`)
  assert.equal(next.length, 200)
})

test('rechaza extensiones inválidas, ausentes y archivos vacíos', () => {
  for (const name of ['archivo', 'archivo.doc', 'archivo.pdf.exe', 'archivo.pdf.']) {
    assert.equal(validateProtocolFile({ name, size: 1 }, 'attachment'), PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE)
  }
  assert.equal(validateProtocolFile({ name: 'archivo.pdf', size: 0 }, 'attachment'), PROTOCOL_FILE_EMPTY_MESSAGE)
})

test('20 MB es inclusivo y el mensaje reutilizable de 413 explica el límite', () => {
  assert.equal(PROTOCOL_FILE_MAX_BYTES, 20 * 1024 * 1024)
  assert.equal(validateProtocolFile({ name: 'archivo.pdf', size: PROTOCOL_FILE_MAX_BYTES }, 'attachment'), null)
  assert.equal(validateProtocolFile({ name: 'archivo.pdf', size: PROTOCOL_FILE_MAX_BYTES + 1 }, 'attachment'), PROTOCOL_FILE_TOO_LARGE_MESSAGE)
  assert.equal(PROTOCOL_FILE_TOO_LARGE_MESSAGE, 'El archivo supera el máximo permitido de 20 MB.')
})

test('agrupa todos los archivos sin perder versiones ni subsanaciones', () => {
  const files = [
    { id: 'protocolo', current: true, kind: 'PROTOCOL' },
    { id: 'anterior', current: false, kind: 'PROTOCOL' },
    { id: 'retirado', current: false, kind: 'ATTACHMENT' },
    { id: 'subsanacion', current: true, kind: 'CORRECTION_SUBMISSION' },
  ]
  assert.deepEqual(groupProtocolFiles(files), { current: [files[0], files[3]], previous: [files[1], files[2]] })
  assert.deepEqual(groupProtocolFiles([]), { current: [], previous: [] })
})

test('empareja adjuntos vigentes con trim y mayúsculas, sin duplicar nombres', () => {
  const old = { id: 'old', kind: 'ATTACHMENT', documentName: 'CONSENTIMIENTO', current: false }
  const file = { id: 'current', kind: 'ATTACHMENT', documentName: ' consentimiento ', current: true }
  const report = { id: 'report', kind: 'REVIEW_REPORT', documentName: 'Otro', current: true }
  assert.equal(normalizeDocumentName(' ábc '), 'ÁBC')
  assert.deepEqual(matchProtocolAttachments([' Consentimiento ', 'CONSENTIMIENTO', 'Otro', ' '], [old, file, report]), [
    { documentName: 'Consentimiento', file }, { documentName: 'Otro', file: undefined },
  ])
})

const user = { id: 'autor', role: 'CIC' }
const review = { id: 'review', reviewer: { id: 'autor' }, outcome: 'OBSERVED', observations: [{ id: 'o1', resolvedAt: null }, { id: 'o2', resolvedAt: '2026-01-01' }] }
const allowed = (overrides = {}) => canUploadReviewReport(overrides.scope ?? 'staff', overrides.status ?? 'CIC_OBSERVED', overrides.user === undefined ? user : overrides.user, overrides.review ?? review, overrides.submissions ?? [])

test('informe permitido al autor de comité y al superadministrador', () => {
  assert.equal(allowed(), true)
  assert.equal(allowed({ user: { id: 'otro', role: 'SUPERADMIN' } }), true)
  assert.equal(allowed({ user: { id: 'otro', role: 'ADMIN', roles: ['SUPERADMIN'] } }), true)
  assert.equal(allowed({ user: { id: 'autor', role: null, roles: ['CIC'] } }), true)
})

test('informe denegado según alcance, identidad, rol, resultado y estado', () => {
  for (const overrides of [
    { scope: 'mine' }, { status: 'FINALIZED' }, { user: null },
    { user: { id: 'autor', role: 'ADMIN' } }, { user: { id: 'autor', role: 'INVESTIGADOR' } },
    { user: { id: 'otro', role: 'CIC' } },
    { review: { ...review, reviewer: undefined, outcome: 'APPROVED' } },
    { review: { ...review, observations: [{ id: 'o1', resolvedAt: '2026-01-01' }] } },
    { review: { id: 'mine', outcome: 'OBSERVED', observations: review.observations } },
  ]) assert.equal(allowed(overrides), false)
})

test('cualquier subsanación relacionada bloquea el informe, incluso de observaciones resueltas', () => {
  for (const id of ['o1', 'o2']) assert.equal(allowed({ submissions: [{ observations: [{ id }] }] }), false)
  assert.equal(allowed({ submissions: [{ observations: [{ id: 'otra' }] }] }), true)
})
