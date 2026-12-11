import test from 'node:test'
import assert from 'node:assert/strict'
import { documentNameFromFile, viewableMimeType, PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE } from '../src/features/protocolos/components/protocol-file-rules.ts'
import { validateProtocolFile, PROTOCOL_FILE_MAX_BYTES, PROTOCOL_FILE_TOO_LARGE_MESSAGE, PROTOCOL_FILE_EMPTY_MESSAGE, PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE, groupProtocolFiles, matchProtocolAttachments, normalizeDocumentName } from '../src/features/protocolos/components/protocol-file-rules.ts'
import { viewerKind, splitFileName, validateFileBaseName, isDuplicateDocumentName, formatFileSize, canManageProtocolFiles, canUploadProtocolFiles, PROTOCOL_FILE_NAME_EMPTY_MESSAGE, PROTOCOL_FILE_NAME_TOO_LONG_MESSAGE, PROTOCOL_FILE_NAME_INVALID_CHARS_MESSAGE, buildRenameBody, deleteLabelFor, fileRowActions, docxContainerClassName, filterDroppedFiles, PROTOCOL_FILE_LIMIT_MESSAGE } from '../src/features/protocolos/components/protocol-file-rules.ts'
import { describeAcceptedTypes, fileTypeLabel, isVigenteFile } from '../src/features/protocolos/components/protocol-file-rules.ts'

test('describeAcceptedTypes explica los formatos de cada destino', () => {
  assert.equal(describeAcceptedTypes('protocol'), 'PDF o DOCX')
  assert.equal(describeAcceptedTypes('attachment'), 'JPG, PNG, WebP, PDF, DOCX o TXT')
  assert.equal(describeAcceptedTypes('report'), 'JPG, PNG, WebP, PDF, DOCX o TXT')
})

test('isVigenteFile solo acepta protocolos y adjuntos actuales sin reemplazo', () => {
  for (const kind of ['PROTOCOL', 'ATTACHMENT', 'CORRECTION_SUBMISSION', 'REVIEW_REPORT', 'CORRECTION_REPORT']) {
    for (const current of [true, false, undefined]) {
      for (const replacedAt of [null, undefined, '2026-12-05T12:00:00.000Z']) {
        const file = { kind }
        if (current !== undefined) file.current = current
        if (replacedAt !== undefined) file.replacedAt = replacedAt
        const expected = ['PROTOCOL', 'ATTACHMENT'].includes(kind)
          && current !== false && replacedAt == null
        assert.equal(isVigenteFile(file), expected, JSON.stringify({ kind, current, replacedAt }))
      }
    }
  }
})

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

test('viewerKind detecta el visor por extensión sin distinguir mayúsculas', () => {
  for (const name of ['foto.jpg', 'FOTO.JPEG', 'foto.Png', 'foto.WebP']) assert.equal(viewerKind(name), 'image')
  assert.equal(viewerKind('protocolo.PDF'), 'pdf')
  assert.equal(viewerKind('notas.TxT'), 'text')
  assert.equal(viewerKind('documento.DOCX'), 'docx')
  assert.equal(viewerKind('documento.docx'), 'docx')
  for (const name of ['archivo.doc', 'archivo', '', 'pdf', 'archivo.pdf.exe', 'archivo.pdf.']) assert.equal(viewerKind(name), null)
  assert.equal(viewableMimeType('a.docx'), null)
})

test('docxContainerClassName mantiene el DOCX en el layout solo mientras renderiza', () => {
  assert.equal(docxContainerClassName('docx', true, false), 'invisible h-0 overflow-hidden')
  assert.equal(docxContainerClassName('docx', true, true), 'invisible h-0 overflow-hidden')
  assert.equal(docxContainerClassName('docx', false, true), 'invisible h-0 overflow-hidden')
  assert.equal(docxContainerClassName('docx', false, false), 'min-w-0 overflow-auto')
  for (const kind of ['image', 'pdf', 'text', null]) {
    assert.equal(docxContainerClassName(kind, true, false), 'hidden')
    assert.equal(docxContainerClassName(kind, false, false), 'hidden')
  }
})

test('splitFileName separa la última extensión e incluye el punto', () => {
  assert.deepEqual(splitFileName('informe.pdf'), { base: 'informe', extension: '.pdf' })
  assert.deepEqual(splitFileName('a.b.pdf'), { base: 'a.b', extension: '.pdf' })
  assert.deepEqual(splitFileName('documento'), { base: 'documento', extension: '' })
  assert.deepEqual(splitFileName('.oculto'), { base: '.oculto', extension: '' })
  assert.deepEqual(splitFileName('archivo.'), { base: 'archivo.', extension: '' })
  assert.deepEqual(splitFileName(''), { base: '', extension: '' })
})

test('validateFileBaseName acepta nombres válidos y recorta espacios', () => {
  for (const base of ['consentimiento', 'Ánexo 2 (final)', 'a'.repeat(180), ' consentimiento ']) assert.equal(validateFileBaseName(base), null)
  assert.equal(validateFileBaseName(''), PROTOCOL_FILE_NAME_EMPTY_MESSAGE)
  assert.equal(validateFileBaseName('   '), PROTOCOL_FILE_NAME_EMPTY_MESSAGE)
  const emoji180 = '😀'.repeat(180)
  assert.equal(Array.from(emoji180).length, 180)
  assert.equal(validateFileBaseName(emoji180), null)
  assert.equal(validateFileBaseName('😀'.repeat(181)), PROTOCOL_FILE_NAME_TOO_LONG_MESSAGE)
  assert.equal(validateFileBaseName('a'.repeat(181)), PROTOCOL_FILE_NAME_TOO_LONG_MESSAGE)
})

test('validateFileBaseName rechaza cada carácter prohibido y los de control', () => {
  for (const char of ['/', '\\', '<', '>', ':', '"', '|', '?', '*']) {
    assert.equal(validateFileBaseName(`a${char}b`), PROTOCOL_FILE_NAME_INVALID_CHARS_MESSAGE)
  }
  for (const char of ['\u0000', '\u001f', '\u007f']) {
    assert.equal(validateFileBaseName(`a${char}b`), PROTOCOL_FILE_NAME_INVALID_CHARS_MESSAGE)
  }
})

test('buildRenameBody envía solo el nombre base porque el backend agrega la extensión', () => {
  assert.deepEqual(buildRenameBody('nuevo', '.pdf'), { name: 'nuevo' })
  assert.deepEqual(buildRenameBody('informe final', '.docx'), { name: 'informe final' })
})

test('buildRenameBody conserva el nombre base vacío y delega la validación al diálogo', () => {
  assert.deepEqual(buildRenameBody('', '.pdf'), { name: '' })
  assert.deepEqual(buildRenameBody('   ', '.pdf'), { name: '   ' })
})

test('isDuplicateDocumentName compara trim y mayúsculas y trata el vacío como no duplicado', () => {
  const existing = [' Consentimiento ', 'ÁNEXO']
  assert.equal(isDuplicateDocumentName('consentimiento', existing), true)
  assert.equal(isDuplicateDocumentName('  ánexo  ', existing), true)
  assert.equal(isDuplicateDocumentName('otro', existing), false)
  assert.equal(isDuplicateDocumentName('', existing), false)
  assert.equal(isDuplicateDocumentName('   ', existing), false)
})

test('formatFileSize usa B, KB y MB con un decimal sin .0', () => {
  assert.equal(formatFileSize(0), '0 B')
  assert.equal(formatFileSize(512), '512 B')
  assert.equal(formatFileSize(1023), '1023 B')
  assert.equal(formatFileSize(1024), '1 KB')
  assert.equal(formatFileSize(1536), '1.5 KB')
  assert.equal(formatFileSize(20 * 1024 * 1024), '20 MB')
  assert.equal(formatFileSize(2.5 * 1024 * 1024), '2.5 MB')
  for (const bytes of [-1, Number.NaN, Number.NEGATIVE_INFINITY]) assert.equal(formatFileSize(bytes), '0 B')
})

const canManage = (role, status = 'CREATED', roles) => canManageProtocolFiles(role === undefined ? null : { id: 'u', username: 'u', role, roles }, status)

test('canManageProtocolFiles permite a administradores mientras el protocolo no esté finalizado', () => {
  assert.equal(canManage('SUPERADMIN'), true)
  assert.equal(canManage('ADMIN'), true)
  assert.equal(canManage(null, 'CREATED', ['ADMIN']), true)
  assert.equal(canManage('CIC', 'CREATED', ['SUPERADMIN', 'CIC']), true)
  for (const role of ['CIC', 'CIEI', 'INVESTIGADOR']) assert.equal(canManage(role), false)
  for (const role of ['SUPERADMIN', 'ADMIN']) assert.equal(canManage(role, 'FINALIZED'), false)
  assert.equal(canManage(undefined), false)
  assert.equal(canManageProtocolFiles(null, 'CREATED'), false)
})

test('fileRowActions ordena Editar, Ver, Descargar y Eliminar según las reglas', () => {
  assert.deepEqual(fileRowActions({ editable: true, viewable: true, removal: 'DELETE' }), ['edit', 'view', 'download', 'delete'])
  assert.deepEqual(fileRowActions({ editable: true, viewable: true, removal: 'ARCHIVE' }), ['edit', 'view', 'download', 'delete'])
  assert.deepEqual(fileRowActions({ editable: true, viewable: true, removal: null }), ['edit', 'view', 'download'])
  assert.deepEqual(fileRowActions({ editable: false, viewable: true, removal: 'DELETE' }), ['view', 'download'])
  assert.deepEqual(fileRowActions({ editable: true, viewable: false, removal: 'DELETE' }), ['edit', 'download', 'delete'])
  assert.deepEqual(fileRowActions({ editable: false, viewable: true, removal: null }), ['view', 'download'])
  assert.deepEqual(fileRowActions({ editable: false, viewable: false, removal: null }), ['download'])
})

test('fileRowActions intercala Actualizar versión entre Editar y Ver', () => {
  assert.deepEqual(fileRowActions({ editable: true, versionable: true, viewable: true, removal: 'DELETE' }), ['edit', 'version', 'view', 'download', 'delete'])
  assert.deepEqual(fileRowActions({ editable: false, versionable: true, viewable: true, removal: null }), ['version', 'view', 'download'])
  assert.deepEqual(fileRowActions({ editable: true, versionable: true, viewable: false, removal: null }), ['edit', 'version', 'download'])
  assert.deepEqual(fileRowActions({ editable: false, versionable: false, viewable: true, removal: null }), ['view', 'download'])
})

test('fileRowActions sin versionable conserva la salida de siempre', () => {
  for (const removal of ['DELETE', 'ARCHIVE', null, undefined]) {
    for (const editable of [true, false]) {
      for (const viewable of [true, false]) {
        assert.deepEqual(
          fileRowActions({ editable, viewable, removal }),
          fileRowActions({ editable, viewable, removal, versionable: false }),
        )
      }
    }
  }
})

const canUpload = (role, status = 'CREATED', currentCommittee = null, roles) => canUploadProtocolFiles(
  role === undefined ? null : { id: 'u', username: 'u', role, roles },
  status,
  currentCommittee,
)

test('canUploadProtocolFiles permite a administradores mientras el protocolo no esté finalizado', () => {
  for (const role of ['SUPERADMIN', 'ADMIN']) {
    for (const status of ['CREATED', 'CIC_OBSERVED', 'CIC_CORRECTED', 'CIEI_OBSERVED', 'CIEI_CORRECTED']) {
      for (const committee of ['CIC', 'CIEI', null]) {
        assert.equal(canUpload(role, status, committee), true, `${role} ${status} ${committee}`)
      }
    }
    assert.equal(canUpload(role, 'FINALIZED', 'CIC'), false)
  }
  assert.equal(canUpload(null, 'CREATED', 'CIC', ['ADMIN']), true)
})

test('canUploadProtocolFiles limita a cada comité a su etapa vigente', () => {
  assert.equal(canUpload('CIC', 'CREATED', 'CIC'), true)
  assert.equal(canUpload('CIC', 'CREATED', 'CIEI'), false)
  assert.equal(canUpload('CIC', 'CREATED', null), false)
  assert.equal(canUpload('CIEI', 'CREATED', 'CIEI'), true)
  assert.equal(canUpload('CIEI', 'CREATED', 'CIC'), false)
  assert.equal(canUpload('CIEI', 'CREATED', null), false)
})

test('canUploadProtocolFiles acepta comités en roles y combina CIC con CIEI', () => {
  assert.equal(canUpload(null, 'CREATED', 'CIC', ['CIC']), true)
  assert.equal(canUpload(null, 'CREATED', 'CIEI', ['CIEI']), true)
  assert.equal(canUpload(null, 'CREATED', null, ['CIC', 'CIEI']), true)
  assert.equal(canUpload('CIC', 'CREATED', null, ['CIEI']), true)
  assert.equal(canUpload('CIC', 'FINALIZED', 'CIC', ['CIEI']), false)
})

test('canUploadProtocolFiles niega a investigadores y cuentas sin rol', () => {
  assert.equal(canUpload('INVESTIGADOR', 'CREATED', 'CIC'), false)
  assert.equal(canUpload('INVESTIGADOR', 'CIC_OBSERVED', 'CIEI', ['INVESTIGADOR']), false)
  assert.equal(canUpload(undefined, 'CREATED', 'CIC'), false)
  assert.equal(canUpload(null, 'CREATED', 'CIEI', []), false)
  assert.equal(canUploadProtocolFiles(null, 'CREATED', 'CIC'), false)
})

test('deleteLabelFor distingue borrado definitivo, archivado y ausencia de motivo', () => {
  assert.deepEqual(deleteLabelFor('DELETE'), { title: 'Eliminar archivo', description: 'El archivo se eliminará de forma definitiva. Esta acción no se puede deshacer.' })
  assert.deepEqual(deleteLabelFor('ARCHIVE'), { title: 'Eliminar archivo', description: 'El archivo ya fue considerado en una evaluación, por lo que se archivará en el historial en lugar de borrarse.' })
  assert.equal(deleteLabelFor(null), null)
  assert.equal(deleteLabelFor(undefined), null)
})

test('filterDroppedFiles usa el mensaje de cupo personalizado o el predeterminado al rechazar el sobrante', () => {
  const files = [{ name: 'a.pdf', size: 1 }, { name: 'b.pdf', size: 1 }]
  const custom = filterDroppedFiles(files, 'attachment', 1, 'Solo puedes agregar un archivo aquí.')
  assert.deepEqual(custom.accepted, [files[0]])
  assert.deepEqual(custom.rejected, [{ name: 'b.pdf', message: 'Solo puedes agregar un archivo aquí.' }])
  const fallback = filterDroppedFiles(files, 'attachment', 1)
  assert.deepEqual(fallback.accepted, [files[0]])
  assert.deepEqual(fallback.rejected, [{ name: 'b.pdf', message: PROTOCOL_FILE_LIMIT_MESSAGE }])
  const explicitDefault = filterDroppedFiles(files, 'attachment', 1, PROTOCOL_FILE_LIMIT_MESSAGE)
  assert.deepEqual(explicitDefault, fallback)
})

test('fileTypeLabel nombra el tipo de archivo por extensión sin distinguir mayúsculas', () => {
  for (const [name, label] of [
    ['protocolo.pdf', 'PDF'],
    ['A.PDF', 'PDF'],
    ['informe.docx', 'Word'],
    ['INFORME.DOCX', 'Word'],
    ['foto.jpg', 'Imagen JPG'],
    ['FOTO.JPEG', 'Imagen JPG'],
    ['foto.png', 'Imagen PNG'],
    ['FOTO.PNG', 'Imagen PNG'],
    ['foto.webp', 'Imagen WebP'],
    ['FOTO.WEBP', 'Imagen WebP'],
    ['notas.txt', 'Texto'],
    ['NOTAS.TXT', 'Texto'],
  ]) assert.equal(fileTypeLabel(name), label)
})

test('fileTypeLabel usa Archivo para extensiones desconocidas o sin extensión', () => {
  for (const name of ['archivo', 'archivo.doc', 'archivo.exe', 'archivo.pdf.exe', 'archivo.pdf.', '', 'pdf']) {
    assert.equal(fileTypeLabel(name), 'Archivo')
  }
})
