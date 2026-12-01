import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { filterCorrectionSubmissions, sortCorrectionSubmissions, reviewReportAction, createReviewWithReport } from '../src/features/protocolos/components/protocol-correction-submissions.ts'

const submissions = Object.freeze([
  { id: 'old', createdAt: '2026-01-01T10:00:00Z', observations: [{ id: 'a' }, { id: 'b' }] },
  { id: 'other', createdAt: '2026-03-01T10:00:00Z', observations: [{ id: 'c' }] },
  { id: 'new', createdAt: '2026-02-01T10:00:00Z', observations: [{ id: 'a' }] },
])

test('ordena por fecha descendente sin modificar la entrada', () => {
  assert.deepEqual(sortCorrectionSubmissions(submissions).map((item) => item.id), ['other', 'new', 'old'])
  assert.deepEqual(submissions.map((item) => item.id), ['old', 'other', 'new'])
  assert.deepEqual(sortCorrectionSubmissions([]), [])
})

test('filtra solo por id efectivo y conserva subsanaciones con varias citas', () => {
  assert.deepEqual(filterCorrectionSubmissions(submissions, 'a').map((item) => item.id), ['new', 'old'])
  assert.deepEqual(filterCorrectionSubmissions(submissions, 'b').map((item) => item.id), ['old'])
  for (const id of [undefined, null, '', 'missing']) assert.deepEqual(filterCorrectionSubmissions(submissions, id), [])
})

test('reemplaza solo el informe vigente del mismo dictamen', () => {
  const report = { kind: 'REVIEW_REPORT', reviewId: 'r', current: true }
  assert.equal(reviewReportAction([report], 'r'), 'Reemplazar informe')
  for (const files of [[], [{ ...report, current: false }], [{ ...report, reviewId: 'other' }], [{ ...report, kind: 'PROTOCOL' }]]) {
    assert.equal(reviewReportAction(files, 'r'), 'Adjuntar informe')
  }
})

test('crea una sola vez y espera la creación antes de subir con el id devuelto', async () => {
  const events = []
  const file = { name: 'informe.pdf' }
  const review = { id: 'created', outcome: 'OBSERVED' }
  let finishCreation
  const pending = createReviewWithReport({
    create: () => { events.push('create'); return new Promise((resolve) => { finishCreation = resolve }) },
    file,
    upload: async (id, selected) => { events.push('upload'); assert.equal(id, review.id); assert.equal(selected, file) },
  })
  assert.deepEqual(events, ['create'])
  finishCreation(review)
  assert.deepEqual(await pending, { review, report: 'uploaded' })
  assert.deepEqual(events, ['create', 'upload'])
})

test('sin archivo o con resultado distinto de OBSERVED no sube', async () => {
  for (const [outcome, file] of [['OBSERVED', null], ['APPROVED', {}], ['FINALIZED', {}], ['APPROVED', null]]) {
    const review = { id: 'r', outcome }
    assert.deepEqual(await createReviewWithReport({ create: async () => review, file, upload: async () => assert.fail('No debe subir') }), { review, report: 'skipped' })
  }
})

test('fallo de creación se propaga sin subir', async () => {
  const error = new Error('creación fallida')
  await assert.rejects(createReviewWithReport({ create: async () => { throw error }, file: {}, upload: async () => assert.fail('No debe subir') }), (actual) => actual === error)
})

test('fallo de subida se devuelve sin repetir ni rechazar el dictamen creado', async () => {
  const review = { id: 'saved', outcome: 'OBSERVED' }
  const error = new Error('almacenamiento no disponible')
  let creations = 0
  let uploads = 0
  const result = await createReviewWithReport({
    create: async () => { creations++; return review }, file: {},
    upload: async () => { uploads++; throw error },
  })
  assert.deepEqual(result, { review, report: 'failed', error })
  assert.equal(creations, 1)
  assert.equal(uploads, 1)
})

const source = (name) => readFileSync(new URL(`../src/features/protocolos/${name}`, import.meta.url), 'utf8')

test('integración: el personal comparte consulta staff y descarga, con corrección independiente de la consulta', () => {
  const detail = source('components/ProtocolDetailPage.tsx')
  assert.match(detail, /useProtocolSubmissions\(id \?\? null, 'staff'\)/)
  assert.match(detail, /ProtocolFilesCard key=\{protocol.id\}[^\n]+scope="staff"[^\n]+canUpload=\{canManage && !isFinalized\}/)
  assert.match(detail, /ProtocolHistoryCard title="Subsanaciones"/)
  const correction = source('components/ProtocolCorrectDialog.tsx')
  assert.match(correction, /effectiveId && <section/)
  assert.match(correction, /filterCorrectionSubmissions\(submissions.data \?\? \[\], effectiveId\)/)
  assert.match(correction, /queryKey: \['protocol-files', protocol.id\]/)
  assert.match(correction, /disabled=\{delay > 0 \|\| saving \|\| unavailable\}/)
  for (const component of ['ProtocolFilesCard', 'CorrectionSubmissionsList']) assert.match(source(`components/${component}.tsx`), /useProtocolFileDownload\(protocolId, scope\)/)
})

test('integración: la lista conserva detalle y citas, con remitente neutro, carga, error y descarga sin submit', () => {
  const list = source('components/CorrectionSubmissionsList.tsx')
  assert.match(list, /submission.submittedBy\?\.fullName \?\? 'Remitente no disponible'/)
  assert.match(list, /whitespace-pre-wrap">\{submission.detail\}/)
  assert.match(list, /whitespace-pre-wrap">\{observation.text\}/)
  assert.match(list, /attemptLabels\[observation.status\]/)
  assert.match(list, /Skeleton/)
  assert.match(list, /Alert variant="destructive"/)
  assert.match(list, /fileButton\(submission.file\)/)
})

test('integración: informe opcional, contexto estable, un único toast y bloqueo de envío/cierre', () => {
  const dialog = source('components/ProtocolReviewDialog.tsx')
  assert.match(dialog, /useState\(\(\) => \(\{ protocol: currentProtocol, committee: currentCommittee \}\)\)/)
  assert.match(dialog, /action === 'observe' \? report : null/)
  assert.match(dialog, /createReviewWithReport\(/)
  assert.match(dialog, /useUploadReviewReport\(protocol.id, \(error\) => `El dictamen quedó registrado/)
  assert.match(dialog, /getProtocolErrorMessage\(error\).*Adjuntar informe.*Archivos del protocolo/)
  assert.doesNotMatch(dialog, /notify\./)
  assert.match(dialog, /dismissible=\{!locked\}/)
  assert.match(dialog, /disabled=\{locked\} onClick=\{close\}/)
  assert.match(dialog, /sending.current && report !== null/)
  assert.match(dialog, /if \(delay > 0 \|\| saving \|\| sending.current\) return/)
  assert.match(dialog, /Subiendo informe\.\.\./)
})
