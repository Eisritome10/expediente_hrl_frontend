import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ADD_DOCUMENT_MARKER,
  mergeObservationGroups,
  splitAddDocumentText,
  stripAddDocumentSuffix,
} from '../src/features/protocolos/components/observation-merge.ts'

const BASE = 'CORREGIR EL PROTOCOLO'
const DOCUMENT = { fileId: 'f1', documentName: 'Protocolo revisado', version: 2, superseded: true }
const observation = (overrides = {}) => ({
  id: 'o1', text: BASE, resolvedAt: null, ...overrides,
})
const children = () => [
  observation({ groupId: 'g1', document: DOCUMENT, editableFields: ['studyDesign', 'title'], type: { name: 'Formato' } }),
  observation({ id: 'o2', groupId: 'g1', requiresNewDocument: true, text: `${BASE}${ADD_DOCUMENT_MARKER}CONSENTIMIENTO` }),
  observation({ id: 'o3', groupId: 'g1', requiresNewDocument: true, text: `${BASE}${ADD_DOCUMENT_MARKER}CUESTIONARIO` }),
]

test('splitAddDocumentText conserva texto sin marcador y separa el primer marcador sin distinguir caso', () => {
  assert.deepEqual(splitAddDocumentText('  Texto intacto  '), { base: '  Texto intacto  ', documentName: null })
  assert.deepEqual(splitAddDocumentText(''), { base: '', documentName: null })
  assert.deepEqual(splitAddDocumentText(`Straße${ADD_DOCUMENT_MARKER}ANEXO`), {
    base: 'Straße', documentName: 'ANEXO',
  })
  assert.deepEqual(splitAddDocumentText(`  ${BASE}  \n\ndocumento a agregar: consentimiento  `), {
    base: BASE, documentName: 'consentimiento',
  })
  assert.deepEqual(splitAddDocumentText(`${BASE}${ADD_DOCUMENT_MARKER}`), { base: BASE, documentName: '' })
  assert.deepEqual(splitAddDocumentText(`${BASE}${ADD_DOCUMENT_MARKER}UNO${ADD_DOCUMENT_MARKER}DOS`), {
    base: BASE, documentName: `UNO${ADD_DOCUMENT_MARKER}DOS`,
  })
})

test('stripAddDocumentSuffix devuelve el texto base sin el sufijo legado', () => {
  assert.equal(stripAddDocumentSuffix(`${BASE}${ADD_DOCUMENT_MARKER}ANEXO`), BASE)
  assert.equal(stripAddDocumentSuffix(`  ${BASE}  \n\ndocumento a agregar: anexo`), BASE)
  assert.equal(stripAddDocumentSuffix(BASE), BASE)
  assert.equal(stripAddDocumentSuffix(''), '')
})

test('fusiona tres hijas con documentos, texto base y campos canónicos conservando las propiedades principales', () => {
  const input = children()
  const result = mergeObservationGroups(input)
  assert.equal(result.length, 1)
  const [merged] = result
  assert.equal(merged.id, 'o1')
  assert.deepEqual(merged.memberIds, ['o1', 'o2', 'o3'])
  assert.deepEqual(merged.members, input)
  assert.equal(merged.members[1], input[1])
  assert.equal(merged.text, BASE)
  assert.equal(merged.baseText, BASE)
  assert.deepEqual(merged.replaceDocuments, [{ fileId: 'f1', name: 'Protocolo revisado', version: 2, superseded: true }])
  assert.deepEqual(merged.addDocuments, ['CONSENTIMIENTO', 'CUESTIONARIO'])
  assert.deepEqual(merged.mergedEditableFields, ['title', 'studyDesign'])
  assert.deepEqual(merged.editableFields, ['title', 'studyDesign'])
  assert.equal(merged.requiresNewDocument, true)
  assert.equal(merged.document, DOCUMENT)
  assert.equal(merged.type, input[0].type)
  assert.equal(merged.resolvedAt, null)
})

test('resuelve el grupo solo cuando todas están resueltas y elige la fecha cronológicamente más reciente', () => {
  const dates = ['2026-12-04T10:00:00-05:00', '2026-12-04T14:00:00Z', '2026-12-03T23:00:00Z']
  const input = children().map((child, index) => ({ ...child, resolvedAt: dates[index] }))
  assert.equal(mergeObservationGroups(input)[0].resolvedAt, dates[0])
  input[1].resolvedAt = null
  assert.equal(mergeObservationGroups(input)[0].resolvedAt, null)
})

test('sin groupId las observaciones consecutivas permanecen sueltas y omiten ids nulos', () => {
  const input = [observation(), observation({ id: 'o2', groupId: null }), observation({ id: null })]
  const result = mergeObservationGroups(input)
  assert.equal(result.length, 3)
  assert.deepEqual(result.map((item) => item.memberIds), [['o1'], ['o2'], []])
  result.forEach((item, index) => {
    assert.deepEqual(item.members, [input[index]])
    assert.equal(item.baseText, BASE)
    assert.deepEqual(item.replaceDocuments, [])
    assert.deepEqual(item.addDocuments, [])
    assert.deepEqual(item.mergedEditableFields, [])
  })
})

test('un grupo de una hija calcula los agregados y conserva el texto y campos originales', () => {
  const original = observation({
    groupId: 'g1', requiresNewDocument: true, text: `${BASE}\n\ndocumento a agregar: anexo`,
    editableFields: ['studyDesign', 'title'], resolvedAt: '2026-12-04T00:00:00Z',
  })
  for (const input of [original, { ...original, groupId: null }]) {
    const [merged] = mergeObservationGroups([input])
    assert.equal(merged.text, input.text)
    assert.equal(merged.editableFields, input.editableFields)
    assert.equal(merged.baseText, BASE)
    assert.deepEqual(merged.memberIds, ['o1'])
    assert.deepEqual(merged.members, [input])
    assert.deepEqual(merged.addDocuments, ['anexo'])
    assert.deepEqual(merged.mergedEditableFields, ['title', 'studyDesign'])
    assert.equal(merged.resolvedAt, input.resolvedAt)
  }
})

test('preserva orden de primera aparición con grupos intercalados y textos base únicos', () => {
  const input = [
    observation({ groupId: 'b' }), observation({ id: 'o2' }),
    observation({ id: 'o3', groupId: 'a' }),
    observation({ id: 'o4', groupId: 'b', text: 'OTRA INDICACIÓN' }),
    observation({ id: 'o5', groupId: 'a' }), observation({ id: 'o6', groupId: 'b' }),
  ]
  const result = mergeObservationGroups(input)
  assert.deepEqual(result.map((item) => item.memberIds), [['o1', 'o4', 'o6'], ['o2'], ['o3', 'o5']])
  assert.equal(result[0].baseText, `${BASE}\n\nOTRA INDICACIÓN`)
  assert.equal(result[0].text, result[0].baseText)
  assert.equal(result[0].document, null)
  assert.equal(result[0].requiresNewDocument, false)
  assert.deepEqual(mergeObservationGroups([]), [])
})

test('deduplica documentos, conserva un alta por miembro y usa «Documento» como etiqueta', () => {
  const input = [
    observation({ groupId: 'g', requiresNewDocument: true }),
    observation({ id: null, groupId: 'g', document: { ...DOCUMENT, documentName: null, superseded: undefined }, editableFields: ['title', 'unknown'] }),
    observation({ id: 'o3', groupId: 'g', document: DOCUMENT, editableFields: ['executionLocation', 'title'] }),
    observation({ id: 'o4', groupId: 'g', requiresNewDocument: true, text: `${BASE}${ADD_DOCUMENT_MARKER}ANEXO` }),
    observation({ id: 'o5', groupId: 'g', requiresNewDocument: true, text: `${BASE}${ADD_DOCUMENT_MARKER}ANEXO` }),
    observation({ id: 'o6', groupId: 'g', document: { documentName: null, version: 1 } }),
  ]
  const [merged] = mergeObservationGroups(input)
  assert.deepEqual(merged.replaceDocuments, [
    { fileId: 'f1', name: 'Documento', version: 2, superseded: false },
    { fileId: null, name: 'Documento', version: 1, superseded: false },
  ])
  assert.equal(merged.document, input[1].document)
  assert.deepEqual(merged.memberIds, ['o1', 'o3', 'o4', 'o5', 'o6'])
  assert.deepEqual(merged.addDocuments, ['Documento nuevo', 'ANEXO', 'ANEXO'])
  assert.deepEqual(merged.mergedEditableFields, ['title', 'executionLocation'])
})

test('no interpreta sufijos como pedidos de documentos sin requiresNewDocument', () => {
  const [merged] = mergeObservationGroups([observation({ text: `${BASE}${ADD_DOCUMENT_MARKER}ANEXO` })])
  assert.equal(merged.baseText, BASE)
  assert.deepEqual(merged.addDocuments, [])
})

test('no muta entradas congeladas ni sus arrays u objetos anidados', () => {
  const input = children().map((child) => Object.freeze({
    ...child,
    ...(child.document ? { document: Object.freeze({ ...child.document }) } : {}),
    ...(child.editableFields ? { editableFields: Object.freeze([...child.editableFields]) } : {}),
  }))
  const before = structuredClone(input)
  Object.freeze(input)
  mergeObservationGroups(input)
  assert.deepEqual(input, before)
})

test('un documento retirado (removed) se cubre como documento nuevo y no como reemplazo', () => {
  const removed = { fileId: 'f9', documentId: 'doc-9', documentName: 'Consentimiento', version: 2, superseded: true, removed: true }
  const [merged] = mergeObservationGroups([observation({ groupId: 'g', document: removed })])
  assert.deepEqual(merged.replaceDocuments, [])
  assert.deepEqual(merged.addDocuments, ['Consentimiento'])
  assert.equal(merged.document, removed)
})

test('addDocuments usa requestedDocumentName antes del sufijo del texto', () => {
  const [explicit] = mergeObservationGroups([observation({
    requiresNewDocument: true,
    requestedDocumentName: '  Consentimiento  ',
    text: `${BASE}${ADD_DOCUMENT_MARKER}OTRO`,
  })])
  assert.deepEqual(explicit.addDocuments, ['Consentimiento'])

  const [fallback] = mergeObservationGroups([observation({
    requiresNewDocument: true,
    requestedDocumentName: null,
    text: `${BASE}${ADD_DOCUMENT_MARKER}ANEXO`,
  })])
  assert.deepEqual(fallback.addDocuments, ['ANEXO'])

  const [blank] = mergeObservationGroups([observation({
    requiresNewDocument: true,
    requestedDocumentName: '   ',
    text: BASE,
  })])
  assert.deepEqual(blank.addDocuments, ['Documento nuevo'])
})
