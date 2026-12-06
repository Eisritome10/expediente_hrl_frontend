import test from 'node:test'
import assert from 'node:assert/strict'
import { allowedCommittees, canEditObservationType, canDeleteObservationType, lockedCommittees, mergeCommittees, isReservedObservationTypeName, normalizeCommittees } from '../src/pages/observation-types/observation-type-access.ts'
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

test('eliminar exige acceso a todos los comités del tipo', () => {
  for (const committees of [['CIC'], ['CIEI'], ['CIC', 'CIEI']]) {
    const type = { name: 'Formato', committees }
    assert.equal(canDeleteObservationType(['SUPERADMIN'], type), true)
    assert.equal(canDeleteObservationType(['CIC', 'CIEI'], type), true)
    assert.equal(canDeleteObservationType(['CIC'], type), committees.every((item) => item === 'CIC'))
    assert.equal(canDeleteObservationType(['CIEI'], type), committees.every((item) => item === 'CIEI'))
    assert.equal(canDeleteObservationType(['ADMIN'], type), false)
    assert.equal(canDeleteObservationType([], type), false)
  }
  assert.equal(canDeleteObservationType(['SUPERADMIN'], { name: 'Formato', committees: [] }), false)
})

test('Otro es reservado e inmutable incluso para SUPERADMIN', () => {
  for (const name of ['otro', 'OTRO', 'Otro', ' oTrO ']) {
    assert.equal(isReservedObservationTypeName(name), true)
    for (const roles of [['SUPERADMIN'], ['CIC', 'CIEI'], ['CIC']]) {
      assert.equal(canDeleteObservationType(roles, { name, committees: ['CIC', 'CIEI'] }), false)
      assert.equal(canEditObservationType(roles, { name, committees: ['CIC', 'CIEI'] }), false)
    }
  }
  for (const name of ['', 'Otros', 'Otro formato']) assert.equal(isReservedObservationTypeName(name), false)
})

test('editar exige acceso a al menos un comité del tipo', () => {
  for (const committees of [['CIC'], ['CIEI'], ['CIC', 'CIEI']]) {
    const type = { name: 'Formato', committees }
    for (const roles of [['SUPERADMIN'], ['CIC', 'CIEI'], ['CIC'], ['CIEI'], ['ADMIN'], []]) {
      const expected = roles.includes('SUPERADMIN') || committees.some((committee) => roles.includes(committee))
      assert.equal(canEditObservationType(roles, type), expected)
    }
  }
  assert.equal(canEditObservationType(['SUPERADMIN'], { name: 'Formato', committees: [] }), false)
})

test('comités bloqueados y mezcla conservan solo la pertenencia original sin acceso', () => {
  const current = Object.freeze(['CIEI', 'CIC', 'CIEI'])
  const selected = Object.freeze(['CIC', 'CIC'])
  assert.deepEqual(lockedCommittees(['CIC'], { committees: current }), ['CIEI'])
  assert.deepEqual(lockedCommittees(['CIEI'], { committees: current }), ['CIC'])
  assert.deepEqual(lockedCommittees(['SUPERADMIN'], { committees: current }), [])
  assert.deepEqual(mergeCommittees(['CIC'], current, selected), ['CIC', 'CIEI'])
  assert.deepEqual(mergeCommittees(['CIC'], current, []), ['CIEI'])
  assert.deepEqual(mergeCommittees(['CIEI'], current, []), ['CIC'])
  assert.deepEqual(mergeCommittees(['CIC'], ['CIC'], ['CIEI', 'CIC']), ['CIC'])
  assert.deepEqual(mergeCommittees(['CIEI'], ['CIEI'], ['CIC', 'CIEI']), ['CIEI'])
  assert.deepEqual(mergeCommittees(['SUPERADMIN'], current, ['CIEI']), ['CIEI'])
  assert.deepEqual(mergeCommittees(['SUPERADMIN'], [], current), ['CIC', 'CIEI'])
  assert.deepEqual(current, ['CIEI', 'CIC', 'CIEI'])
  assert.deepEqual(selected, ['CIC', 'CIC'])
})

test('la mezcla exige al menos un comité en el resultado', () => {
  for (const [roles, current, selected] of [
    [['SUPERADMIN'], ['CIC', 'CIEI'], []],
    [['CIC'], ['CIC'], []],
    [['CIEI'], [], ['CIC']],
    [[], [], ['CIC', 'CIEI']],
  ]) {
    assert.throws(() => mergeCommittees(roles, current, selected), /Selecciona al menos un comité\./)
  }
})
