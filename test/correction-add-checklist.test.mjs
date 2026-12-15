import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatSentenceCase,
  pendingRequestedDocumentTypes,
  resolveAddSubmissionMeta,
} from '../src/features/protocolos/components/correction-add-checklist.ts'

test('pendingRequestedDocumentTypes devuelve los 3 tipos solicitados pendientes normalizados y sin duplicar', () => {
  const slots = [
    { name: 'Consentimiento informado', file: null },
    { name: '  Ficha de recolección  ', file: null },
    { name: 'Anexo 1', file: null },
  ]

  assert.deepEqual(pendingRequestedDocumentTypes(slots), {
    options: ['CONSENTIMIENTO INFORMADO', 'FICHA DE RECOLECCIÓN', 'ANEXO 1'],
    hasNamedSlots: true,
  })
})

test('pendingRequestedDocumentTypes quita un documento de las opciones al subirse su archivo', () => {
  const slots = [
    { name: 'Consentimiento informado', file: { id: 'f1' } },
    { name: 'Ficha de recolección', file: null },
    { name: 'Anexo 1', file: null },
  ]

  assert.deepEqual(pendingRequestedDocumentTypes(slots), {
    options: ['FICHA DE RECOLECCIÓN', 'ANEXO 1'],
    hasNamedSlots: true,
  })
})

test('pendingRequestedDocumentTypes mantiene disponible un tipo repetido mientras falte alguna ranura', () => {
  const oneUploaded = [
    { name: 'Anexo', file: { id: 'f1' } },
    { name: 'anexo', file: null },
    { name: 'Ficha', file: null },
  ]
  assert.deepEqual(pendingRequestedDocumentTypes(oneUploaded), {
    options: ['ANEXO', 'FICHA'],
    hasNamedSlots: true,
  })

  const bothUploaded = [
    { name: 'Anexo', file: { id: 'f1' } },
    { name: 'anexo', file: { id: 'f2' } },
    { name: 'Ficha', file: null },
  ]
  assert.deepEqual(pendingRequestedDocumentTypes(bothUploaded), {
    options: ['FICHA'],
    hasNamedSlots: true,
  })
})

test('pendingRequestedDocumentTypes incluye el tipo actual del archivo editado junto con los pendientes', () => {
  const slots = [
    { name: 'Consentimiento informado', file: { id: 'f1' } },
    { name: 'Ficha de recolección', file: null },
  ]

  assert.deepEqual(pendingRequestedDocumentTypes(slots, 'consentimiento informado'), {
    options: ['FICHA DE RECOLECCIÓN', 'CONSENTIMIENTO INFORMADO'],
    hasNamedSlots: true,
  })

  // No duplica si el tipo actual también sigue pendiente en otra ranura.
  assert.deepEqual(pendingRequestedDocumentTypes(slots, 'Ficha de recolección'), {
    options: ['FICHA DE RECOLECCIÓN'],
    hasNamedSlots: true,
  })
})

test('pendingRequestedDocumentTypes devuelve undefined cuando solo hay ranuras genéricas «Documento nuevo»', () => {
  const slots = [{ name: 'Documento nuevo', file: null }]

  assert.deepEqual(pendingRequestedDocumentTypes(slots), {
    options: undefined,
    hasNamedSlots: false,
  })
  assert.deepEqual(pendingRequestedDocumentTypes(slots, 'Documento nuevo'), {
    options: undefined,
    hasNamedSlots: false,
  })
  assert.deepEqual(pendingRequestedDocumentTypes(slots, '   '), {
    options: undefined,
    hasNamedSlots: false,
  })
})

test('resolveAddSubmissionMeta usa el tipo normalizado como documentName cuando hay ranuras nombradas', () => {
  assert.deepEqual(
    resolveAddSubmissionMeta({
      baseName: 'archivo_subido',
      documentType: '  consentimiento   informado ',
      hasNamedSlots: true,
    }),
    {
      documentName: 'CONSENTIMIENTO INFORMADO',
      documentType: 'CONSENTIMIENTO INFORMADO',
    },
  )
})

test('resolveAddSubmissionMeta usa el nombre base en mayúsculas en ranuras genéricas o sin tipo', () => {
  assert.deepEqual(
    resolveAddSubmissionMeta({
      baseName: '  ficha de evaluación ',
      documentType: 'consentimiento informado',
      hasNamedSlots: false,
    }),
    {
      documentName: 'FICHA DE EVALUACIÓN',
      documentType: 'CONSENTIMIENTO INFORMADO',
    },
  )

  assert.deepEqual(
    resolveAddSubmissionMeta({
      baseName: 'anexo único',
      documentType: null,
      hasNamedSlots: true,
    }),
    {
      documentName: 'ANEXO ÚNICO',
      documentType: null,
    },
  )
})

test('formatSentenceCase convierte títulos en mayúsculas a Sentence case en español', () => {
  assert.equal(formatSentenceCase('CONSENTIMIENTO INFORMADO'), 'Consentimiento informado')
  assert.equal(
    formatSentenceCase('CERTIFICADO DE BUENAS PRÁCTICAS CLÍNICAS'),
    'Certificado de buenas prácticas clínicas',
  )
  assert.equal(formatSentenceCase('BAUCHER DE PAGO'), 'Baucher de pago')
  assert.equal(formatSentenceCase('  Documento nuevo  '), 'Documento nuevo')
  assert.equal(formatSentenceCase('   '), '')
})
