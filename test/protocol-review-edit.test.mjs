import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildReviewUpdateRequestBody,
  canEditReview,
  changedObservations,
  changedObservationGroups,
  pendingObservations,
  pendingObservationGroups,
  validateEditNote,
} from '../src/features/protocolos/components/protocol-review-edit.ts'

function user(overrides = {}) {
  return { id: 'u1', username: 'u1', role: 'CIC', ...overrides }
}

function review(overrides = {}) {
  return {
    id: 'r1',
    committee: 'CIC',
    outcome: 'OBSERVED',
    createdAt: '2026-01-01T00:00:00.000Z',
    observations: [
      { id: 'o1', resolvedAt: null, type: { id: 't1', committee: 'CIC', name: 'Tipo', description: '' }, text: 'Corregir' },
    ],
    ...overrides,
  }
}

function groupedReview() {
  return review({ observations: [
    { id: 'o1', groupId: 'g1', resolvedAt: null, type: { id: 't1' }, text: 'Corregir', editableFields: ['title'] },
    { id: 'o2', groupId: 'g1', resolvedAt: null, type: { id: 't2' }, text: 'Corregir\n\nDOCUMENTO A AGREGAR: CONSENTIMIENTO', requiresNewDocument: true },
    { id: 'o3', groupId: 'g1', resolvedAt: null, type: null, text: 'Corregir\n\nDOCUMENTO A AGREGAR: ANEXO', requiresNewDocument: true },
  ] })
}

test('pendingObservationGroups fusiona tres hijas con texto base y conserva sus datos originales', () => {
  const source = groupedReview()
  assert.deepEqual(pendingObservationGroups(source), [{
    id: 'o1', typeId: 't1', text: 'Corregir',
    link: { mode: 'GENERAL', fileId: '' }, editableFields: [],
    memberIds: ['o1', 'o2', 'o3'],
    members: source.observations.map(({ id, text }) => ({ id, text })), grouped: true,
  }])
})

test('pendingObservationGroups conserva sueltas con vínculo y limpia el sufijo de la descripción editable', () => {
  const source = review({ observations: [
    { id: 'o1', resolvedAt: null, type: null, text: '  Corregir  ', editableFields: ['title'], document: { fileId: 'f1', documentName: 'Protocolo', version: 1 } },
    { id: 'o2', groupId: 'g2', resolvedAt: null, type: { id: 't1' }, text: 'Corregir\n\nDOCUMENTO A AGREGAR: ANEXO', requiresNewDocument: true },
  ] })
  const pending = pendingObservations(source)
  const groups = pendingObservationGroups(source)
  assert.deepEqual(groups, [
    { ...pending[0], memberIds: ['o1'], members: [{ id: 'o1', text: pending[0].text }], grouped: false },
    { ...pending[1], text: 'Corregir', memberIds: ['o2'], members: [{ id: 'o2', text: pending[1].text }], grouped: false },
  ])
  assert.deepEqual(groups[1].link, { mode: 'NEW', fileId: '', documentName: 'ANEXO' })
})

test('pendingObservationGroups mezcla sueltas y grupos en orden y excluye resueltas e id null', () => {
  const children = groupedReview().observations
  const source = review({ observations: [
    { id: 'loose', resolvedAt: null, type: null, text: 'Suelta' },
    children[0],
    { id: 'resolved', groupId: 'g1', resolvedAt: '2026-12-01', type: null, text: 'Resuelta' },
    { id: null, groupId: 'g1', resolvedAt: null, type: null, text: 'Sin id' },
    { id: 'other', resolvedAt: null, type: null, text: 'Otra' },
    ...children.slice(1),
    { id: 'resolved-only', groupId: 'g2', resolvedAt: '2026-12-01', type: null, text: 'Resuelta' },
  ] })
  const pending = pendingObservationGroups(source)
  assert.deepEqual(pending.map(({ memberIds, grouped, text }) => ({ memberIds, grouped, text })), [
    { memberIds: ['loose'], grouped: false, text: 'Suelta' },
    { memberIds: ['o1', 'o2', 'o3'], grouped: true, text: 'Corregir' },
    { memberIds: ['other'], grouped: false, text: 'Otra' },
  ])
})

test('changedObservationGroups ignora cambios de espacios, vínculos y campos en grupos', () => {
  const initial = pendingObservationGroups(groupedReview())
  assert.deepEqual(changedObservationGroups(initial, structuredClone(initial)), [])
  assert.deepEqual(changedObservationGroups(initial, initial.map((group) => ({
    ...group, text: '  Corregir  ', link: { mode: 'EXISTING', fileId: 'f2' }, editableFields: ['studyDesign'],
  }))), [])
})

test('changedObservationGroups cambia el tipo por hija conservando sufijos y omitiendo vínculos y campos', () => {
  const source = groupedReview()
  const initial = pendingObservationGroups(source)
  const current = initial.map((group) => ({ ...group, typeId: 'nuevo', link: { mode: 'NEW', fileId: '' }, editableFields: [] }))
  assert.deepEqual(changedObservationGroups(initial, current), source.observations.map(({ id, text }) => ({
    id, typeId: 'nuevo', text,
  })))
})

test('changedObservationGroups cambia el texto base y toma los sufijos de las hijas originales', () => {
  const initial = pendingObservationGroups(groupedReview())
  const current = initial.map((group) => ({ ...group, text: '  Nueva descripción  ', members: [] }))
  assert.deepEqual(changedObservationGroups(initial, current), [
    { id: 'o1', typeId: 't1', text: 'Nueva descripción' },
    { id: 'o2', typeId: 't1', text: 'Nueva descripción\n\nDOCUMENTO A AGREGAR: CONSENTIMIENTO' },
    { id: 'o3', typeId: 't1', text: 'Nueva descripción\n\nDOCUMENTO A AGREGAR: ANEXO' },
  ])
})

test('changedObservationGroups mantiene el diff de vínculos y omite campos para sueltas en una mezcla', () => {
  const source = groupedReview()
  source.observations.splice(1, 0, { id: 'loose', resolvedAt: null, type: null, text: 'Suelta' })
  const initial = pendingObservationGroups(source)
  const current = initial.map((group) => group.grouped ? group : {
    ...group, link: { mode: 'EXISTING', fileId: 'f1' }, editableFields: ['title'],
  })
  assert.deepEqual(changedObservationGroups(initial, current), [
    { id: 'loose', typeId: '', text: 'Suelta', fileId: 'f1', requiresNewDocument: false },
  ])
})

test('canEditReview permite a SUPERADMIN y ADMIN en staff', () => {
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user({ role: 'SUPERADMIN' }), review()), true)
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user({ role: 'ADMIN', roles: [] }), review()), true)
})

test('canEditReview permite editar sin informe con observaciones resueltas y pendientes', () => {
  const source = review({ report: null, observations: [
    { id: 'resolved', resolvedAt: '2026-12-01', type: null, text: 'Resuelta' },
    { id: 'pending', resolvedAt: null, type: null, text: 'Pendiente' },
  ] })
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user(), source), true)
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user({ role: 'ADMIN' }), source), true)
  assert.equal(canEditReview('staff', 'CIEI_OBSERVED', user({ role: 'CIEI' }), review({ committee: 'CIEI' })), true)
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user(), review({ observations: [] })), false)
})

test('validateEditNote exige un motivo de 1 a 500 caracteres tras trim', () => {
  for (const note of ['', '   ', '\n\t', undefined, null]) {
    assert.equal(validateEditNote(note), 'Indica el motivo del cambio.')
  }
  assert.equal(validateEditNote('a'), null)
  assert.equal(validateEditNote('  a  '), null)
  assert.equal(validateEditNote('a'.repeat(500)), null)
  assert.equal(validateEditNote(`  ${'a'.repeat(500)}  `), null)
  assert.equal(validateEditNote('a'.repeat(501)), 'El motivo no puede superar los 500 caracteres.')
})

test('canEditReview permite al comité autor por role y por roles', () => {
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user({ role: 'CIC' }), review()), true)
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user({ role: 'ADMIN', roles: ['CIC'] }), review()), true)
})

test('canEditReview permite role null cuando roles incluye el comité autor', () => {
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user({ role: null, roles: ['CIC'] }), review()), true)
})

test('canEditReview rechaza comité ajeno, scope mine y user null', () => {
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user({ role: 'CIEI' }), review()), false)
  assert.equal(canEditReview('mine', 'CIC_OBSERVED', user({ role: 'CIC' }), review()), false)
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', null, review()), false)
})

test('canEditReview rechaza protocolo finalizado y dictamen no observado', () => {
  assert.equal(canEditReview('staff', 'FINALIZED', user({ role: 'ADMIN' }), review()), false)
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user({ role: 'ADMIN' }), review({ outcome: 'APPROVED' })), false)
})

test('canEditReview rechaza sin observaciones pendientes o con id null', () => {
  const resolved = review({ observations: [{ id: 'o1', resolvedAt: '2026-02-01T00:00:00.000Z', type: null, text: 'A' }] })
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user({ role: 'ADMIN' }), resolved), false)
  const withoutId = review({ observations: [{ id: null, resolvedAt: null, type: null, text: 'A' }] })
  assert.equal(canEditReview('staff', 'CIC_OBSERVED', user({ role: 'ADMIN' }), withoutId), false)
})

test('pendingObservations excluye resueltas e id null y deja typeId vacío sin tipo', () => {
  const pending = pendingObservations(
    review({
      observations: [
        { id: 'o1', resolvedAt: null, type: { id: 't1', committee: 'CIC', name: 'Tipo', description: '' }, text: 'A' },
        { id: 'o2', resolvedAt: '2026-02-01T00:00:00.000Z', type: null, text: 'B' },
        { id: null, resolvedAt: null, type: null, text: 'C' },
        { id: 'o4', resolvedAt: null, type: null, text: 'D' },
      ],
    }),
  )
  assert.deepEqual(pending, [
    { id: 'o1', typeId: 't1', text: 'A', link: { mode: 'GENERAL', fileId: '' }, editableFields: [] },
    { id: 'o4', typeId: '', text: 'D', link: { mode: 'GENERAL', fileId: '' }, editableFields: [] },
  ])
})

test('pendingObservations precarga el vínculo desde document o requiresNewDocument', () => {
  const pending = pendingObservations(
    review({
      observations: [
        {
          id: 'o1',
          resolvedAt: null,
          type: null,
          text: 'A',
          requiresNewDocument: false,
          document: { fileId: 'f1', documentId: 'd1', kind: 'PROTOCOL', documentName: 'Protocolo', version: 2, superseded: false },
        },
        { id: 'o2', resolvedAt: null, type: null, text: 'B', requiresNewDocument: true, document: null },
        { id: 'o3', resolvedAt: null, type: null, text: 'C', requiresNewDocument: false, document: null },
      ],
    }),
  )
  assert.deepEqual(pending, [
    { id: 'o1', typeId: '', text: 'A', link: { mode: 'EXISTING', fileId: 'f1' }, editableFields: [] },
    { id: 'o2', typeId: '', text: 'B', link: { mode: 'NEW', fileId: '' }, editableFields: [] },
    { id: 'o3', typeId: '', text: 'C', link: { mode: 'GENERAL', fileId: '' }, editableFields: [] },
  ])
})

test('pendingObservations precarga el nombre del documento nuevo y cae al sufijo del texto', () => {
  const pending = pendingObservations(
    review({
      observations: [
        { id: 'o1', resolvedAt: null, type: null, text: 'A', requiresNewDocument: true, requestedDocumentName: 'ANEXO' },
        { id: 'o2', resolvedAt: null, type: null, text: 'B\n\nDOCUMENTO A AGREGAR: CONSENTIMIENTO', requiresNewDocument: true },
      ],
    }),
  )
  assert.deepEqual(pending.map((observation) => observation.link), [
    { mode: 'NEW', fileId: '', documentName: 'ANEXO' },
    { mode: 'NEW', fileId: '', documentName: 'CONSENTIMIENTO' },
  ])
})

test('pendingObservations ignora editableFields antiguos', () => {
  const pending = pendingObservations(
    review({
      observations: [
        { id: 'o1', resolvedAt: null, type: null, text: 'A', editableFields: ['title', 'informedConsent'] },
        { id: 'o2', resolvedAt: null, type: null, text: 'B' },
      ],
    }),
  )
  assert.deepEqual(pending.map((observation) => observation.editableFields), [
    [],
    [],
  ])
})

test('changedObservations devuelve vacío sin cambios', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir' }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: 'Corregir' }]), [])
})

test('changedObservations detecta solo cambio de tipo', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir' }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't2', text: 'Corregir' }]), [
    { id: 'o1', typeId: 't2', text: 'Corregir' },
  ])
})

test('changedObservations detecta solo cambio de texto y lo devuelve trimmeado', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir' }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: '  Cambiar redacción  ' }]), [
    { id: 'o1', typeId: 't1', text: 'Cambiar redacción' },
  ])
})

test('changedObservations ignora diferencias solo de espacios extremos', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir' }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: '  Corregir  ' }]), [])
})

test('changedObservations no envía campos de vínculo si el link no cambió', () => {
  const link = { mode: 'EXISTING', fileId: 'f1' }
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir', link }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: 'Cambiar', link }]), [
    { id: 'o1', typeId: 't1', text: 'Cambiar' },
  ])
})

test('changedObservations envía fileId null al quitar el vínculo existente', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir', link: { mode: 'EXISTING', fileId: 'f1' } }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: 'Corregir', link: { mode: 'GENERAL', fileId: '' } }]), [
    { id: 'o1', typeId: 't1', text: 'Corregir', fileId: null, requiresNewDocument: false },
  ])
})

test('changedObservations envía requiresNewDocument al pasar a documento nuevo', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir', link: { mode: 'GENERAL', fileId: '' } }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: 'Corregir', link: { mode: 'NEW', fileId: '' } }]), [
    { id: 'o1', typeId: 't1', text: 'Corregir', fileId: null, requiresNewDocument: true },
  ])
})

test('changedObservations envía requiresNewDocument y el nombre al renombrar el documento nuevo', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir', link: { mode: 'NEW', fileId: '', documentName: 'ANEXO' } }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: 'Corregir', link: { mode: 'NEW', fileId: '', documentName: 'ANEXO DOS' } }]), [
    { id: 'o1', typeId: 't1', text: 'Corregir', fileId: null, requiresNewDocument: true, requestedDocumentName: 'ANEXO DOS' },
  ])
})

test('changedObservations reenvía el nombre explícito al editar solo el texto de un documento nuevo', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir', link: { mode: 'NEW', fileId: '', documentName: 'AUTORIZACIÓN' } }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: 'Cambiar redacción', link: { mode: 'NEW', fileId: '', documentName: 'autorizacion' } }]), [
    { id: 'o1', typeId: 't1', text: 'Cambiar redacción', fileId: null, requiresNewDocument: true, requestedDocumentName: 'AUTORIZACION' },
  ])
})

test('changedObservations reenvía el vínculo nuevo aunque solo cambie el tipo', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir', link: { mode: 'NEW', fileId: '', documentName: 'ANEXO' } }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't2', text: 'Corregir', link: { mode: 'NEW', fileId: '', documentName: 'ANEXO' } }]), [
    { id: 'o1', typeId: 't2', text: 'Corregir', fileId: null, requiresNewDocument: true, requestedDocumentName: 'ANEXO' },
  ])
})

test('changedObservations compara el texto sin el sufijo legado en ambos lados', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir\n\nDOCUMENTO A AGREGAR: ANEXO', link: { mode: 'NEW', fileId: '', documentName: 'ANEXO' } }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: 'Corregir', link: { mode: 'NEW', fileId: '', documentName: 'ANEXO' } }]), [])
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: 'Corregir más', link: { mode: 'NEW', fileId: '', documentName: 'ANEXO' } }]), [
    { id: 'o1', typeId: 't1', text: 'Corregir más', fileId: null, requiresNewDocument: true, requestedDocumentName: 'ANEXO' },
  ])
})

test('las observaciones legadas sin requestedDocumentName conservan el nombre desde el sufijo', () => {
  const source = review({ observations: [
    { id: 'o1', resolvedAt: null, type: { id: 't1' }, text: 'Corregir\n\nDOCUMENTO A AGREGAR: ANEXO', requiresNewDocument: true },
  ] })
  const [group] = pendingObservationGroups(source)
  assert.equal(group.text, 'Corregir')
  assert.deepEqual(group.link, { mode: 'NEW', fileId: '', documentName: 'ANEXO' })
  assert.deepEqual(changedObservationGroups([group], [{ ...group, text: 'Corregir más' }]), [
    { id: 'o1', typeId: 't1', text: 'Corregir más', fileId: null, requiresNewDocument: true, requestedDocumentName: 'ANEXO' },
  ])
})

test('changedObservations detecta solo cambio de vínculo existente', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir', link: { mode: 'EXISTING', fileId: 'f1' } }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: 'Corregir', link: { mode: 'EXISTING', fileId: 'f2' } }]), [
    { id: 'o1', typeId: 't1', text: 'Corregir', fileId: 'f2', requiresNewDocument: false },
  ])
})


test('changedObservations compara editableFields como conjuntos: orden y duplicados no cuentan', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir', editableFields: ['title', 'studyDesign'] }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: 'Corregir', editableFields: ['studyDesign', 'title'] }]), [])
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: 'Corregir', editableFields: ['title', 'title', 'studyDesign'] }]), [])
})


test('changedObservations no incluye editableFields cuando no cambió', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir', editableFields: ['title'] }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: 'Cambiar', editableFields: ['title'] }]), [
    { id: 'o1', typeId: 't1', text: 'Cambiar' },
  ])
})

test('changedObservations considera undefined y [] el mismo conjunto vacío', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir' }]
  assert.deepEqual(changedObservations(initial, [{ id: 'o1', typeId: 't1', text: 'Corregir', editableFields: [] }]), [])
  const withEmpty = [{ id: 'o1', typeId: 't1', text: 'Corregir', editableFields: [] }]
  assert.deepEqual(changedObservations(withEmpty, [{ id: 'o1', typeId: 't1', text: 'Corregir' }]), [])
})

test('changedObservations sin observación original omite editableFields', () => {
  assert.deepEqual(changedObservations([], [{ id: 'o1', typeId: 't1', text: 'Corregir', editableFields: ['title'] }]), [
    { id: 'o1', typeId: 't1', text: 'Corregir' },
  ])
  assert.deepEqual(changedObservations([], [{ id: 'o1', typeId: 't1', text: 'Corregir', editableFields: [] }]), [
    { id: 'o1', typeId: 't1', text: 'Corregir' },
  ])
})

test('buildReviewUpdateRequestBody sin archivo devuelve el mismo payload', () => {
  const payload = { observations: [{ id: 'o1', typeId: 't1', text: 'Corregir' }], editNote: 'Aclarar la solicitud.' }
  const body = buildReviewUpdateRequestBody(payload, null)
  assert.equal(body, payload)
  assert.equal(body instanceof FormData, false)
  assert.equal(body.editNote, payload.editNote)
})

test('buildReviewUpdateRequestBody con archivo arma FormData sin committee ni outcome', () => {
  const file = new File(['informe'], 'informe.pdf', { type: 'application/pdf' })
  const observations = [{ id: 'o1', typeId: 't1', text: 'Corregir' }]
  const body = buildReviewUpdateRequestBody({ observations, editNote: 'Aclarar la solicitud.' }, file)
  assert.equal(body instanceof FormData, true)
  assert.deepEqual(JSON.parse(body.get('observations')), observations)
  assert.equal(body.get('file'), file)
  assert.equal(body.get('committee'), null)
  assert.equal(body.get('outcome'), null)
  assert.equal(body.get('editNote'), 'Aclarar la solicitud.')
})

test('buildReviewUpdateRequestBody conserva el motivo en JSON y multipart, incluso al reemplazar solo el informe', () => {
  const payload = { observations: [], editNote: 'Se aclara la solicitud del comité.' }
  assert.equal(buildReviewUpdateRequestBody(payload, null), payload)
  const file = new File(['informe'], 'informe.pdf')
  const body = buildReviewUpdateRequestBody(payload, file)
  assert.equal(body.get('editNote'), payload.editNote)
  assert.equal(body.get('observations'), '[]')
  assert.equal(body.get('file'), file)
})

test('buildReviewUpdateRequestBody serializa observaciones vacías como arreglo vacío', () => {
  const file = new File(['informe'], 'informe.pdf')
  const body = buildReviewUpdateRequestBody({ observations: [], editNote: 'Actualizar informe.' }, file)
  assert.equal(body.get('observations'), '[]')
  assert.deepEqual(JSON.parse(body.get('observations')), [])
})

import { initialReviewEditModel, editObservationDraft, reviewEditHasChanges, reviewEditStepError } from '../src/features/protocolos/components/review-wizard-edit-model.ts'

test('modelo del wizard de edición conserva grupos pendientes e ids sin compartir listas', () => {
  const source = groupedReview()
  source.observations.push({ id: 'resolved', resolvedAt: '2026-01-01', text: 'Resuelto' })
  const model = initialReviewEditModel(source)
  assert.deepEqual(model.observations, pendingObservationGroups(source))
  assert.equal(model.editNote, '')
  assert.equal(model.observations.length, 1)
  assert.deepEqual(model.observations[0].memberIds, ['o1', 'o2', 'o3'])
  model.observations[0].editableFields.push('studyDesign')
  assert.deepEqual(source.observations[0].editableFields, ['title'])
})

test('precarga documentos del grupo e ignora campos antiguos sin generar ids nuevos', () => {
  const source = groupedReview()
  source.observations[0].document = { fileId: 'old-file', documentName: 'Protocolo', version: 1 }
  source.observations[2].editableFields = ['studyDesign']
  const model = initialReviewEditModel(source)
  const draft = editObservationDraft(model.observations[0], source)
  assert.equal(draft.key, 'o1')
  assert.equal(draft.text, 'Corregir')
  assert.deepEqual(draft.fileIds, ['old-file'])
  assert.deepEqual(draft.requestedDocuments, ['CONSENTIMIENTO', 'ANEXO'])
  assert.deepEqual(draft.editableFields, [])
  assert.equal(reviewEditHasChanges(model.observations, structuredClone(model.observations), null), false)
})

test('cambios del wizard distinguen texto, vínculo e informe e ignoran campos antiguos', () => {
  const initial = initialReviewEditModel(review()).observations
  const current = structuredClone(initial)
  current[0].text = '  Corregir  '
  assert.equal(reviewEditHasChanges(initial, current, null), false)
  current[0].editableFields = ['title']
  assert.equal(reviewEditHasChanges(initial, current, null), false)
  assert.equal(reviewEditHasChanges(initial, initial, { name: 'informe.pdf' }), true)
  current[0].editableFields = []
  current[0].link = { mode: 'NEW', fileId: '' }
  assert.equal(reviewEditHasChanges(initial, current, null), true)
})

test('validez de pasos en edición: existentes, vínculo requerido y motivo obligatorio', () => {
  const observations = initialReviewEditModel(review()).observations
  assert.equal(reviewEditStepError('observations', observations, ''), null)
  assert.equal(reviewEditStepError('requests', observations, ''), null)
  assert.equal(reviewEditStepError('report', observations, ''), null)
  assert.equal(reviewEditStepError('summary', observations, ''), 'Indica el motivo del cambio.')
  assert.equal(reviewEditStepError('summary', observations, 'x'.repeat(501)), 'El motivo no puede superar los 500 caracteres.')
  assert.equal(reviewEditStepError('summary', observations, 'Corrección'), null)
  observations[0].link = { mode: 'EXISTING', fileId: '' }
  assert.equal(reviewEditStepError('requests', observations, ''), 'Selecciona el documento relacionado.')
  observations[0].typeId = ''
  assert.equal(reviewEditStepError('observations', observations, ''), 'Selecciona el tipo de observación.')
  assert.equal(reviewEditStepError('observations', [], ''), 'No hay observaciones pendientes.')
})

test('grupos emitidos solo validan sus campos editables y conservan sufijos al PATCH', () => {
  const source = groupedReview()
  const initial = initialReviewEditModel(source).observations
  const current = structuredClone(initial)
  current[0].text = 'Texto nuevo'
  assert.equal(reviewEditStepError('summary', current, 'Aclaración'), null)
  const changes = changedObservationGroups(initial, current)
  assert.deepEqual(changes.map((item) => item.id), ['o1', 'o2', 'o3'])
  assert.equal(changes[1].text, 'Texto nuevo\n\nDOCUMENTO A AGREGAR: CONSENTIMIENTO')
})

test('los campos antiguos no son cambios guardables ni se reenvian al editar el dictamen', () => {
  const initial = [{ id: 'o1', typeId: 't1', text: 'Corregir', editableFields: ['title'] }]
  assert.deepEqual(changedObservations(initial, [{ ...initial[0], editableFields: ['studyDesign'] }]), [])
  const updates = changedObservations(initial, [{ ...initial[0], text: 'Corregir documento', editableFields: ['studyDesign'] }])
  assert.equal(updates.length, 1)
  assert.equal('editableFields' in updates[0], false)
})
