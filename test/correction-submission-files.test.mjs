import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ATTACHED_DOCUMENTS_MAX,
  CORRECTION_FILE_MAX_BYTES,
  CORRECTION_MAX_FILES,
  CORRECTION_TOTAL_MAX_BYTES,
  fitsInOneSubmission,
  acceptFor,
  resolveCurrentTarget,
  buildCorrectionFormData,
  buildCorrectionItems,
  correctionErrorMessage,
  oadiContingencyNote,
  pendingReservations,
  requiresCorrectionFiles,
  submissionContingencyNote,
  submissionFileStatus,
  submissionFileTitle,
  validateCorrectionEntries,
  versionLabel,
} from '../src/features/protocolos/components/correction-submission-files.ts'
import {
  PROTOCOL_FILE_EMPTY_MESSAGE,
  PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE,
  PROTOCOL_FILE_NAME_INVALID_CHARS_MESSAGE,
  PROTOCOL_FILE_TOO_LARGE_MESSAGE,
  validateProtocolFile,
} from '../src/features/protocolos/components/protocol-file-rules.ts'

const entry = (name, size, item) => ({ file: { name, size }, item })

test('acceptFor limita el reemplazo de PROTOCOL y valida TXT al elegir ese destino', () => {
  const item = { action: 'REPLACE', target: { kind: 'PROTOCOL' } }
  assert.equal(acceptFor(item), '.pdf,.docx')
  assert.equal(acceptFor(item).split(',').includes('.txt'), false)
  assert.equal(validateProtocolFile({ name: 'correccion.txt', size: 1 }, 'protocol'), PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE)
  for (const name of ['correccion.PDF', 'correccion.docx']) {
    assert.equal(validateProtocolFile({ name, size: 1 }, 'protocol'), null)
  }
})

test('acceptFor conserva todos los tipos para altas, adjuntos e informes', () => {
  const all = '.jpg,.jpeg,.png,.webp,.pdf,.docx,.txt'
  assert.equal(acceptFor({ action: 'ADD' }), all)
  assert.equal(acceptFor({ action: 'ADD', target: { kind: 'PROTOCOL' } }), all)
  for (const kind of ['ATTACHMENT', 'REVIEW_REPORT', 'CORRECTION_REPORT']) {
    assert.equal(acceptFor({ action: 'REPLACE', target: { kind } }), all)
  }
  assert.equal(acceptFor({ action: 'REPLACE', target: null }), all)
})

test('resolveCurrentTarget devuelve la versión vigente del documento observado en v1', () => {
  const v1 = { id: 'v1', documentId: 'documento', kind: 'PROTOCOL', current: false, replacedAt: '2026-12-01' }
  const v2 = { ...v1, id: 'v2', current: true, replacedAt: null }
  const observation = { document: { fileId: v1.id, documentId: v1.documentId } }
  assert.equal(resolveCurrentTarget(observation.document.documentId, [v1, v2]), v2)
  assert.equal(resolveCurrentTarget(observation.document.documentId, [v2, v1]), v2)
  assert.equal(resolveCurrentTarget('documento', [v1]), null)
  assert.equal(resolveCurrentTarget('otro', [v1, v2]), null)
})

test('resolveCurrentTarget excluye informes, documentos retirados y reemplazados; no cruza ids nulos', () => {
  const base = { documentId: 'documento', kind: 'ATTACHMENT', current: true, replacedAt: null }
  assert.equal(resolveCurrentTarget('documento', [base]), base)
  assert.equal(resolveCurrentTarget('documento', [{ ...base, current: false }]), null)
  assert.equal(resolveCurrentTarget('documento', [{ ...base, replacedAt: '2026-12-01' }]), null)
  assert.equal(resolveCurrentTarget('documento', [{ ...base, kind: 'REVIEW_REPORT' }]), null)
  assert.equal(resolveCurrentTarget(null, [{ ...base, documentId: null }]), null)
  assert.equal(resolveCurrentTarget(undefined, []), null)
})

test('correctionErrorMessage explica pedidos y evaluaciones incompletos', () => {
  assert.equal(correctionErrorMessage('CORRECTION_SUBMISSION_INCOMPLETE'), 'La subsanación está incompleta: falta adjuntar los documentos que pidió el comité. Revisa cada observación y sube lo solicitado.')
  assert.equal(correctionErrorMessage('CORRECTION_SUBMISSION_ASSESSMENT_INCOMPLETE'), 'La evaluación está incompleta: debes decidir todas las observaciones con pedido de este envío antes de registrar la evaluación.')
})

test('fitsInOneSubmission acepta hasta 11 archivos y 100 MB inclusive', () => {
  assert.equal(fitsInOneSubmission(0), true)
  assert.equal(fitsInOneSubmission(11), true)
  assert.equal(fitsInOneSubmission(12), false)
  assert.equal(fitsInOneSubmission(11, CORRECTION_TOTAL_MAX_BYTES), true)
  assert.equal(fitsInOneSubmission(1, CORRECTION_TOTAL_MAX_BYTES + 1), false)
  assert.equal(fitsInOneSubmission(12, CORRECTION_TOTAL_MAX_BYTES + 1), false)
})

test('buildCorrectionItems conserva el orden y recorta solo el nombre de los ADD', () => {
  const items = buildCorrectionItems([
    entry('a.pdf', 1, { action: 'ADD', documentName: '  Consentimiento  ' }),
    entry('b.pdf', 1, { action: 'REPLACE', targetFileId: 'file-1' }),
  ])
  assert.deepEqual(items, [
    { action: 'ADD', documentName: 'Consentimiento' },
    { action: 'REPLACE', targetFileId: 'file-1' },
  ])
  assert.deepEqual(buildCorrectionItems([]), [])
})

test('buildCorrectionFormData envía detalle, observaciones, resolución, archivos e ítems en orden', () => {
  const first = new File(['uno'], 'uno.pdf')
  const second = new File(['dos'], 'dos.txt')
  const formData = buildCorrectionFormData({
    detail: 'Aclaro el consentimiento',
    observationIds: ['o2', 'o1'],
    resolution: 'IN_REVIEW',
    entries: [
      { file: first, item: { action: 'ADD', documentName: ' Nuevo ' } },
      { file: second, item: { action: 'REPLACE', targetFileId: 'file-2' } },
    ],
  })
  assert.equal(formData.get('detail'), 'Aclaro el consentimiento')
  assert.deepEqual(formData.getAll('observationIds'), ['o2', 'o1'])
  assert.equal(formData.get('resolution'), 'IN_REVIEW')
  assert.deepEqual(formData.getAll('files').map((file) => file.name), ['uno.pdf', 'dos.txt'])
  assert.equal(formData.get('items'), JSON.stringify([
    { action: 'ADD', documentName: 'Nuevo' },
    { action: 'REPLACE', targetFileId: 'file-2' },
  ]))
})

test('buildCorrectionFormData omite la resolución del investigador y serializa items vacío sin archivos', () => {
  const formData = buildCorrectionFormData({ detail: 'Solo texto', observationIds: ['o1'], entries: [] })
  assert.equal(formData.get('resolution'), null)
  assert.equal(formData.getAll('files').length, 0)
  assert.equal(formData.get('items'), '[]')
  assert.deepEqual(formData.getAll('observationIds'), ['o1'])
})

test('buildCorrectionFormData agrega proposedData JSON después de items solo si tiene claves', () => {
  const file = new File(['uno'], 'uno.pdf')
  const proposedData = { title: 'NUEVO TÍTULO', informedConsent: true }
  const formData = buildCorrectionFormData({
    detail: 'Propongo cambios',
    observationIds: ['o1'],
    entries: [{ file, item: { action: 'ADD', documentName: 'Anexo' } }],
    proposedData,
  })
  assert.deepEqual([...formData.keys()], ['detail', 'observationIds', 'files', 'items', 'proposedData'])
  assert.equal(formData.get('proposedData'), JSON.stringify(proposedData))
})

test('buildCorrectionFormData omite proposedData cuando es undefined o un objeto vacío', () => {
  const withoutData = buildCorrectionFormData({ detail: 'Sin datos', observationIds: ['o1'], entries: [] })
  assert.equal(withoutData.get('proposedData'), null)
  assert.deepEqual([...withoutData.keys()], ['detail', 'observationIds', 'items'])

  const emptyData = buildCorrectionFormData({ detail: 'Sin datos', observationIds: ['o1'], entries: [], proposedData: {} })
  assert.equal(emptyData.get('proposedData'), null)
  assert.deepEqual([...emptyData.keys()], ['detail', 'observationIds', 'items'])
})

test('requiresCorrectionFiles exige archivo por marca o por documento vinculado', () => {
  assert.equal(requiresCorrectionFiles([{ requiresNewDocument: true }]), true)
  assert.equal(requiresCorrectionFiles([{ document: { fileId: 'file-1' } }]), true)
  assert.equal(requiresCorrectionFiles([{ requiresNewDocument: false, document: null }]), false)
  assert.equal(requiresCorrectionFiles([]), false)
  assert.equal(requiresCorrectionFiles([{}, { requiresNewDocument: false }]), false)
})

const managedProtocol = { id: 'protocol', kind: 'PROTOCOL', documentName: null, current: true }
const managedAttachment = { id: 'consent', kind: 'ATTACHMENT', documentName: 'Consentimiento', current: true }
const staleProtocol = { id: 'old', kind: 'PROTOCOL', documentName: null, current: false }
const baseInput = () => ({
  requiresFiles: false,
  currentFiles: [managedProtocol, managedAttachment, staleProtocol],
  attachedDocuments: ['Consentimiento'],
  reservations: { targetFileIds: [], documentNames: [] },
})

test('validateCorrectionEntries rechaza más de 11 archivos', () => {
  const entries = Array.from({ length: CORRECTION_MAX_FILES + 1 }, (_, index) => entry('x.pdf', 1, { action: 'ADD', documentName: `Doc ${index}` }))
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries }), 'Se permiten como máximo 11 archivos por subsanación.')
})

test('validateCorrectionEntries exige un archivo solo cuando una observación lo pide', () => {
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries: [] }), null)
  assert.equal(
    validateCorrectionEntries({ ...baseInput(), entries: [], requiresFiles: true }),
    'Adjunta al menos un archivo: una de las observaciones seleccionadas exige un documento.',
  )
})

test('validateCorrectionEntries valida vacío y tamaño de cada archivo', () => {
  const empty = entry('x.pdf', 0, { action: 'REPLACE', targetFileId: 'protocol' })
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries: [empty] }), PROTOCOL_FILE_EMPTY_MESSAGE)
  const large = entry('x.pdf', CORRECTION_FILE_MAX_BYTES + 1, { action: 'REPLACE', targetFileId: 'protocol' })
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries: [large] }), PROTOCOL_FILE_TOO_LARGE_MESSAGE)
})

test('validateCorrectionEntries limita el total a 100 MB antes de revisar los ítems', () => {
  const entries = Array.from({ length: 6 }, (_, index) => entry(`${index}.pdf`, CORRECTION_FILE_MAX_BYTES, { action: 'ADD', documentName: `Doc ${index}` }))
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries }), 'Los archivos superan el máximo total de 100 MB por subsanación.')
})

test('validateCorrectionEntries rechaza un REPLACE que ya no está vigente', () => {
  const entries = [entry('x.pdf', 1, { action: 'REPLACE', targetFileId: 'missing' })]
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries }), 'El documento a reemplazar ya no está vigente. Actualiza la página.')
})

test('validateCorrectionEntries rechaza reemplazar dos veces el mismo documento', () => {
  const entries = [
    entry('x.pdf', 1, { action: 'REPLACE', targetFileId: 'protocol' }),
    entry('y.docx', 1, { action: 'REPLACE', targetFileId: 'protocol' }),
  ]
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries }), 'No puedes reemplazar el mismo documento más de una vez.')
})

test('validateCorrectionEntries rechaza un documento reservado por otro intento en revisión', () => {
  const entries = [entry('x.pdf', 1, { action: 'REPLACE', targetFileId: 'protocol' })]
  const reservations = { targetFileIds: ['protocol'], documentNames: [] }
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries, reservations }), 'El documento está siendo reemplazado por otra subsanación en revisión.')
})

test('validateCorrectionEntries exige PDF o DOCX al reemplazar el protocolo', () => {
  const txt = [entry('x.txt', 1, { action: 'REPLACE', targetFileId: 'protocol' })]
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries: txt }), PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE)
  const docx = [entry('x.docx', 1, { action: 'REPLACE', targetFileId: 'protocol' })]
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries: docx }), null)
})

test('validateCorrectionEntries valida el nombre de cada ADD', () => {
  const entries = [entry('x.pdf', 1, { action: 'ADD', documentName: 'a/b' })]
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries }), PROTOCOL_FILE_NAME_INVALID_CHARS_MESSAGE)
})

test('validateCorrectionEntries rechaza nombres duplicados con adjuntos y entre los ADD', () => {
  const withAttachment = [entry('x.pdf', 1, { action: 'ADD', documentName: ' consentimiento ' })]
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries: withAttachment }), 'Ya existe un documento con ese nombre en el protocolo o se repite en este envío.')
  const repeated = [
    entry('x.pdf', 1, { action: 'ADD', documentName: 'Nuevo' }),
    entry('y.pdf', 1, { action: 'ADD', documentName: 'nuevo' }),
  ]
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries: repeated }), 'Ya existe un documento con ese nombre en el protocolo o se repite en este envío.')
})

test('validateCorrectionEntries rechaza un nombre reservado por otro intento en revisión', () => {
  const entries = [entry('x.pdf', 1, { action: 'ADD', documentName: 'Nuevo' })]
  const reservations = { targetFileIds: [], documentNames: [' nuevo '] }
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries, reservations }), 'Ese nombre de documento está reservado por otra subsanación en revisión.')
})

test('validateCorrectionEntries cuenta el tope de adjuntos con reservas y ADD, sin contar REPLACE', () => {
  const attachedDocuments = Array.from({ length: ATTACHED_DOCUMENTS_MAX - 2 }, (_, index) => `Adjunto ${index}`)
  const entries = [
    entry('x.pdf', 1, { action: 'ADD', documentName: 'Nuevo 1' }),
    entry('y.pdf', 1, { action: 'ADD', documentName: 'Nuevo 2' }),
  ]
  const reservations = { targetFileIds: [], documentNames: ['Reservado'] }
  assert.equal(
    validateCorrectionEntries({ ...baseInput(), attachedDocuments, reservations, entries }),
    'Se alcanzó el máximo de 10 documentos adicionales del protocolo.',
  )
  const replaceOnly = [entry('x.pdf', 1, { action: 'REPLACE', targetFileId: 'protocol' })]
  const fullAttachments = Array.from({ length: ATTACHED_DOCUMENTS_MAX }, (_, index) => `Adjunto ${index}`)
  assert.equal(validateCorrectionEntries({ ...baseInput(), attachedDocuments: fullAttachments, entries: replaceOnly }), null)
})

test('validateCorrectionEntries acepta una subsanación válida', () => {
  const entries = [
    entry('protocolo.pdf', 1, { action: 'REPLACE', targetFileId: 'protocol' }),
    entry('nuevo.pdf', 1, { action: 'ADD', documentName: 'Nuevo anexo' }),
  ]
  assert.equal(validateCorrectionEntries({ ...baseInput(), entries }), null)
})

test('pendingReservations solo toma archivos PENDING con REPLACE o ADD', () => {
  const submissions = [
    {
      files: [
        { action: 'REPLACE', state: 'PENDING', replaces: { id: 'file-1' }, documentName: null },
        { action: 'ADD', state: 'PENDING', documentName: 'Nuevo', replaces: null },
        { action: 'REPLACE', state: 'PROMOTED', replaces: { id: 'file-2' }, documentName: null },
        { action: 'ADD', state: 'NOT_APPLIED', documentName: 'Ignorado', replaces: null },
        { action: 'LEGACY', state: 'PENDING', documentName: 'Evidencia', replaces: null },
        { action: 'REPLACE', state: 'PENDING', replaces: null, documentName: null },
        { action: 'ADD', state: 'PENDING', documentName: null, replaces: null },
      ],
    },
    { files: [{ action: 'ADD', state: 'PENDING', documentName: 'Otro', replaces: null }] },
  ]
  assert.deepEqual(pendingReservations(submissions), { targetFileIds: ['file-1'], documentNames: ['Nuevo', 'Otro'] })
  assert.deepEqual(pendingReservations([]), { targetFileIds: [], documentNames: [] })
})

test('versionLabel describe reemplazos, altas y ausencias', () => {
  assert.equal(versionLabel(1, 2), 'v1 → v2')
  assert.equal(versionLabel(null, 3), 'v3')
  assert.equal(versionLabel(2, null), 'v2')
  assert.equal(versionLabel(null, null), '')
})

test('submissionFileStatus prioriza la evidencia anterior y describe cada estado', () => {
  assert.deepEqual(submissionFileStatus({ action: 'LEGACY', state: 'PENDING' }), { label: 'Evidencia anterior', tone: 'muted' })
  assert.deepEqual(submissionFileStatus({ action: 'REPLACE', state: 'PENDING' }), { label: 'Pendiente de evaluación', tone: 'pending' })
  assert.deepEqual(submissionFileStatus({ action: 'REPLACE', state: 'PROMOTED' }), { label: 'Reemplazó el documento vigente', tone: 'success' })
  assert.deepEqual(submissionFileStatus({ action: 'ADD', state: 'PROMOTED' }), { label: 'Agregado a los documentos', tone: 'success' })
  assert.deepEqual(submissionFileStatus({ action: 'REPLACE', state: 'NOT_APPLIED' }), { label: 'No aplicado', tone: 'neutral' })
  assert.deepEqual(submissionFileStatus({ action: 'ADD', state: 'NOT_APPLIED' }), { label: 'No aplicado', tone: 'neutral' })
})

test('submissionFileTitle agrega la versión solo cuando existe', () => {
  assert.equal(submissionFileTitle({ documentName: 'Consentimiento', fromVersion: 1, toVersion: 2 }), 'Consentimiento (v1 → v2)')
  assert.equal(submissionFileTitle({ documentName: 'Anexo', fromVersion: null, toVersion: 3 }), 'Anexo (v3)')
  assert.equal(submissionFileTitle({ documentName: 'Anexo', fromVersion: 2, toVersion: null }), 'Anexo (v2)')
  assert.equal(submissionFileTitle({ documentName: null, fromVersion: null, toVersion: null }), 'Documento')
})

test('oadiContingencyNote nombra al registrante cuando está disponible', () => {
  assert.equal(oadiContingencyNote('Ana OADI'), 'Registrado por OADI (Ana OADI) en representación del investigador')
  assert.equal(oadiContingencyNote(), 'Registrado por OADI en representación del investigador')
  assert.equal(oadiContingencyNote(null), 'Registrado por OADI en representación del investigador')
})

test('submissionContingencyNote solo aparece en contingencias y usa el primer nombre disponible', () => {
  const base = { isOadiContingency: false, submittedBy: { fullName: 'Remitente' }, files: [] }
  assert.equal(submissionContingencyNote(base), null)
  assert.equal(
    submissionContingencyNote({
      ...base,
      isOadiContingency: true,
      files: [{ file: { oadiContingency: { fullName: 'Ana OADI' } } }, { file: { oadiContingency: { fullName: 'Otro' } } }],
    }),
    'Registrado por OADI (Ana OADI) en representación del investigador',
  )
  assert.equal(
    submissionContingencyNote({ ...base, isOadiContingency: true, files: [{ file: {} }] }),
    'Registrado por OADI (Remitente) en representación del investigador',
  )
  assert.equal(
    submissionContingencyNote({ isOadiContingency: true, submittedBy: null, files: [] }),
    'Registrado por OADI en representación del investigador',
  )
})

test('correctionErrorMessage traduce los códigos de subsanación y desconoce el resto', () => {
  assert.equal(correctionErrorMessage('CORRECTION_SUBMISSION_FILES_INVALID'), 'Los archivos de la subsanación no son válidos. Revisa que cada archivo tenga su acción y que no excedan los límites.')
  assert.equal(correctionErrorMessage('CORRECTION_SUBMISSION_DOCUMENT_BUSY'), 'Otro intento en revisión ya reserva ese documento o nombre. Espera a su evaluación o elige otro documento.')
  assert.equal(correctionErrorMessage('CORRECTION_SUBMISSION_FILE_STALE'), 'Uno de los documentos a reemplazar ya no está vigente. Actualiza la página y vuelve a elegirlo.')
  assert.equal(correctionErrorMessage('CORRECTION_SUBMISSION_FILES_PENDING'), 'Hay archivos de una subsanación pendientes de evaluación. Evalúa la subsanación antes de modificar los documentos.')
  assert.equal(correctionErrorMessage('PROTOCOL_REVIEW_OBSERVATION_DOCUMENT_INVALID'), 'El documento vinculado a la observación ya no está vigente o no es válido. Elige otro documento o marca que se requiere un documento nuevo.')
  assert.equal(correctionErrorMessage('CORRECTION_SUBMISSION_DATA_INVALID'), 'Los datos propuestos no son válidos. Revisa que solo cambies los campos habilitados y que respeten las reglas del protocolo.')
  assert.equal(correctionErrorMessage('CORRECTION_SUBMISSION_DATA_STALE'), 'Los campos habilitados cambiaron antes de aceptar la subsanación. Actualiza la página y revisa los datos propuestos.')
  assert.equal(correctionErrorMessage('OTRO_CODIGO'), null)
  assert.equal(correctionErrorMessage(undefined), null)
})

test('correctionErrorMessage traduce los códigos nuevos del borrador de subsanación', () => {
  const notFound = correctionErrorMessage('CORRECTION_DRAFT_FILE_NOT_FOUND')
  assert.equal(typeof notFound, 'string')
  assert.ok(notFound.length > 0)
  assert.ok(notFound.includes('ya no existe'))

  const missing = correctionErrorMessage('CORRECTION_DRAFT_FILE_MISSING')
  assert.equal(typeof missing, 'string')
  assert.ok(missing.length > 0)
  assert.ok(missing.includes('no estaba disponible'))

  const quota = correctionErrorMessage('PROTOCOL_DRAFT_QUOTA_EXCEEDED')
  assert.equal(typeof quota, 'string')
  assert.ok(quota.length > 0)
  assert.ok(quota.includes('espacio disponible'))
})

test('correctionErrorMessage sigue devolviendo null para códigos desconocidos o ausentes', () => {
  assert.equal(correctionErrorMessage('CODIGO_DESCONOCIDO'), null)
  assert.equal(correctionErrorMessage(undefined), null)
})
