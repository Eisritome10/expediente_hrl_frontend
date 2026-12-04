import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ZOOM_DEFAULT,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
  clampZoom,
  formatZoom,
  zoomIn,
  zoomOut,
} from '../src/features/protocolos/components/viewer-zoom.ts'

test('las constantes del zoom mantienen el rango y el paso esperados', () => {
  assert.equal(ZOOM_MIN, 50)
  assert.equal(ZOOM_MAX, 300)
  assert.equal(ZOOM_STEP, 25)
  assert.equal(ZOOM_DEFAULT, 100)
})

test('zoomIn acerca en pasos de 25 y no supera el máximo', () => {
  assert.equal(zoomIn(100), 125)
  assert.equal(zoomIn(125), 150)
  assert.equal(zoomIn(275), 300)
  assert.equal(zoomIn(300), 300)
  assert.equal(zoomIn(290), 300)
})

test('zoomOut aleja en pasos de 25 y no baja del mínimo', () => {
  assert.equal(zoomOut(100), 75)
  assert.equal(zoomOut(75), 50)
  assert.equal(zoomOut(50), 50)
  assert.equal(zoomOut(10), 50)
})

test('clampZoom limita al rango y restablece valores no finitos', () => {
  assert.equal(clampZoom(75), 75)
  assert.equal(clampZoom(49), 50)
  assert.equal(clampZoom(301), 300)
  assert.equal(clampZoom(Number.NaN), ZOOM_DEFAULT)
  assert.equal(clampZoom(Number.POSITIVE_INFINITY), ZOOM_DEFAULT)
})

test('restablecer vuelve a 100% desde los extremos', () => {
  assert.equal(zoomOut(zoomIn(ZOOM_DEFAULT)), ZOOM_DEFAULT)
  assert.equal(zoomIn(zoomOut(ZOOM_DEFAULT)), ZOOM_DEFAULT)
  assert.equal(ZOOM_DEFAULT, 100)
})

test('formatZoom muestra el porcentaje con el formato Zoom N%', () => {
  assert.equal(formatZoom(100), 'Zoom 100%')
  assert.equal(formatZoom(125), 'Zoom 125%')
  assert.equal(formatZoom(50), 'Zoom 50%')
  assert.equal(formatZoom(300), 'Zoom 300%')
})
