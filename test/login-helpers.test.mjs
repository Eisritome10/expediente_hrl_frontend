import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      return nextResolve(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context)
    }
    if (specifier.startsWith('.') && context.parentURL?.endsWith('.ts')) {
      const url = new URL(`${specifier}.ts`, context.parentURL)
      if (existsSync(fileURLToPath(url))) return nextResolve(url.href, context)
    }
    return nextResolve(specifier, context)
  },
})

const {
  parseLoginCredentials,
  resolveLoginSubmitError,
  resolveAuthenticatedRedirect,
  resolvePostLoginRedirect,
} = await import('../src/pages/auth/login-helpers.ts')
const { ApiError } = await import('../src/types/common.ts')
const { FORCED_PASSWORD_CHANGE_PATH } = await import('../src/lib/role-home.ts')

test('parseLoginCredentials rechaza correo vacío o solo espacios', () => {
  assert.throws(() => parseLoginCredentials('', 'secreto'), {
    message: 'Ingresa tu correo electrónico.',
  })
  assert.throws(() => parseLoginCredentials('   ', 'secreto'), {
    message: 'Ingresa tu correo electrónico.',
  })
})

test('parseLoginCredentials rechaza correo con formato inválido', () => {
  assert.throws(() => parseLoginCredentials('usuario', 'secreto'), {
    message: 'Ingresa un correo válido.',
  })
  assert.throws(() => parseLoginCredentials('a@b', 'secreto'), {
    message: 'Ingresa un correo válido.',
  })
})

test('parseLoginCredentials rechaza contraseña vacía cuando el correo es válido', () => {
  assert.throws(() => parseLoginCredentials('usuario@hrl.gob.pe', ''), {
    message: 'Ingresa tu contraseña.',
  })
})

test('parseLoginCredentials normaliza trim en correo y preserva la contraseña intacta', () => {
  assert.deepEqual(parseLoginCredentials('  usuario@hrl.gob.pe  ', '  clave 123  '), {
    email: 'usuario@hrl.gob.pe',
    password: '  clave 123  ',
  })
})

test('resolveLoginSubmitError traduce códigos conocidos de ApiError', () => {
  assert.equal(
    resolveLoginSubmitError(new ApiError(401, { code: 'INVALID_CREDENTIALS', detail: 'Invalid' })),
    'Credenciales incorrectas. Verifica tu correo electrónico y tu contraseña.',
  )
  assert.equal(
    resolveLoginSubmitError(new ApiError(403, { code: 'USER_INACTIVE', detail: 'Inactive' })),
    'Tu cuenta está inactiva. Contacta al administrador del sistema.',
  )
})

test('resolveLoginSubmitError preserva ApiError genérico o de conexión y otros Error', () => {
  assert.equal(
    resolveLoginSubmitError(new ApiError(0, { detail: 'No se pudo conectar con el servidor.', status: 0 })),
    'No se pudo conectar con el servidor.',
  )
  assert.equal(
    resolveLoginSubmitError(new ApiError(500, { detail: 'Error inesperado en autenticación' })),
    'Error inesperado en autenticación',
  )
  assert.equal(
    resolveLoginSubmitError(new Error('Fallo local controlado')),
    'Fallo local controlado',
  )
})

test('resolveLoginSubmitError devuelve mensaje de conexión para errores desconocidos o vacíos', () => {
  assert.equal(
    resolveLoginSubmitError(new Error('')),
    'No se pudo conectar con el servidor. Intenta nuevamente.',
  )
  assert.equal(
    resolveLoginSubmitError('fallo'),
    'No se pudo conectar con el servidor. Intenta nuevamente.',
  )
  assert.equal(
    resolveLoginSubmitError(null),
    'No se pudo conectar con el servidor. Intenta nuevamente.',
  )
})

test('resolveAuthenticatedRedirect prioriza cambio obligatorio y resuelve inicio por rol', () => {
  assert.equal(
    resolveAuthenticatedRedirect({ role: 'SUPERADMIN', mustChangePassword: true }),
    FORCED_PASSWORD_CHANGE_PATH,
  )
  assert.equal(
    resolveAuthenticatedRedirect({ role: 'INVESTIGADOR', mustChangePassword: true }),
    FORCED_PASSWORD_CHANGE_PATH,
  )
  assert.equal(resolveAuthenticatedRedirect({ role: 'SUPERADMIN', mustChangePassword: false }), '/')
  assert.equal(resolveAuthenticatedRedirect({ role: 'ADMIN', mustChangePassword: false }), '/')
  assert.equal(resolveAuthenticatedRedirect({ role: 'CIC', mustChangePassword: false }), '/comite')
  assert.equal(resolveAuthenticatedRedirect({ role: 'CIEI', mustChangePassword: false }), '/comite')
  assert.equal(
    resolveAuthenticatedRedirect({ role: 'INVESTIGADOR', mustChangePassword: false }),
    '/mis-protocolos',
  )
  assert.equal(
    resolveAuthenticatedRedirect({ role: null, mustChangePassword: false }),
    '/mis-protocolos',
  )
})

test('resolvePostLoginRedirect respeta from solo en staff y prioriza cambio obligatorio', () => {
  assert.equal(
    resolvePostLoginRedirect({ role: 'SUPERADMIN', mustChangePassword: true }, '/protocolos/12'),
    FORCED_PASSWORD_CHANGE_PATH,
  )
  assert.equal(
    resolvePostLoginRedirect({ role: 'INVESTIGADOR', mustChangePassword: false }, '/protocolos/12'),
    '/mis-protocolos',
  )
  assert.equal(
    resolvePostLoginRedirect({ role: null, mustChangePassword: false }, '/protocolos/12'),
    '/mis-protocolos',
  )
  assert.equal(
    resolvePostLoginRedirect({ role: 'CIC', mustChangePassword: false }, '/protocolos/12'),
    '/comite',
  )
  assert.equal(
    resolvePostLoginRedirect({ role: 'CIEI', mustChangePassword: false }, '/protocolos/12'),
    '/comite',
  )
  assert.equal(
    resolvePostLoginRedirect({ role: 'SUPERADMIN', mustChangePassword: false }, '/protocolos/12'),
    '/protocolos/12',
  )
  assert.equal(
    resolvePostLoginRedirect({ role: 'ADMIN', mustChangePassword: false }, '/usuarios'),
    '/usuarios',
  )
  assert.equal(
    resolvePostLoginRedirect({ role: 'SUPERADMIN', mustChangePassword: false }),
    '/',
  )
  assert.equal(
    resolvePostLoginRedirect({ role: 'ADMIN', mustChangePassword: false }),
    '/',
  )
})
