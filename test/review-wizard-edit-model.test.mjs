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

function context(initial) {
  return { initial }
}

test('exige el nombre al cambiar una observación a documento nuevo', () => {
  const initial = [observation('o1', { mode: 'GENERAL', fileId: '' })]
  const current = [{ ...initial[0], link: { mode: 'NEW', fileId: '' } }]
  assert.equal(reviewEditStepError('requests', current, '', context(initial)), 'Indica el nombre del documento nuevo.')
})

test('un nombre que ya existe vigente no bloquea: se confirma en el diálogo', () => {
  const initial = [observation('o1', { mode: 'GENERAL', fileId: '' })]
  const current = [{ ...initial[0], link: { mode: 'NEW', fileId: '', documentName: 'consentimiento  informado' } }]
  assert.equal(reviewEditStepError('requests', current, '', context(initial)), null)
})

test('un nombre pendiente de otra observación no bloquea: se confirma en el diálogo', () => {
  const initial = [observation('o1', { mode: 'GENERAL', fileId: '' })]
  const current = [{ ...initial[0], link: { mode: 'NEW', fileId: '', documentName: 'ANEXO' } }]
  assert.equal(reviewEditStepError('requests', current, '', context(initial)), null)
})

test('no bloquea el nombre pendiente de la propia observación', () => {
  const initial = [observation('o1', { mode: 'GENERAL', fileId: '' })]
  const current = [{ ...initial[0], link: { mode: 'NEW', fileId: '', documentName: 'ANEXO' } }]
  assert.equal(reviewEditStepError('requests', current, '', context(initial)), null)
})

test('no bloquea el nombre cuando el vínculo nuevo no cambió, aunque esté vacío', () => {
  const initial = [observation('o1', { mode: 'NEW', fileId: '' })]
  assert.equal(reviewEditStepError('requests', initial, '', context(initial)), null)
  const named = [observation('o1', { mode: 'NEW', fileId: '', documentName: 'ANEXO' })]
  assert.equal(reviewEditStepError('requests', named, '', context(named)), null)
})

test('dos observaciones que piden el mismo documento nuevo se rechazan', () => {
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
  assert.equal(reviewEditStepError('requests', current, '', context(initial)), null)
})

test('no bloquea dos documentos nuevos sin cambios con el mismo nombre', () => {
  const initial = [
    observation('o1', { mode: 'NEW', fileId: '', documentName: 'ANEXO' }),
    observation('o2', { mode: 'NEW', fileId: '', documentName: 'ANEXO' }),
  ]
  const current = initial.map((item) => ({ ...item, link: { ...item.link } }))
  assert.equal(reviewEditStepError('requests', current, '', context(initial)), null)
})

test('una observación cambiada que repite el nombre de otra se rechaza', () => {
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

test('el resumen exige el motivo del cambio', () => {
  const initial = [observation('o1', { mode: 'GENERAL', fileId: '' })]
  assert.equal(reviewEditStepError('summary', initial, '', context(initial)), 'Indica el motivo del cambio.')
  assert.equal(reviewEditStepError('summary', initial, 'Corrige el tipo', context(initial)), null)
})
