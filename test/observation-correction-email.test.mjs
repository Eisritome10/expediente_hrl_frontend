import test from 'node:test'
import assert from 'node:assert/strict'
import { observationChangeLines } from '../src/features/protocolos/components/observation-change-labels.ts'
import { observationCorrectionEmail } from '../src/features/protocolos/components/observation-correction-email.ts'
import { CIEI_CONTACT_EMAIL } from '../src/lib/contact.ts'

const documents = {
  replaceDocuments: [
    { name: 'Protocolo', version: 2, superseded: false },
    { name: 'Consentimiento', version: 1, superseded: true },
  ],
  addDocuments: ['Instrumentos', 'Carta de autorización'],
}

test('cada documento tiene una instrucción explícita con su versión cuando se reemplaza', () => {
  assert.deepEqual(observationChangeLines(documents), [
    { kind: 'replace', text: 'Debes reemplazar: Protocolo (v2)', superseded: false },
    { kind: 'replace', text: 'Debes reemplazar: Consentimiento (v1)', superseded: true },
    { kind: 'add', text: 'Debes agregar: Instrumentos', superseded: false },
    { kind: 'add', text: 'Debes agregar: Carta de autorización', superseded: false },
  ])
})

test('las observaciones generales piden una descripción y no solicitan adjuntos', () => {
  const general = { replaceDocuments: [], addDocuments: [], mergedEditableFields: ['title'] }
  assert.deepEqual(observationChangeLines(general), [
    { kind: 'general', text: 'Responde a la observación con una descripción', superseded: false },
  ])
  assert.equal(observationCorrectionEmail('12345/2026', general).attachments,
    'No se solicitaron documentos; responde con una descripción de la corrección.')
})

test('el correo tiene destinatario vigente, asunto de expediente, cuerpo y todos los adjuntos pedidos', () => {
  const email = observationCorrectionEmail('12345/2026', documents)
  assert.equal(CIEI_CONTACT_EMAIL, 'ciei@hrloreto.gob.pe')
  assert.equal(email.to, CIEI_CONTACT_EMAIL)
  assert.equal(email.subject, '12345/2026')
  assert.equal(email.body, 'La descripción de la corrección.')
  assert.equal(email.attachments, 'Los documentos de corrección solicitados: Protocolo (corrección de v2); Consentimiento (corrección de v1); Instrumentos; Carta de autorización.')
  for (const text of [email.to, email.subject, 'En el cuerpo', 'Adjunta los documentos', 'El personal registrará la subsanación en el sistema', 'botón «Subsanar»']) {
    assert.ok(email.help.includes(text), text)
  }
})

test('las solicitudes de solo agregar o reemplazar no inventan otros documentos', () => {
  const replacements = { ...documents, addDocuments: [] }
  const additions = { ...documents, replaceDocuments: [] }
  assert.equal(observationChangeLines(replacements).length, 2)
  assert.equal(observationChangeLines(additions).length, 2)
  assert.equal(observationCorrectionEmail('9/2026', additions).attachments,
    'Los documentos de corrección solicitados: Instrumentos; Carta de autorización.')
  assert.ok(!observationCorrectionEmail('9/2026', replacements).attachments.includes('Instrumentos'))
})

test('el personal mantiene lenguaje neutral y el expediente ausente no muestra undefined', () => {
  assert.equal(observationChangeLines(documents, 'staff')[0].text, 'Archivo a corregir: Protocolo (v2)')
  assert.equal(observationCorrectionEmail(undefined, documents).subject, 'El número de expediente de tu protocolo')
  assert.equal(observationCorrectionEmail(' 12345/2026 ', documents).subject, '12345/2026')
})

test('la plantilla de subsanación usa el expediente en el asunto', () => {
  const email = observationCorrectionEmail('12345/2026', documents)
  const template = email.templates.correction
  assert.equal(template.title, 'Subsanación con documentos')
  assert.equal(template.subject, '12345/2026 – Subsanación')
  assert.equal(template.to, CIEI_CONTACT_EMAIL)
  assert.ok(!template.subject.includes('undefined'))
  assert.ok(template.bodyLines.includes('Expediente: 12345/2026'))
  assert.equal(template.bodyLines.at(-1), 'Nombre completo del investigador principal')
  assert.ok(template.bodyLines.includes('Detalle de la corrección:'))
})

test('la plantilla usa el marcador de expediente cuando no hay número', () => {
  const email = observationCorrectionEmail(undefined, documents)
  const template = email.templates.correction
  assert.equal(template.subject, 'El número de expediente de tu protocolo – Subsanación')
  assert.ok(!template.subject.includes('undefined'))
  assert.ok(!template.bodyLines.join('\n').includes('undefined'))
  assert.ok(template.bodyLines.includes('Expediente: El número de expediente de tu protocolo'))
})

test('la plantilla de subsanación conserva los adjuntos', () => {
  const email = observationCorrectionEmail('12345/2026', documents)
  assert.equal(email.templates.correction.attachments, email.attachments)
  assert.equal(email.templates.correction.attachments,
    'Los documentos de corrección solicitados: Protocolo (corrección de v2); Consentimiento (corrección de v1); Instrumentos; Carta de autorización.')
  const general = { replaceDocuments: [], addDocuments: [], mergedEditableFields: ['title'] }
  assert.equal(observationCorrectionEmail('9/2026', general).templates.correction.attachments,
    'Ninguno: responde con una descripción')
})

test('el mailto codifica asunto y cuerpo y el texto plano parte del asunto', () => {
  const template = observationCorrectionEmail('12345/2026', documents).templates.correction
  assert.ok(template.mailto.startsWith(`mailto:${CIEI_CONTACT_EMAIL}?subject=`))
  assert.equal(template.plainText, `${template.subject}\n\n${template.bodyLines.join('\n')}`)
  const encoded = template.mailto.slice(`mailto:${CIEI_CONTACT_EMAIL}?`.length)
  const [subjectPart, bodyPart] = encoded.split('&body=')
  assert.equal(decodeURIComponent(subjectPart.replace(/^subject=/, '')), template.subject)
  assert.equal(decodeURIComponent(bodyPart), template.bodyLines.join('\n'))
})
