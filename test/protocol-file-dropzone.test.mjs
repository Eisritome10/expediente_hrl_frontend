import test from 'node:test'
import assert from 'node:assert/strict'
import {
  filterDroppedFiles,
  hasFiles,
  PROTOCOL_FILE_LIMIT_MESSAGE,
  PROTOCOL_FILE_SINGLE_PROTOCOL_MESSAGE,
  PROTOCOL_FILE_EMPTY_MESSAGE,
  PROTOCOL_FILE_TOO_LARGE_MESSAGE,
  PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE,
  PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE,
  PROTOCOL_FILE_MAX_BYTES,
} from '../src/features/protocolos/components/protocol-file-rules.ts'

const file = (name, size = 1) => ({ name, size })

test('protocolo: acepta un único archivo válido', () => {
  const pdf = file('protocolo.pdf')
  assert.deepEqual(filterDroppedFiles([pdf], 'protocol', 1), { accepted: [pdf], rejected: [] })
  const docx = file('protocolo.docx')
  assert.deepEqual(filterDroppedFiles([docx], 'protocol', 0), { accepted: [docx], rejected: [] })
})

test('protocolo: solo evalúa el primero y rechaza los demás por cantidad', () => {
  const [first, second, third] = [file('protocolo.pdf'), file('anexo.pdf'), file('otro.docx')]
  assert.deepEqual(filterDroppedFiles([first, second, third], 'protocol', 1), {
    accepted: [first],
    rejected: [
      { name: 'anexo.pdf', message: PROTOCOL_FILE_SINGLE_PROTOCOL_MESSAGE },
      { name: 'otro.docx', message: PROTOCOL_FILE_SINGLE_PROTOCOL_MESSAGE },
    ],
  })
  assert.equal(PROTOCOL_FILE_SINGLE_PROTOCOL_MESSAGE, 'Solo puedes subir un archivo de protocolo a la vez.')
})

test('protocolo: el primer archivo inválido se rechaza con su mensaje', () => {
  assert.deepEqual(filterDroppedFiles([file('protocolo.docx.x')], 'protocol', 1), {
    accepted: [], rejected: [{ name: 'protocolo.docx.x', message: PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE }],
  })
  assert.deepEqual(filterDroppedFiles([file('protocolo.pdf', 0)], 'protocol', 1), {
    accepted: [], rejected: [{ name: 'protocolo.pdf', message: PROTOCOL_FILE_EMPTY_MESSAGE }],
  })
  assert.deepEqual(filterDroppedFiles([file('protocolo.pdf', PROTOCOL_FILE_MAX_BYTES + 1)], 'protocol', 1), {
    accepted: [], rejected: [{ name: 'protocolo.pdf', message: PROTOCOL_FILE_TOO_LARGE_MESSAGE }],
  })
  const mixed = filterDroppedFiles([file('foto.jpg'), file('protocolo.pdf')], 'protocol', 1)
  assert.deepEqual(mixed.accepted, [])
  assert.deepEqual(mixed.rejected, [
    { name: 'foto.jpg', message: PROTOCOL_FILE_INVALID_PROTOCOL_TYPE_MESSAGE },
    { name: 'protocolo.pdf', message: PROTOCOL_FILE_SINGLE_PROTOCOL_MESSAGE },
  ])
})

test('protocolo: un arrastre vacío no acepta ni rechaza nada', () => {
  assert.deepEqual(filterDroppedFiles([], 'protocol', 1), { accepted: [], rejected: [] })
  assert.deepEqual(filterDroppedFiles([], 'protocol', 0), { accepted: [], rejected: [] })
})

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
