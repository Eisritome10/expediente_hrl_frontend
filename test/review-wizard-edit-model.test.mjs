import test from 'node:test'
import assert from 'node:assert/strict'
import { reviewEditStepError } from '../src/features/protocolos/components/review-wizard-edit-model.ts'

function observation(id, link, overrides = {}) {
  return {
    id, typeId: 't1', text: 'Corregir', link, editableFields: [],
    memberIds: [id], members: [{ id, text: 'Corregir' }], grouped: false,
    ...overrides,
  }
}

function context(initial, existingNames = [], pendingRequests = []) {
  return { initial, existingNames, pendingRequests }
}

test('exige el nombre al cambiar una observación a documento nuevo', () => {
  const initial = [observation('o1', { mode: 'GENERAL', fileId: '' })]
  const current = [{ ...initial[0], link: { mode: 'NEW', fileId: '' } }]
  assert.equal(reviewEditStepError('requests', current, '', context(initial)), 'Indica el nombre del documento nuevo.')
})

test('bloquea un nombre que ya existe vigente en el protocolo', () => {
  const initial = [observation('o1', { mode: 'GENERAL', fileId: '' })]
  const current = [{ ...initial[0], link: { mode: 'NEW', fileId: '', documentName: 'consentimiento  informado' } }]
  assert.equal(
    reviewEditStepError('requests', current, '', context(initial, ['Consentimiento Informado'])),
    '«CONSENTIMIENTO INFORMADO» ya existe como documento vigente del protocolo. Pídelo en «Modificar documentos existentes» en lugar de agregarlo.',
  )
})

test('bloquea un nombre pendiente de otra observación', () => {
  const initial = [observation('o1', { mode: 'GENERAL', fileId: '' })]
  const current = [{ ...initial[0], link: { mode: 'NEW', fileId: '', documentName: 'ANEXO' } }]
  assert.equal(
    reviewEditStepError('requests', current, '', context(initial, [], [{ observationId: 'otra', name: 'ANEXO' }])),
    '«ANEXO» ya está pedido en otra observación pendiente.',
  )
})

test('no bloquea el nombre pendiente de la propia observación', () => {
  const initial = [observation('o1', { mode: 'GENERAL', fileId: '' })]
  const current = [{ ...initial[0], link: { mode: 'NEW', fileId: '', documentName: 'ANEXO' } }]
  assert.equal(reviewEditStepError('requests', current, '', context(initial, [], [{ observationId: 'o1', name: 'ANEXO' }])), null)
})

test('no bloquea el nombre cuando el vínculo nuevo no cambió, aunque esté vacío', () => {
  const initial = [observation('o1', { mode: 'NEW', fileId: '' })]
  assert.equal(reviewEditStepError('requests', initial, '', context(initial)), null)
  const named = [observation('o1', { mode: 'NEW', fileId: '', documentName: 'ANEXO' })]
  assert.equal(reviewEditStepError('requests', named, '', context(named, ['ANEXO'])), null)
})

test('rechaza dos observaciones con el mismo nombre de documento nuevo', () => {
  const initial = [observation('o1', { mode: 'GENERAL', fileId: '' }), observation('o2', { mode: 'GENERAL', fileId: '' })]
  const current = [
    { ...initial[0], link: { mode: 'NEW', fileId: '', documentName: 'anexo' } },
    { ...initial[1], link: { mode: 'NEW', fileId: '', documentName: ' ANEXO ' } },
  ]
  assert.equal(reviewEditStepError('requests', current, '', context(initial)), 'Ya solicitaste un documento con ese nombre.')
})

test('sin contexto conserva el comportamiento anterior del vínculo', () => {
  assert.equal(reviewEditStepError('requests', [observation('o1', { mode: 'NEW', fileId: '' })], ''), null)
  assert.equal(
    reviewEditStepError('requests', [observation('o1', { mode: 'EXISTING', fileId: '' })], ''),
    'Selecciona el documento relacionado.',
  )
})

test('el vínculo es excluyente: un archivo no satisface el modo documento nuevo', () => {
  const initial = [observation('o1', { mode: 'GENERAL', fileId: '' })]
  const current = [{ ...initial[0], link: { mode: 'NEW', fileId: 'f1' } }]
  assert.equal(reviewEditStepError('requests', current, '', context(initial)), 'Indica el nombre del documento nuevo.')
})

test('un vínculo existente ignora el nombre del documento nuevo', () => {
  const initial = [observation('o1', { mode: 'GENERAL', fileId: '' })]
  const current = [{ ...initial[0], link: { mode: 'EXISTING', fileId: 'f1', documentName: 'ANEXO' } }]
  assert.equal(reviewEditStepError('requests', current, '', context(initial, ['ANEXO'])), null)
})

test('no bloquea dos documentos nuevos sin cambios con el mismo nombre', () => {
  const initial = [
    observation('o1', { mode: 'NEW', fileId: '', documentName: 'ANEXO' }),
    observation('o2', { mode: 'NEW', fileId: '', documentName: 'ANEXO' }),
  ]
  const current = initial.map((item) => ({ ...item, link: { ...item.link } }))
  assert.equal(reviewEditStepError('requests', current, '', context(initial)), null)
})

test('bloquea una observación cambiada que repite el nombre de otra', () => {
  const initial = [
    observation('o1', { mode: 'NEW', fileId: '', documentName: 'ANEXO' }),
    observation('o2', { mode: 'GENERAL', fileId: '' }),
  ]
  const current = [
    { ...initial[0], link: { ...initial[0].link } },
    { ...initial[1], link: { mode: 'NEW', fileId: '', documentName: ' anexo ' } },
  ]
  assert.equal(reviewEditStepError('requests', current, '', context(initial)), 'Ya solicitaste un documento con ese nombre.')
})
