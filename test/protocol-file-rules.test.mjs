import test from 'node:test'
import assert from 'node:assert/strict'
import { validateProtocolFile, PROTOCOL_FILE_MAX_BYTES, PROTOCOL_FILE_TOO_LARGE_MESSAGE, PROTOCOL_FILE_EMPTY_MESSAGE, PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE, groupProtocolFiles, matchProtocolAttachments, normalizeDocumentName, canUploadReviewReport } from '../src/features/protocolos/components/protocol-file-rules.ts'

test('acepta PDF y DOCX sin distinguir mayúsculas', () => {
  for (const name of ['protocolo.pdf', 'protocolo.docx', 'PROTOCOLO.PDF', 'protocolo.DoCx', 'foto.JPG', 'foto.jpeg', 'foto.png', 'foto.webp', 'respuesta.txt']) {
    assert.equal(validateProtocolFile({ name, size: 1 }), null)
  }
})

test('rechaza extensiones inválidas, ausentes y archivos vacíos', () => {
  for (const name of ['archivo', 'archivo.doc', 'archivo.pdf.exe', 'archivo.pdf.']) {
    assert.equal(validateProtocolFile({ name, size: 1 }), PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE)
  }
  assert.equal(validateProtocolFile({ name: 'archivo.pdf', size: 0 }), PROTOCOL_FILE_EMPTY_MESSAGE)
})

test('20 MB es inclusivo y el mensaje reutilizable de 413 explica el límite', () => {
  assert.equal(PROTOCOL_FILE_MAX_BYTES, 20 * 1024 * 1024)
  assert.equal(validateProtocolFile({ name: 'archivo.pdf', size: PROTOCOL_FILE_MAX_BYTES }), null)
  assert.equal(validateProtocolFile({ name: 'archivo.pdf', size: PROTOCOL_FILE_MAX_BYTES + 1 }), PROTOCOL_FILE_TOO_LARGE_MESSAGE)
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
