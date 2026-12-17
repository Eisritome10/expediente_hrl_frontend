import test from 'node:test'
import assert from 'node:assert/strict'
import { formatDateOnly } from '../src/lib/date-format.ts'
import {
  DOCUMENT_EVENT_LABELS,
  GENERAL_HISTORY_EMPTY_TEXT,
  GENERAL_HISTORY_FILTERS,
  GENERAL_HISTORY_FILTER_EMPTY_TEXT,
  GENERAL_HISTORY_KIND_LABELS,
  SUBMISSION_RESOLUTION_LABELS,
  buildGeneralHistory,
  countGeneralHistory,
  documentHistoryEvent,
  filterGeneralHistory,
  matchCorrectionsToSubmissions,
  promotedFileIds,
  submissionResolution,
} from '../src/features/protocolos/components/protocol-general-history.ts'
import {
  NO_FIELD_CHANGES_TEXT,
  NO_FIELD_DETAIL_TEXT,
  PROTOCOL_CHANGE_KIND_LABELS,
} from '../src/features/protocolos/components/protocol-change-history.ts'
import { correctionSubmissionOriginLabels } from '../src/features/protocolos/components/protocol-correction-submissions.ts'

const protocol = (overrides = {}) => ({
  id: 'p1',
  expedientNumber: '123/2026',
  receptionDate: '2026-01-05',
  createdAt: '2026-01-05T15:00:00.000Z',
  edits: [],
  corrections: [],
  ...overrides,
})

const reviewObservation = (overrides = {}) => ({
  status: 'CREATED',
  reviewComment: null,
  id: 'o1',
  groupId: null,
  resolvedAt: null,
  type: null,
  text: 'Corrige el título',
  requiresNewDocument: false,
  editableFields: [],
  document: null,
  ...overrides,
})

const review = (overrides = {}) => ({
  id: 'r1',
  protocolId: 'p1',
  reviewer: { id: 'u1', username: 'cic', fullName: 'Comité CIC' },
  committee: 'CIC',
  outcome: 'OBSERVED',
  observations: [],
  createdAt: '2026-02-01T10:00:00.000Z',
  updatedAt: '2026-02-01T10:00:00.000Z',
  editedAt: null,
  editedByLabel: null,
  editNote: null,
  ...overrides,
})

const submissionObservation = (overrides = {}) => ({
  status: 'IN_REVIEW',
  reviewComment: null,
  reviewedAt: null,
  reviewerName: null,
  report: null,
  id: 'so1',
  text: 'Observación',
  committee: 'CIC',
  resolvedAt: null,
  ...overrides,
})

const submission = (overrides = {}) => ({
  kind: 'CORRECTION',
  id: 's1',
  origin: 'RESEARCHER',
  detail: 'Detalle',
  isOadiContingency: false,
  createdAt: '2026-02-10T10:00:00.000Z',
  submittedBy: { id: 'p', fullName: 'Ana Pérez' },
  files: [],
  observations: [],
  proposedData: null,
  previousData: null,
  dataState: 'NONE',
  dataChanges: [],
  researchLineNames: {},
  appliedChanges: null,
  ...overrides,
})

const file = (overrides = {}) => ({
  id: 'f1',
  kind: 'ATTACHMENT',
  documentName: null,
  documentType: null,
  documentId: null,
  version: 1,
  reviewId: null,
  committee: null,
  originalName: 'protocolo.pdf',
  mimeType: 'application/pdf',
  sizeBytes: 100,
  current: true,
  createdAt: '2026-01-06T10:00:00.000Z',
  updatedAt: '2026-01-06T10:00:00.000Z',
  replacedAt: null,
  ...overrides,
})

const edit = (overrides = {}) => ({
  id: 'e1',
  editedByName: 'Comité CIC',
  createdAt: '2026-02-05T10:00:00.000Z',
  changes: { fields: [], files: [] },
  ...overrides,
})

const correction = (overrides = {}) => ({
  id: 'c1',
  comment: 'Se corrigió el título',
  createdAt: '2026-02-11T10:00:00.000Z',
  registeredByName: 'OADI',
  appliedChanges: { fields: [], files: [] },
  ...overrides,
})

const accepted = (overrides = {}) => submissionObservation({ status: 'ACCEPTED', ...overrides })

test('ordena por fecha descendente y desempata por tipo y luego por id descendente', () => {
  const entries = buildGeneralHistory({
    protocol: protocol({ createdAt: '2026-03-01T00:00:00.000Z' }),
    reviews: [review({ createdAt: '2026-03-01T00:00:00.000Z' })],
    files: [
      file({ id: 'fA', createdAt: '2026-03-01T00:00:00.000Z' }),
      file({ id: 'fB', createdAt: '2026-03-01T00:00:00.000Z' }),
    ],
  })

  assert.deepEqual(entries.map((entry) => entry.id), [
    'review-r1',
    'document-fB',
    'document-fA',
    'registered-p1',
  ])
})

test('el registro del protocolo se presenta como evento propio sin autor', () => {
  const [entry] = buildGeneralHistory({ protocol: protocol() })

  assert.equal(entry.kind, 'REGISTERED')
  assert.equal(entry.id, 'registered-p1')
  assert.equal(entry.category, 'OTHER')
  assert.equal(entry.createdAt, '2026-01-05T15:00:00.000Z')
  assert.equal(entry.author, null)
  assert.equal(entry.committee, null)
  assert.equal(entry.title, 'Registro del protocolo')
  assert.equal(entry.summary, `Expediente 123/2026 · Recepción ${formatDateOnly('2026-01-05')}`)
  assert.deepEqual(entry.ref, { protocolId: 'p1', expedientNumber: '123/2026', receptionDate: '2026-01-05' })
})

test('un dictamen observado cuenta grupos: dos hijas del mismo grupo cuentan como una', () => {
  const entries = buildGeneralHistory({
    protocol: protocol(),
    reviews: [review({
      observations: [
        reviewObservation({ id: 'a', groupId: 'g1' }),
        reviewObservation({ id: 'b', groupId: 'g1' }),
        reviewObservation({ id: 'c', groupId: null }),
      ],
    })],
  })
  const entry = entries.find((item) => item.kind === 'REVIEW')

  assert.equal(entry.id, 'review-r1')
  assert.equal(entry.category, 'REVIEWS')
  assert.equal(entry.author, 'Comité CIC')
  assert.equal(entry.committee, 'CIC')
  assert.equal(entry.title, 'Dictamen: Observado')
  assert.equal(entry.summary, '2 observaciones')
  assert.deepEqual(entry.ref.review.observations.map((observation) => observation.id), ['a', 'b', 'c'])
})

test('un dictamen observado editado agrega la marca de edición', () => {
  const entries = buildGeneralHistory({
    protocol: protocol(),
    reviews: [review({ editedAt: '2026-02-02T10:00:00.000Z', observations: [reviewObservation()] })],
  })
  const entry = entries.find((item) => item.kind === 'REVIEW')

  assert.equal(entry.summary, '1 observación · Editado')
})

test('aprobado y finalizado resumen el comentario recortado o «Sin comentario.»', () => {
  const longText = 'a'.repeat(130)
  const entries = buildGeneralHistory({
    protocol: protocol(),
    reviews: [
      review({ id: 'r-approved', outcome: 'APPROVED', observations: [reviewObservation({ text: longText })] }),
      review({ id: 'r-empty', outcome: 'FINALIZED', observations: [reviewObservation({ text: '   ' })] }),
      review({ id: 'r-short', outcome: 'FINALIZED', observations: [reviewObservation({ text: ' Conforme. ' })] }),
    ],
  })
  const approved = entries.find((item) => item.id === 'review-r-approved')
  const empty = entries.find((item) => item.id === 'review-r-empty')
  const short = entries.find((item) => item.id === 'review-r-short')

  assert.equal(approved.title, 'Dictamen: Aprobado')
  assert.equal(Array.from(approved.summary).length, 120)
  assert.ok(approved.summary.endsWith('…'))
  assert.equal(approved.summary, `${'a'.repeat(119)}…`)
  assert.equal(empty.title, 'Dictamen 1: Finalizado')
  assert.equal(empty.summary, 'Sin comentario.')
  assert.equal(short.summary, 'Conforme.')
})

test('el autor del dictamen cae al usuario cuando no hay nombre completo', () => {
  const entries = buildGeneralHistory({
    protocol: protocol(),
    reviews: [review({ reviewer: { id: 'u2', username: 'cic_user', fullName: '' } })],
  })

  assert.equal(entries.find((item) => item.kind === 'REVIEW').author, 'cic_user')
})

test('los envíos distinguen descargo y subsanación y resumen su resolución', () => {
  const entries = buildGeneralHistory({
    protocol: protocol(),
    submissions: [
      submission({ id: 's1', origin: 'RESEARCHER', observations: [accepted()] }),
      submission({ id: 's2', kind: 'DISCHARGE', origin: 'STAFF', createdAt: '2026-02-12T10:00:00.000Z' }),
    ],
  })
  const correctionEntry = entries.find((item) => item.id === 'submission-s1')
  const dischargeEntry = entries.find((item) => item.id === 'submission-s2')

  assert.equal(correctionEntry.kind, 'SUBMISSION')
  assert.equal(correctionEntry.category, 'SUBMISSIONS')
  assert.equal(correctionEntry.title, 'Subsanación')
  assert.equal(correctionEntry.author, 'Ana Pérez')
  assert.equal(correctionEntry.committee, 'CIC')
  assert.equal(
    correctionEntry.summary,
    `${correctionSubmissionOriginLabels.RESEARCHER} · ${SUBMISSION_RESOLUTION_LABELS.ACCEPTED}`,
  )
  assert.equal(dischargeEntry.title, 'Descargo')
  assert.equal(dischargeEntry.summary, `${correctionSubmissionOriginLabels.STAFF} · Sin efecto`)
  assert.deepEqual(dischargeEntry.ref.correctionIds, [])
  assert.equal(dischargeEntry.author, 'Ana Pérez')
})

test('submissionResolution cubre En revisión, Aceptada, Rechazada y Sin efecto', () => {
  assert.equal(submissionResolution({ observations: [accepted(), submissionObservation({ status: 'IN_REVIEW' })] }), 'IN_REVIEW')
  assert.equal(submissionResolution({ observations: [accepted()] }), 'ACCEPTED')
  assert.equal(submissionResolution({ observations: [accepted(), submissionObservation({ status: 'SUPERSEDED' })] }), 'ACCEPTED')
  assert.equal(submissionResolution({ observations: [submissionObservation({ status: 'REJECTED' })] }), 'REJECTED')
  assert.equal(submissionResolution({ observations: [accepted(), submissionObservation({ status: 'REJECTED' })] }), 'REJECTED')
  assert.equal(submissionResolution({ observations: [] }), 'SUPERSEDED')
  assert.equal(submissionResolution({ observations: [submissionObservation({ status: 'SUPERSEDED' })] }), 'SUPERSEDED')
})

test('una corrección a 5 s del envío aceptado se absorbe en su subsanación', () => {
  const entries = buildGeneralHistory({
    protocol: protocol({ corrections: [correction({ id: 'c1', createdAt: '2026-02-10T10:00:05.000Z' })] }),
    submissions: [submission({ id: 's1', createdAt: '2026-02-10T10:00:00.000Z', observations: [accepted()] })],
  })

  assert.equal(entries.some((entry) => entry.kind === 'CORRECTION'), false)
  const submissionEntry = entries.find((entry) => entry.kind === 'SUBMISSION')
  assert.deepEqual(submissionEntry.ref.correctionIds, ['correction-c1'])
})

test('una corrección a 5 s de una evaluación aceptada se absorbe aunque el envío sea lejano', () => {
  const entries = buildGeneralHistory({
    protocol: protocol({ corrections: [correction({ createdAt: '2026-02-20T12:00:04.000Z' })] }),
    submissions: [submission({
      createdAt: '2026-02-01T00:00:00.000Z',
      observations: [accepted({ reviewedAt: '2026-02-20T12:00:00.000Z' })],
    })],
  })

  assert.equal(entries.some((entry) => entry.kind === 'CORRECTION'), false)
  assert.deepEqual(entries.find((entry) => entry.kind === 'SUBMISSION').ref.correctionIds, ['correction-c1'])
})

test('una corrección a 6 s queda como entrada propia', () => {
  const entries = buildGeneralHistory({
    protocol: protocol({ corrections: [correction({ createdAt: '2026-02-10T10:00:06.000Z' })] }),
    submissions: [submission({ observations: [accepted()] })],
  })

  const correctionEntry = entries.find((entry) => entry.kind === 'CORRECTION')
  assert.equal(correctionEntry.id, 'correction-c1')
  assert.equal(correctionEntry.category, 'SUBMISSIONS')
  assert.equal(correctionEntry.title, PROTOCOL_CHANGE_KIND_LABELS.CORRECTION)
  assert.equal(correctionEntry.author, 'OADI')
  assert.deepEqual(entries.find((entry) => entry.kind === 'SUBMISSION').ref.correctionIds, [])
})

test('una corrección sin envío aceptado queda como entrada propia', () => {
  const entries = buildGeneralHistory({
    protocol: protocol({ corrections: [correction({ createdAt: '2026-02-10T10:00:00.000Z' })] }),
    submissions: [submission({ observations: [submissionObservation({ status: 'REJECTED' })] })],
  })

  assert.equal(entries.filter((entry) => entry.kind === 'CORRECTION').length, 1)
  assert.deepEqual(entries.find((entry) => entry.kind === 'SUBMISSION').ref.correctionIds, [])
})

test('entre dos envíos candidatos gana el más cercano', () => {
  const changes = [{ id: 'correction-c1', kind: 'CORRECTION', createdAt: '2026-02-10T10:00:03.000Z' }]
  const matches = matchCorrectionsToSubmissions(changes, [
    submission({ id: 's1', createdAt: '2026-02-10T10:00:00.000Z', observations: [accepted()] }),
    submission({ id: 's2', createdAt: '2026-02-10T10:00:02.000Z', observations: [accepted()] }),
  ])

  assert.equal(matches.get('correction-c1'), 's2')
})

test('a igual distancia gana el envío más reciente y varias correcciones comparten envío', () => {
  const changes = [
    { id: 'correction-a', kind: 'CORRECTION', createdAt: '2026-02-10T10:00:04.000Z' },
    { id: 'correction-b', kind: 'CORRECTION', createdAt: '2026-02-10T10:00:08.000Z' },
  ]
  const matches = matchCorrectionsToSubmissions(changes, [
    submission({ id: 's1', createdAt: '2026-02-10T10:00:00.000Z', observations: [accepted()] }),
    submission({ id: 's2', createdAt: '2026-02-10T10:00:08.000Z', observations: [accepted({ reviewedAt: '2026-02-10T10:00:08.000Z' })] }),
  ])

  assert.equal(matches.get('correction-a'), 's2')
  assert.equal(matches.get('correction-b'), 's2')
})

test('solo las correcciones entran al emparejamiento, no las ediciones', () => {
  const changes = [{ id: 'edit-e1', kind: 'EDIT', createdAt: '2026-02-10T10:00:00.000Z' }]
  const matches = matchCorrectionsToSubmissions(changes, [
    submission({ observations: [accepted()] }),
  ])

  assert.equal(matches.size, 0)
})

test('las ediciones resumen su categoría, autor y detalle', () => {
  const entries = buildGeneralHistory({
    protocol: protocol({
      edits: [
        edit({ id: 'e1', changes: null }),
        edit({ id: 'e2', createdAt: '2026-02-06T10:00:00.000Z', changes: { fields: [], files: [] } }),
        edit({
          id: 'e3',
          createdAt: '2026-02-07T10:00:00.000Z',
          changes: {
            fields: [
              { field: 'title', label: 'Título', previousDisplay: 'A', nextDisplay: 'B' },
              { field: 'studyDesign', label: 'Diseño', previousDisplay: 'C', nextDisplay: 'D' },
            ],
            files: [{ action: 'REPLACE', documentName: 'PROTOCOLO', fileName: 'protocolo.pdf', toVersion: 2 }],
          },
        }),
        edit({ id: 'e4', createdAt: '2026-02-08T10:00:00.000Z', changes: { fields: [], files: [{ action: 'ADD', documentName: 'ANEXO', fileName: 'anexo.pdf', toVersion: 1 }] } }),
      ],
    }),
  })
  const byId = (id) => entries.find((entry) => entry.id === id)

  assert.equal(byId('edit-e1').kind, 'EDIT')
  assert.equal(byId('edit-e1').category, 'EDITS')
  assert.equal(byId('edit-e1').title, PROTOCOL_CHANGE_KIND_LABELS.EDIT)
  assert.equal(byId('edit-e1').author, 'Comité CIC')
  assert.equal(byId('edit-e1').committee, null)
  assert.equal(byId('edit-e1').summary, NO_FIELD_DETAIL_TEXT)
  assert.equal(byId('edit-e2').summary, NO_FIELD_CHANGES_TEXT)
  assert.equal(byId('edit-e3').summary, '2 datos y 1 documento modificados')
  assert.equal(byId('edit-e4').summary, '1 documento modificado')
})

test('un dato modificado usa el singular en el resumen de la edición', () => {
  const entries = buildGeneralHistory({
    protocol: protocol({
      edits: [edit({ changes: { fields: [{ field: 'title', label: 'Título', previousDisplay: 'A', nextDisplay: 'B' }], files: [] } })],
    }),
  })

  assert.equal(entries.find((entry) => entry.kind === 'EDIT').summary, '1 dato modificado')
})

test('documentHistoryEvent distingue subida inicial, nueva versión y documento agregado', () => {
  assert.equal(documentHistoryEvent({ version: 2, createdAt: '2026-02-01T10:00:00.000Z' }, null), 'VERSION')
  assert.equal(documentHistoryEvent({ version: 1, createdAt: '2026-02-01T10:00:00.000Z' }, null), 'INITIAL')
  assert.equal(documentHistoryEvent({ version: 1, createdAt: '2026-01-01T10:00:00.000Z' }, '2026-02-01T10:00:00.000Z'), 'INITIAL')
  assert.equal(documentHistoryEvent({ version: 1, createdAt: '2026-02-01T10:00:00.000Z' }, '2026-02-01T10:00:00.000Z'), 'INITIAL')
  assert.equal(documentHistoryEvent({ version: 1, createdAt: '2026-02-02T10:00:00.000Z' }, '2026-02-01T10:00:00.000Z'), 'ADDED')
  assert.equal(DOCUMENT_EVENT_LABELS.INITIAL, 'Subida inicial')
  assert.equal(DOCUMENT_EVENT_LABELS.VERSION, 'Nueva versión')
  assert.equal(DOCUMENT_EVENT_LABELS.ADDED, 'Documento agregado')
})

test('los documentos se presentan con su tipo, versión y nombre original', () => {
  const entries = buildGeneralHistory({
    protocol: protocol(),
    files: [
      file({ id: 'f1', kind: 'ATTACHMENT', version: 1, originalName: 'protocolo final.pdf', createdAt: '2026-01-06T10:00:00.000Z' }),
      file({ id: 'f2', kind: 'ATTACHMENT', documentName: 'consentimiento', version: 2, originalName: 'consent.pdf', createdAt: '2026-01-07T10:00:00.000Z', uploadedBy: { id: 'u', fullName: 'OADI' } }),
      file({ id: 'f3', kind: 'ATTACHMENT', documentName: null, version: 1, originalName: 'anexo.pdf', createdAt: '2026-01-08T10:00:00.000Z' }),
    ],
  })
  const protocolEntry = entries.find((entry) => entry.id === 'document-f1')
  const attachmentEntry = entries.find((entry) => entry.id === 'document-f2')
  const noNameEntry = entries.find((entry) => entry.id === 'document-f3')

  assert.equal(protocolEntry.kind, 'DOCUMENT')
  assert.equal(protocolEntry.category, 'DOCUMENTS')
  assert.equal(protocolEntry.committee, null)
  assert.equal(protocolEntry.author, null)
  assert.equal(protocolEntry.title, 'Subida inicial')
  assert.equal(protocolEntry.summary, 'DOCUMENTO · v1 · protocolo final.pdf')
  assert.deepEqual(protocolEntry.ref.event, 'INITIAL')

  assert.equal(attachmentEntry.author, 'OADI')
  assert.equal(attachmentEntry.title, 'Nueva versión')
  assert.equal(attachmentEntry.summary, 'CONSENTIMIENTO · v2 · consent.pdf')

  assert.equal(noNameEntry.summary, 'DOCUMENTO · v1 · anexo.pdf')
})

test('numera los documentos con el mismo nombre en el historial', () => {
  const entries = buildGeneralHistory({
    protocol: protocol(),
    files: [
      file({ id: 'x1', documentId: 'doc-x1', documentName: 'X', createdAt: '2026-01-06T10:00:00.000Z' }),
      file({ id: 'x2', documentId: 'doc-x2', documentName: 'X', createdAt: '2026-01-07T10:00:00.000Z' }),
    ],
  })

  assert.equal(entries.find((entry) => entry.id === 'document-x1').summary, 'X · v1 · protocolo.pdf')
  assert.equal(entries.find((entry) => entry.id === 'document-x2').summary, 'X (2) · v1 · protocolo.pdf')
})

test('los documentos posteriores al primer dictamen se marcan como agregados', () => {
  const entries = buildGeneralHistory({
    protocol: protocol(),
    reviews: [review({ createdAt: '2026-02-01T10:00:00.000Z' })],
    files: [
      file({ id: 'f-old', createdAt: '2026-01-01T10:00:00.000Z' }),
      file({ id: 'f-new', createdAt: '2026-02-05T10:00:00.000Z' }),
    ],
  })
  const oldEntry = entries.find((entry) => entry.id === 'document-f-old')
  const newEntry = entries.find((entry) => entry.id === 'document-f-new')

  assert.equal(oldEntry.title, 'Subida inicial')
  assert.equal(newEntry.title, 'Documento agregado')
  assert.equal(newEntry.ref.event, 'ADDED')
})

test('excluye informes, archivos de subsanación y archivos promovidos', () => {
  const entries = buildGeneralHistory({
    protocol: protocol(),
    submissions: [submission({
      files: [{ id: 'sf1', action: 'REPLACE', documentName: 'PROTOCOLO', state: 'PROMOTED', fromVersion: 1, toVersion: 2, file: file({ id: 'promoted', version: 2 }), replaces: null }],
    })],
    files: [
      file({ id: 'promoted', version: 2 }),
      file({ id: 'report', kind: 'REVIEW_REPORT' }),
      file({ id: 'submission-file', kind: 'CORRECTION_SUBMISSION' }),
      file({ id: 'correction-report', kind: 'CORRECTION_REPORT' }),
    ],
  })

  const documentIds = entries.filter((entry) => entry.kind === 'DOCUMENT').map((entry) => entry.id)
  assert.deepEqual(documentIds, [])
})

test('promotedFileIds solo toma los archivos en estado PROMOTED', () => {
  const ids = promotedFileIds([
    submission({
      files: [
        { id: 'a', action: 'REPLACE', documentName: null, state: 'PROMOTED', fromVersion: 1, toVersion: 2, file: file({ id: 'f1' }), replaces: null },
        { id: 'b', action: 'ADD', documentName: null, state: 'PENDING', fromVersion: null, toVersion: 1, file: file({ id: 'f2' }), replaces: null },
        { id: 'c', action: 'ADD', documentName: null, state: 'NOT_APPLIED', fromVersion: null, toVersion: 1, file: file({ id: 'f3' }), replaces: null },
      ],
    }),
  ])

  assert.deepEqual([...ids], ['f1'])
})

test('filtra por categoría y cuenta las cinco claves', () => {
  const entries = buildGeneralHistory({
    protocol: protocol({ corrections: [correction({ createdAt: '2026-02-20T10:00:00.000Z' })] }),
    reviews: [review()],
    submissions: [submission({ observations: [accepted()] })],
    files: [file({ createdAt: '2026-02-21T10:00:00.000Z' })],
  })

  assert.deepEqual(countGeneralHistory(entries), { ALL: 5, REVIEWS: 1, SUBMISSIONS: 2, EDITS: 0, DOCUMENTS: 1 })
  assert.equal(filterGeneralHistory(entries, 'ALL').length, entries.length)
  assert.ok(filterGeneralHistory(entries, 'ALL').some((entry) => entry.kind === 'REGISTERED'))
  assert.deepEqual(filterGeneralHistory(entries, 'REVIEWS').map((entry) => entry.kind), ['REVIEW'])
  assert.deepEqual(filterGeneralHistory(entries, 'SUBMISSIONS').map((entry) => entry.kind).sort(), ['CORRECTION', 'SUBMISSION'])
  assert.deepEqual(filterGeneralHistory(entries, 'EDITS'), [])
  assert.deepEqual(filterGeneralHistory(entries, 'DOCUMENTS').map((entry) => entry.kind), ['DOCUMENT'])
})

test('los textos y etiquetas del historial general son estables', () => {
  assert.equal(GENERAL_HISTORY_EMPTY_TEXT, 'Aún no hay eventos en el historial.')
  assert.equal(GENERAL_HISTORY_FILTER_EMPTY_TEXT, 'No hay eventos de este tipo.')
  assert.deepEqual(GENERAL_HISTORY_FILTERS.map((filter) => filter.label), ['Todos', 'Dictámenes', 'Subsanaciones', 'Ediciones', 'Documentos'])
  assert.deepEqual(Object.values(GENERAL_HISTORY_KIND_LABELS), ['Registro', 'Dictamen', 'Subsanación', 'Corrección', 'Edición', 'Documento'])
  assert.deepEqual(Object.values(SUBMISSION_RESOLUTION_LABELS), ['En revisión', 'Aceptada', 'Rechazada', 'Sin efecto'])
})

test('tolera fuentes y entradas nulas o ausentes', () => {
  const empty = buildGeneralHistory({
    protocol: protocol({ edits: null, corrections: null }),
    reviews: null,
    submissions: undefined,
    files: null,
  })
  assert.deepEqual(empty.map((entry) => entry.kind), ['REGISTERED'])

  const withNulls = buildGeneralHistory({
    protocol: protocol({ edits: null, corrections: null }),
    reviews: [null, review({ id: 'r1' })],
    submissions: [null, submission({ observations: [accepted()] })],
    files: [null, file({ id: 'f1' })],
  })
  assert.deepEqual(withNulls.map((entry) => entry.kind).sort(), ['DOCUMENT', 'REGISTERED', 'REVIEW', 'SUBMISSION'])
})

test('sin correcciones ni fuentes, la corrección no aporta emparejamientos', () => {
  const entries = buildGeneralHistory({ protocol: protocol() })

  assert.equal(entries.length, 1)
  assert.equal(matchCorrectionsToSubmissions([], []).size, 0)
  assert.equal(promotedFileIds([]).size, 0)
})

const researcherReview = (overrides = {}) => ({
  id: 'rr1',
  committee: 'CIC',
  outcome: 'APPROVED',
  observations: [],
  createdAt: '2026-02-01T10:00:00.000Z',
  editedAt: null,
  editedByLabel: null,
  editNote: null,
  reviewer: { fullName: 'ANA REVISORA' },
  ...overrides,
})

test('un dictamen del investigador toma el autor de su nombre completo', () => {
  const entries = buildGeneralHistory({
    protocol: protocol(),
    reviews: [researcherReview()],
  })
  const entry = entries.find((item) => item.kind === 'REVIEW')

  assert.equal(entry.author, 'ANA REVISORA')
})

test('un dictamen del investigador sin revisor deja el autor en null', () => {
  const entries = buildGeneralHistory({
    protocol: protocol(),
    reviews: [researcherReview({ reviewer: null })],
  })
  const entry = entries.find((item) => item.kind === 'REVIEW')

  assert.equal(entry.author, null)
})

test('las ediciones del protocolo del investigador generan entradas EDIT con su autor', () => {
  const entries = buildGeneralHistory({
    protocol: protocol({
      edits: [{
        id: 'e-inv',
        editedByName: 'EDITOR',
        createdAt: '2026-02-05T10:00:00.000Z',
        changes: {
          fields: [{ field: 'title', label: 'Título del proyecto', previousDisplay: 'A', nextDisplay: 'B' }],
          files: [],
        },
      }],
    }),
  })
  const entry = entries.find((item) => item.kind === 'EDIT')

  assert.equal(entry.author, 'EDITOR')
  assert.equal(entry.category, 'EDITS')
})
