import test from 'node:test'
import assert from 'node:assert/strict'
import {
  alignWizardFiles, setWizardAttachment, removeWizardAttachment, reconcileWizardFiles,
  unnamedWizardFiles, incompleteWizardRows, planWizardUploads, executeWizardUploads, WIZARD_FILE_UNNAMED_MESSAGE,
} from '../src/features/protocolos/components/protocol-wizard-files.ts'

const file = (name) => new File(['contenido'], name)
const protocol = file('protocolo.pdf')
const a = file('a.pdf')
const b = file('b.docx')
const c = file('c.pdf')
const rows = (...names) => names.map((value) => ({ value }))

test('filas incompletas requieren nombre y archivo, con o sin protocolo', () => {
  for (const selectedProtocol of [protocol, null]) {
    const files = { protocol: selectedProtocol, attachments: [a, null, c, null] }
    const documents = rows(' A ', 'B', ' ', '')
    assert.deepEqual(incompleteWizardRows(files, documents), [1, 2, 3])
    assert.deepEqual(files.attachments, [a, null, c, null])
    assert.deepEqual(documents, rows(' A ', 'B', ' ', ''))
  }
})

test('filas restauradas sin archivos y archivos sin fila son incompletos', () => {
  assert.deepEqual(incompleteWizardRows({ protocol: null, attachments: [] }, rows('A', 'B')), [0, 1])
  assert.deepEqual(incompleteWizardRows({ protocol, attachments: [a, b] }, rows('A')), [1])
  assert.deepEqual(incompleteWizardRows({ protocol, attachments: [a, b] }, rows('A', 'B')), [])
  assert.deepEqual(incompleteWizardRows({ protocol: null, attachments: [] }, []), [])
  assert.deepEqual(incompleteWizardRows({ protocol, attachments: [] }, []), [])
})

test('quitar al inicio, medio y fin desplaza los archivos sin mutar el original', () => {
  const files = { protocol, attachments: [a, b, c] }
  for (const [index, expected] of [[0, [b, c]], [1, [a, c]], [2, [a, b]]]) {
    assert.deepEqual(removeWizardAttachment(files, index), { protocol, attachments: expected })
  }
  assert.deepEqual(files.attachments, [a, b, c])
})

test('asignar con huecos, reemplazar, quitar y agregar filas vacías', () => {
  const files = setWizardAttachment({ protocol: null, attachments: [] }, 2, c)
  assert.deepEqual(files.attachments, [null, null, c])
  assert.deepEqual(setWizardAttachment(files, 2, b).attachments, [null, null, b])
  assert.deepEqual(setWizardAttachment(files, 2, null).attachments, [null, null, null])
  assert.deepEqual(alignWizardFiles(files, 4).attachments, [null, null, c, null])
})

test('restaurar nombres empieza sin archivos; renombrar conserva y cambios programáticos alinean', () => {
  assert.deepEqual(alignWizardFiles({ protocol: null, attachments: [] }, 3).attachments, [null, null, null])
  const files = { protocol, attachments: [a, b, c] }
  assert.deepEqual(reconcileWizardFiles(files, rows('A', 'B', 'C'), rows('A', 'nuevo', 'C')).attachments, [a, b, c])
  assert.deepEqual(reconcileWizardFiles(files, rows('A', 'B', 'C'), rows('A', 'C')).attachments, [a, c])
  assert.deepEqual(reconcileWizardFiles(files, rows('A', 'B', 'C'), rows('A', '', 'B', 'C')).attachments, [a, null, b, c])
})

test('archivo sin nombre bloquea el plan, incluidas filas ausentes; nombre vacío sin archivo es válido', () => {
  const files = { protocol, attachments: [a, null, c] }
  assert.deepEqual(unnamedWizardFiles(files, rows(' ', '', 'C')), [0])
  assert.deepEqual(unnamedWizardFiles(files, rows('A')), [2])
  assert.throws(() => planWizardUploads(files, rows('', '', 'C')), { message: WIZARD_FILE_UNNAMED_MESSAGE })
  assert.deepEqual(unnamedWizardFiles(files, rows('A', '', 'C')), [])
})

test('plan normaliza, conserva orden y alinea antes de filtrar nombres vacíos intermedios', () => {
  assert.deepEqual(planWizardUploads({ protocol, attachments: [a, null, c] }, rows(' ánexo a ', ' ', ' documento c ')), [
    { kind: 'protocol', file: protocol },
    { kind: 'attachment', documentName: 'ÁNEXO A', file: a },
    { kind: 'attachment', documentName: 'DOCUMENTO C', file: c },
  ])
  assert.deepEqual(planWizardUploads({ protocol: null, attachments: [null] }, rows('A')), [])
})

test('ejecución secuencial sin solapamiento, continúa tras fallo parcial y lo reporta', async () => {
  const plan = planWizardUploads({ protocol, attachments: [a, b] }, rows('A', 'B'))
  let active = 0
  const calls = []
  const error = new TypeError('Sin red')
  const upload = async (id, name, selected) => {
    assert.equal(id, 'id')
    assert.equal(active++, 0)
    calls.push([name, selected])
    await new Promise((resolve) => setTimeout(resolve, 5))
    active--
    if (selected === a) throw error
  }
  const failures = await executeWizardUploads('id', plan, {
    protocol: (id, selected) => upload(id, 'protocol', selected), attachment: upload,
  })
  assert.deepEqual(calls, [['protocol', protocol], ['A', a], ['B', b]])
  assert.deepEqual(failures, [{ item: plan[1], error }])
  assert.equal(active, 0)
})

test('éxito, fallo total y plan vacío devuelven solo sus fallos sin reintentos', async () => {
  const plan = planWizardUploads({ protocol, attachments: [a] }, rows('A'))
  assert.deepEqual(await executeWizardUploads('id', plan, { protocol: async () => {}, attachment: async () => {} }), [])
  const error = new Error('Almacenamiento')
  const fail = async () => { throw error }
  assert.deepEqual(await executeWizardUploads('id', plan, { protocol: fail, attachment: fail }), plan.map((item) => ({ item, error })))
  assert.deepEqual(await executeWizardUploads('id', [], { protocol: fail, attachment: fail }), [])
})
