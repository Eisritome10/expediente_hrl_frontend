import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_PROTOCOL_LIST_FILTERS,
  activeFilterChips,
  isFilterStateComplete,
  periodLabel,
  removeProtocolFilter,
  resolveReceptionRange,
} from '../src/features/protocolos/components/protocol-list-filters.ts'
import { matchesReportSearch } from '../src/features/protocolos/components/protocol-search.ts'

const filters = (overrides = {}) => ({ ...DEFAULT_PROTOCOL_LIST_FILTERS, ...overrides })
const now = new Date(2024, 1, 15, 12)

test('Todos no limita las fechas y el mes incluye febrero bisiesto', () => {
  assert.deepEqual(resolveReceptionRange(filters({ from: '2020-01-01', to: '2020-02-01' }), now), {})
  assert.deepEqual(resolveReceptionRange(filters({ period: 'month' }), now), {
    from: '2024-02-01', to: '2024-02-29',
  })
})

test('el trimestre usa el año y el trimestre UTC en los bordes de zona horaria', () => {
  for (const [date, from, to] of [
    ['2024-03-31T12:00:00-12:00', '2024-04-01', '2024-06-30'],
    ['2024-04-01T12:00:00+14:00', '2024-01-01', '2024-03-31'],
    ['2024-12-31T12:00:00-12:00', '2025-01-01', '2025-03-31'],
    ['2025-01-01T12:00:00+14:00', '2024-10-01', '2024-12-31'],
  ]) {
    assert.deepEqual(resolveReceptionRange(filters({ period: 'quarter' }), new Date(date)), { from, to })
  }
})

test('el año abarca enero a diciembre del año local', () => {
  assert.deepEqual(resolveReceptionRange(filters({ period: 'year' }), now), {
    from: '2024-01-01', to: '2024-12-31',
  })
})

test('el rango personalizado exige ambas fechas en orden y permite un solo día', () => {
  for (const [from, to, complete] of [
    ['2024-02-01', '2024-02-29', true],
    ['2024-02-15', '2024-02-15', true],
    ['', '', false],
    ['2024-02-01', '', false],
    ['', '2024-02-29', false],
    ['2024-02-29', '2024-02-01', false],
  ]) {
    const state = filters({ period: 'custom', from, to })
    assert.equal(isFilterStateComplete(state), complete)
    assert.deepEqual(resolveReceptionRange(state, now), complete ? { from, to } : {})
  }
})

test('los periodos predefinidos siempre están completos', () => {
  for (const period of ['all', 'month', 'quarter', 'year']) {
    assert.equal(isFilterStateComplete(filters({ period })), true)
    assert.equal(isFilterStateComplete(filters({ period, from: '2024-02-29', to: '2024-02-01' })), true)
  }
})

test('las etiquetas de periodos y sus chips usan el año recibido', () => {
  for (const [period, label] of [
    ['all', 'Todos'], ['month', 'Mes actual'], ['quarter', 'Trimestre actual'],
    ['year', 'Año 2024'], ['custom', 'Rango personalizado'],
  ]) {
    assert.equal(periodLabel(period, now), label)
    if (period !== 'all' && period !== 'custom') {
      assert.deepEqual(activeFilterChips(filters({ period }), now), [{ key: 'period', label }])
    }
  }
  const future = new Date(2031, 6, 15, 12)
  assert.equal(periodLabel('year', future), 'Año 2031')
  assert.deepEqual(activeFilterChips(filters({ period: 'year' }), future), [{ key: 'period', label: 'Año 2031' }])
})

test('los chips omiten valores por defecto y ordenan periodo, comité y estado', () => {
  assert.deepEqual(activeFilterChips(filters(), now), [])
  assert.deepEqual(activeFilterChips(filters({
    period: 'custom', from: '2024-02-01', to: '2024-02-29', committee: 'CIEI', stage: 'CLEAR',
  }), now), [
    { key: 'period', label: '01/02/2024 – 29/02/2024' },
    { key: 'committee', label: 'CIEI' },
    { key: 'stage', label: 'Sin observación' },
  ])
  for (const [stage, label] of [
    ['CREATED', 'Creado'], ['OBSERVED', 'Observado'], ['FINALIZED', 'Finalizado'],
  ]) {
    assert.deepEqual(activeFilterChips(filters({ stage }), now), [{ key: 'stage', label }])
  }
  assert.deepEqual(activeFilterChips(filters({ committee: 'CIC' }), now), [{ key: 'committee', label: 'CIC' }])
})

test('quitar filtros devuelve un estado nuevo sin mutar y limpia las fechas del periodo', () => {
  const original = {
    period: 'custom', from: '2024-02-01', to: '2024-02-29', committee: 'CIC', stage: 'OBSERVED',
  }
  const state = Object.freeze({ ...original })
  for (const [key, expected] of [
    ['period', { ...original, period: 'all', from: '', to: '' }],
    ['committee', { ...original, committee: '' }],
    ['stage', { ...original, stage: '' }],
  ]) {
    const result = removeProtocolFilter(state, key)
    assert.notEqual(result, state)
    assert.deepEqual(result, expected)
    assert.deepEqual(state, original)
  }
})

const protocol = {
  expedientNumber: '123/2024', title: 'Evaluación clínica regional', principalInvestigator: 'Ana Pérez',
}

test('la búsqueda requiere todos los términos repartidos entre los tres campos', () => {
  assert.equal(matchesReportSearch(protocol, '  Pérez\t123/2024\nclínica  '), true)
  assert.equal(matchesReportSearch(protocol, 'regional evaluación'), true)
  assert.equal(matchesReportSearch(protocol, 'Ana ausente'), false)
})

test('la búsqueda ignora mayúsculas pero distingue acentos', () => {
  assert.equal(matchesReportSearch(protocol, 'EVALUACIÓN PÉREZ'), true)
  assert.equal(matchesReportSearch(protocol, 'perez'), false)
  assert.equal(matchesReportSearch(protocol, 'evaluacion'), false)
  assert.equal(matchesReportSearch(protocol, 'clinica'), false)
})

test('una búsqueda vacía o de espacios coincide', () => {
  assert.equal(matchesReportSearch(protocol, ''), true)
  assert.equal(matchesReportSearch(protocol, ' \t\n '), true)
})
