import test from 'node:test'
import assert from 'node:assert/strict'
import { LIST_PAGE_SIZE, takeBatches, toSearchParam, getNextListPage, uniqueById } from '../src/lib/infinite-list.ts'
import { usesListLayout } from '../src/lib/navigation.ts'

test('las listas usan lotes de veinte registros', () => {
  assert.equal(LIST_PAGE_SIZE, 20)
})

test('los lotes de cliente muestran veinte elementos más cada vez y se detienen al final', () => {
  const items = Object.freeze(Array.from({ length: 45 }, (_, id) => Object.freeze({ id })))
  assert.deepEqual(takeBatches([], 1), [])
  assert.deepEqual(takeBatches(items, 0), [])
  assert.deepEqual(takeBatches(items, -1), [])
  assert.deepEqual(takeBatches(items, 1), items.slice(0, 20))
  assert.deepEqual(takeBatches(items, 2), items.slice(0, 40))
  assert.deepEqual(takeBatches(items, 3), items)
  assert.deepEqual(takeBatches(items, 10), items)
  assert.deepEqual(takeBatches(items.slice(0, 20), 1), items.slice(0, 20))
  assert.equal(takeBatches(items, 1)[0], items[0])
  assert.equal(items.length, 45)
})

test('la búsqueda recorta espacios y limita a 150 caracteres sin cambiar los términos', () => {
  assert.equal(toSearchParam(''), undefined)
  assert.equal(toSearchParam(' \t\n '), undefined)
  assert.equal(toSearchParam('  Evaluación  Pérez\tHRL  '), 'Evaluación  Pérez\tHRL')
  assert.equal(toSearchParam(`  ${'a'.repeat(151)}  `), 'a'.repeat(150))
  assert.equal(toSearchParam('a'.repeat(150)), 'a'.repeat(150))
})

test('la página siguiente depende de los metadatos y se detiene ante una página vacía', () => {
  for (const [length, page, limit, total, expected] of [
    [20, 1, 20, 41, 2],
    [20, 2, 20, 41, 3],
    [1, 3, 20, 41, undefined],
    [20, 1, 20, 20, undefined],
    [0, 1, 20, 100, undefined],
    [0, 1, 20, 0, undefined],
    [1, 1, 20, 41, 2],
    [5, 2, 5, 11, 3],
    [20, 2, 20, 30, undefined],
  ]) {
    assert.equal(getNextListPage({ data: Array.from({ length }), meta: { page, limit, total } }), expected)
  }
})

test('las páginas se unen en orden conservando la primera aparición de cada id sin mutar', () => {
  const first = Object.freeze({ id: 'a', name: 'original' })
  const second = Object.freeze({ id: 'b', name: 'segundo' })
  const third = Object.freeze({ id: 'c', name: 'tercero' })
  const pages = [
    Object.freeze({ data: Object.freeze([first, second, first]) }),
    Object.freeze({ data: Object.freeze([]) }),
    Object.freeze({ data: Object.freeze([{ id: 'a', name: 'duplicado' }, third, second]) }),
  ]
  assert.deepEqual(uniqueById([]), [])
  assert.deepEqual(uniqueById([{ data: [] }]), [])
  const items = uniqueById(Object.freeze(pages))
  assert.deepEqual(items, [first, second, third])
  assert.equal(items[0], first)
  assert.equal(pages[0].data.length, 3)
  assert.equal(pages[2].data.length, 3)
})

test('el layout de listas cubre los catálogos, Protocolos y las rutas de instituciones con buscador', () => {
  for (const pathname of [
    '/protocolos', '/instituciones', '/instituciones/nueva', '/instituciones/123/editar',
    '/usuarios', '/destinos', '/modalidades', '/convenios', '/tipos-observacion',
    '/tipos-revision', '/lineas-investigacion', '/comite/tipos-observacion',
  ]) {
    assert.equal(usesListLayout(pathname), true, pathname)
  }
})

test('el layout habitual se conserva en detalles y otras vistas', () => {
  for (const pathname of [
    '/', '/ajustes', '/protocolos/nuevo', '/protocolos/123', '/protocolos/123/editar',
    '/comite', '/comite/protocolos', '/comite/123', '/mis-protocolos', '/mis-constancias',
    '/instituciones/123', '/instituciones/123/editar/extra', '/usuarios/123',
    '/destinos-extra', '/comite/tipos-observacion/123',
  ]) {
    assert.equal(usesListLayout(pathname), false, pathname)
  }
})
