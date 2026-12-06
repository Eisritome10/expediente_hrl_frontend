import test from 'node:test'
import assert from 'node:assert/strict'
import { observationChangeLabels } from '../src/features/protocolos/components/observation-change-labels.ts'

test('el investigador conserva las instrucciones y es la audiencia por defecto', () => {
  const expected = {
    title: 'Qué debes cambiar',
    fields: 'Campos a completar:',
    replaceDocuments: 'Archivos a corregir:',
    addDocuments: 'Archivos a agregar:',
    general: 'Observación general: responde con el detalle de la corrección',
  }
  assert.deepEqual(observationChangeLabels(), expected)
  assert.deepEqual(observationChangeLabels('researcher'), expected)
})

test('el personal ve solicitudes al investigador, incluso en una observación general', () => {
  assert.deepEqual(observationChangeLabels('staff'), {
    title: 'Cambios solicitados al investigador',
    fields: 'Campos habilitados:',
    replaceDocuments: 'Archivo a corregir:',
    addDocuments: 'Archivo nuevo solicitado:',
    general: 'Observación general: el investigador describe cómo la corrigió',
  })
})

test('los rótulos no comparten estado mutable entre lectores', () => {
  observationChangeLabels('staff').title = 'Otro título'
  assert.equal(observationChangeLabels('staff').title, 'Cambios solicitados al investigador')
  assert.equal(observationChangeLabels().title, 'Qué debes cambiar')
})
