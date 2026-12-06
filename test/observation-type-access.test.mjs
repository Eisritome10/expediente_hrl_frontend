import test from 'node:test'
import assert from 'node:assert/strict'
import { allowedCommittees, canManageObservationType, isReservedObservationTypeName, normalizeCommittees } from '../src/pages/observation-types/observation-type-access.ts'
import { ApiError } from '../src/types/common.ts'

test('errores del catálogo se presentan en español incluso sin detalle', () => {
  for (const [code, message] of [
    ['OBSERVATION_TYPE_COMMITTEE_FORBIDDEN', 'Solo puedes gestionar tipos de observación si tienes acceso a todos sus comités.'],
    ['OBSERVATION_TYPE_NAME_ALREADY_EXISTS', 'Ya existe un tipo de observación con ese nombre.'],
    ['OBSERVATION_TYPE_RESERVED_NAME', 'El nombre «Otro» está reservado.'],
    ['OBSERVATION_TYPE_SHARED_IMMUTABLE', 'El tipo «Otro» no se puede editar ni eliminar.'],
    ['OBSERVATION_TYPE_IN_USE', 'No se puede eliminar el tipo porque está en uso.'],
    ['OBSERVATION_TYPE_NOT_FOUND', 'El tipo de observación ya no existe. Actualiza la lista.'],
  ]) {
    assert.equal(new ApiError(403, { code, detail: 'Backend detail' }).message, message)
    assert.equal(new ApiError(403, { code }).message, message)
  }
})

test('comités permitidos por roles, en orden canónico', () => {
  assert.deepEqual(allowedCommittees(['SUPERADMIN']), ['CIC', 'CIEI'])
  assert.deepEqual(allowedCommittees(['CIEI', 'CIC', 'CIC']), ['CIC', 'CIEI'])
  assert.deepEqual(allowedCommittees(['ADMIN', 'CIC']), ['CIC'])
  assert.deepEqual(allowedCommittees(['CIEI']), ['CIEI'])
  for (const roles of [[], ['ADMIN'], ['INVESTIGADOR']]) assert.deepEqual(allowedCommittees(roles), [])
})

test('normaliza sin mutar, elimina duplicados y ordena CIC antes de CIEI', () => {
  const input = Object.freeze(['CIEI', 'CIC', 'CIEI'])
  assert.deepEqual(normalizeCommittees(input), ['CIC', 'CIEI'])
  assert.deepEqual(input, ['CIEI', 'CIC', 'CIEI'])
  assert.deepEqual(normalizeCommittees([]), [])
})

test('gestionar exige acceso a todos los comités del tipo', () => {
  for (const committees of [['CIC'], ['CIEI'], ['CIC', 'CIEI']]) {
    const type = { name: 'Formato', committees }
    assert.equal(canManageObservationType(['SUPERADMIN'], type), true)
    assert.equal(canManageObservationType(['CIC', 'CIEI'], type), true)
    assert.equal(canManageObservationType(['CIC'], type), committees.every((item) => item === 'CIC'))
    assert.equal(canManageObservationType(['CIEI'], type), committees.every((item) => item === 'CIEI'))
    assert.equal(canManageObservationType(['ADMIN'], type), false)
    assert.equal(canManageObservationType([], type), false)
  }
  assert.equal(canManageObservationType(['SUPERADMIN'], { name: 'Formato', committees: [] }), false)
})

test('Otro es reservado e inmutable incluso para SUPERADMIN', () => {
  for (const name of ['otro', 'OTRO', 'Otro', ' oTrO ']) {
    assert.equal(isReservedObservationTypeName(name), true)
    for (const roles of [['SUPERADMIN'], ['CIC', 'CIEI'], ['CIC']]) {
      assert.equal(canManageObservationType(roles, { name, committees: ['CIC', 'CIEI'] }), false)
    }
  }
  for (const name of ['', 'Otros', 'Otro formato']) assert.equal(isReservedObservationTypeName(name), false)
})
