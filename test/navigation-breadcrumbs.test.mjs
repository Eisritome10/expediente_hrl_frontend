import test from 'node:test'
import assert from 'node:assert/strict'
import { PROTOCOL_DETAIL_TAB_LABELS, buildProtocolDetailBreadcrumbs } from '../src/lib/navigation.ts'

test('el detalle de staff muestra Protocolo > N° 12401/2026 > Información', () => {
  const crumbs = buildProtocolDetailBreadcrumbs({
    baseLabel: 'Protocolo',
    baseTo: '/protocolos',
    expedientNumber: '12401/2026',
    sectionLabel: PROTOCOL_DETAIL_TAB_LABELS.information,
  })
  assert.deepEqual(crumbs, [
    { label: 'Protocolo', to: '/protocolos' },
    { label: 'N° 12401/2026' },
    { label: 'Información' },
  ])
  assert.equal(crumbs[0].to, '/protocolos')
  assert.equal(crumbs[1].to, undefined)
  assert.equal(crumbs[2].to, undefined)
})

test('la pestaña activa cambia la última miga', () => {
  const base = { baseLabel: 'Protocolo', baseTo: '/protocolos', expedientNumber: '12401/2026' }
  assert.equal(buildProtocolDetailBreadcrumbs({ ...base, sectionLabel: PROTOCOL_DETAIL_TAB_LABELS.observations }).at(-1).label, 'Observaciones')
  assert.equal(buildProtocolDetailBreadcrumbs({ ...base, sectionLabel: PROTOCOL_DETAIL_TAB_LABELS.history }).at(-1).label, 'Historial')
})

test('el comité enlaza de vuelta a su listado de protocolos', () => {
  const crumbs = buildProtocolDetailBreadcrumbs({
    baseLabel: 'Protocolos del comité',
    baseTo: '/comite/protocolos',
    expedientNumber: '98/2025',
    sectionLabel: PROTOCOL_DETAIL_TAB_LABELS.information,
  })
  assert.deepEqual(crumbs[0], { label: 'Protocolos del comité', to: '/comite/protocolos' })
  assert.equal(crumbs[1].label, 'N° 98/2025')
})

test('el modo investigador usa «Mis protocolos»', () => {
  const crumbs = buildProtocolDetailBreadcrumbs({
    baseLabel: 'Mis protocolos',
    baseTo: '/mis-protocolos',
    expedientNumber: '12401/2026',
    sectionLabel: PROTOCOL_DETAIL_TAB_LABELS.information,
  })
  assert.deepEqual(crumbs, [
    { label: 'Mis protocolos', to: '/mis-protocolos' },
    { label: 'N° 12401/2026' },
    { label: 'Información' },
  ])
})

test('sin sección conocida la miga final es «Información»', () => {
  const crumbs = buildProtocolDetailBreadcrumbs({
    baseLabel: 'Protocolo',
    baseTo: '/protocolos',
    expedientNumber: '12401/2026',
    sectionLabel: '   ',
  })
  assert.equal(crumbs.at(-1).label, 'Información')
})
