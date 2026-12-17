import test from 'node:test'
import assert from 'node:assert/strict'
import { buildProtocolListQuery, canIncludeReviewed } from '../src/features/protocolos/components/protocol-list-query.ts'

const filters = Object.freeze({ period: 'all', from: '', to: '', committee: '', stage: '' })
const options = { search: '', range: {}, roles: ['CIC'] }
const defaultQuery = {
  search: undefined,
  committee: undefined,
  stage: undefined,
  receptionDateFrom: undefined,
  receptionDateTo: undefined,
}

test('sin interruptor o apagado conserva exactamente la query anterior', () => {
  for (const roles of [['CIC'], ['CIEI'], ['ADMIN'], ['SUPERADMIN'], ['INVESTIGADOR'], []]) {
    for (const includeReviewed of [undefined, false]) {
      const query = buildProtocolListQuery(filters, { ...options, roles, includeReviewed })
      assert.deepEqual(query, defaultQuery)
      assert.equal(Object.hasOwn(query, 'includeReviewed'), false)
    }
  }
})

test('solo CIC y CIEI pueden incluir revisados, también entre varios roles', () => {
  for (const roles of [['CIC'], ['CIEI'], ['ADMIN', 'CIC'], [null, 'CIEI'], [undefined, 'CIC']]) {
    assert.equal(canIncludeReviewed(roles), true)
    assert.deepEqual(buildProtocolListQuery(filters, { ...options, roles, includeReviewed: true }), {
      ...defaultQuery, includeReviewed: true,
    })
  }
})

test('ignora el interruptor activo para roles sin comité y sesiones sin rol', () => {
  for (const roles of [['ADMIN'], ['SUPERADMIN'], ['INVESTIGADOR'], ['ADMIN', 'SUPERADMIN'], [], [null, undefined]]) {
    assert.equal(canIncludeReviewed(roles), false)
    const query = buildProtocolListQuery(filters, { ...options, roles, includeReviewed: true })
    assert.deepEqual(query, defaultQuery)
    assert.equal(query.includeReviewed, undefined)
  }
})

test('conserva búsqueda, comité, estado y fechas al activar y desactivar revisados', () => {
  const state = Object.freeze({ ...filters, committee: 'CIEI', stage: 'OBSERVED' })
  const range = Object.freeze({ from: '2026-12-01', to: '2026-12-05' })
  const expected = {
    search: '123/2026', committee: 'CIEI', stage: 'OBSERVED',
    receptionDateFrom: range.from, receptionDateTo: range.to,
  }
  for (const includeReviewed of [false, true]) {
    assert.deepEqual(buildProtocolListQuery(state, { ...options, search: '123/2026', range, includeReviewed }), {
      ...expected, ...(includeReviewed ? { includeReviewed: true } : {}),
    })
  }
})
