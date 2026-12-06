import test from 'node:test'
import assert from 'node:assert/strict'
import { formatNotificationMeta, getNotificationDisplay } from '../src/lib/notification-display.ts'

const correction = { type: 'CORRECTION_SUBMITTED', resourceId: 'protocolo-1' }

test('CIC y CIEI abren el detalle del comité', () => {
  for (const role of ['CIC', 'CIEI']) {
    for (const mode of ['committee', 'admin', 'researcher']) {
      assert.deepEqual(getNotificationDisplay(correction, { mode, roles: [role] }), {
        kind: 'correction', label: 'Subsanación recibida', href: '/comite/protocolo-1',
      })
    }
  }
})

test('SUPERADMIN en modo admin abre el detalle personal incluso con roles de comité', () => {
  for (const roles of [['SUPERADMIN'], ['SUPERADMIN', 'CIC'], ['CIEI', 'SUPERADMIN']]) {
    assert.deepEqual(getNotificationDisplay(correction, { mode: 'admin', roles }), {
      kind: 'correction', label: 'Subsanación recibida', href: '/protocolos/protocolo-1',
    })
  }
})

test('el modo comité dirige al comité incluso para SUPERADMIN', () => {
  assert.equal(getNotificationDisplay(correction, { mode: 'committee', roles: ['SUPERADMIN'] }).href, '/comite/protocolo-1')
})

test('sin id no hay enlace, tanto para comité como para SUPERADMIN', () => {
  for (const resourceId of [undefined, null, '']) {
    for (const ctx of [{ mode: 'committee', roles: ['CIC'] }, { mode: 'admin', roles: ['SUPERADMIN'] }]) {
      assert.deepEqual(getNotificationDisplay({ ...correction, resourceId }, ctx), {
        kind: 'correction', label: 'Subsanación recibida', href: null,
      })
    }
  }
})

test('sin modo o rol habilitado no hay enlace', () => {
  for (const ctx of [{ mode: 'admin', roles: ['ADMIN'] }, { mode: 'researcher', roles: ['INVESTIGADOR'] }]) {
    assert.equal(getNotificationDisplay(correction, ctx).href, null)
  }
})

test('los certificados por vencer conservan su presentación sin enlace', () => {
  assert.deepEqual(getNotificationDisplay({ type: 'CERTIFICATE_EXPIRING', resourceId: '1' }, { mode: 'committee', roles: ['CIC'] }), {
    kind: 'expiring', label: 'Certificado por vencer', href: null,
  })
})

test('un tipo desconocido tiene respaldo sin lanzar', () => {
  assert.deepEqual(getNotificationDisplay({ type: 'FUTURE_TYPE', resourceId: '1' }, { mode: 'admin', roles: ['SUPERADMIN'] }), {
    kind: 'generic', label: 'Aviso', href: null,
  })
})

test('codifica los caracteres especiales del id en ambas rutas', () => {
  const notification = { ...correction, resourceId: 'exp/ñ ?#%' }
  const encoded = 'exp%2F%C3%B1%20%3F%23%25'
  assert.equal(getNotificationDisplay(notification, { mode: 'committee', roles: ['CIEI'] }).href, `/comite/${encoded}`)
  assert.equal(getNotificationDisplay(notification, { mode: 'admin', roles: ['SUPERADMIN'] }).href, `/protocolos/${encoded}`)
})

test('formatNotificationMeta conserva las fechas relativas en español', (t) => {
  t.mock.method(Date, 'now', () => Date.parse('2026-12-05T12:00:00Z'))
  assert.equal(formatNotificationMeta('2026-12-05T10:00:00Z'), 'hace 2 horas')
})
