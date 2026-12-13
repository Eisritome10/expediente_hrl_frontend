import test from 'node:test'
import assert from 'node:assert/strict'
import {
  filterDroppedFiles,
  hasFiles,
  PROTOCOL_FILE_LIMIT_MESSAGE,
  PROTOCOL_FILE_EMPTY_MESSAGE,
  PROTOCOL_FILE_TOO_LARGE_MESSAGE,
  PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE,
} from '../src/features/protocolos/components/protocol-file-rules.ts'

const file = (name, size = 1) => ({ name, size })

test('adjuntos: acepta hasta el cupo disponible y rechaza el excedente', () => {
  const files = [file('uno.pdf'), file('dos.txt'), file('tres.png')]
  const result = filterDroppedFiles(files, 'attachment', 2)
  assert.deepEqual(result.accepted, [files[0], files[1]])
  assert.deepEqual(result.rejected, [{ name: 'tres.png', message: PROTOCOL_FILE_LIMIT_MESSAGE }])
  assert.equal(PROTOCOL_FILE_LIMIT_MESSAGE, 'Se alcanzó el máximo de documentos adicionales.')
})

test('adjuntos: cupo cero o negativo rechaza todos los válidos por límite', () => {
  for (const remaining of [0, -1, -5]) {
    const files = [file('uno.pdf'), file('dos.docx')]
    assert.deepEqual(filterDroppedFiles(files, 'attachment', remaining), {
      accepted: [],
      rejected: files.map((item) => ({ name: item.name, message: PROTOCOL_FILE_LIMIT_MESSAGE })),
    })
  }
})

test('adjuntos: los inválidos conservan su mensaje y no consumen cupo', () => {
  const files = [file('malo.exe'), file('uno.pdf'), file('vacio.txt', 0), file('dos.docx')]
  assert.deepEqual(filterDroppedFiles(files, 'attachment', 1), {
    accepted: [files[1]],
    rejected: [
      { name: 'malo.exe', message: PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE },
      { name: 'vacio.txt', message: PROTOCOL_FILE_EMPTY_MESSAGE },
      { name: 'dos.docx', message: PROTOCOL_FILE_LIMIT_MESSAGE },
    ],
  })
})

test('adjuntos: conserva el orden de los archivos aceptados', () => {
  const files = [file('tercero.png'), file('primero.pdf'), file('segundo.webp')]
  const result = filterDroppedFiles(files, 'attachment', 3)
  assert.deepEqual(result.accepted, files)
  assert.deepEqual(result.rejected, [])
})

test('hasFiles detecta el tipo Files de un arrastre', () => {
  assert.equal(hasFiles(['Files']), true)
  assert.equal(hasFiles(['text/plain', 'Files']), true)
  assert.equal(hasFiles(['text/plain']), false)
  assert.equal(hasFiles([]), false)
  assert.equal(hasFiles(null), false)
  assert.equal(hasFiles(undefined), false)
})
