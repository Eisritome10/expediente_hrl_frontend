import test from 'node:test'
import assert from 'node:assert/strict'
import { migrateProtocolDraftProgress } from '../src/features/protocolos/schemas/protocol-draft-migration.ts'

const migrate = (version, stepIndex, maxStepReached = stepIndex, missingResearchLine = false) =>
  migrateProtocolDraftProgress({ version, stepIndex, maxStepReached, missingResearchLine })

test('migra todos los pasos v2 a los seis pasos v3', () => {
  const expected = [0, 1, 2, 2, 3, 3, 4, 5]
  expected.forEach((index, oldIndex) => {
    assert.deepEqual(migrate(2, oldIndex), { stepIndex: index, maxStepReached: index })
  })
})

test('convierte v1 a v2 antes de migrar a los seis pasos v3', () => {
  const expected = [0, 1, 2, 2, 3, 4, 5]
  expected.forEach((index, oldIndex) => {
    assert.deepEqual(migrate(1, oldIndex), { stepIndex: index, maxStepReached: index })
  })
})

test('conserva el progreso v3 incluso cuando faltan líneas', () => {
  for (const index of [-3, 0, 1, 2, 3, 4, 5, 99]) {
    assert.deepEqual(migrate(3, index, 99, true), { stepIndex: index, maxStepReached: 99 })
  }
})

test('acota ambos índices antiguos antes de aplicar el mapa', () => {
  for (const version of [1, 2]) {
    assert.deepEqual(migrate(version, -3, 99), { stepIndex: 0, maxStepReached: 5 })
    assert.deepEqual(migrate(version, 99, -3), { stepIndex: 5, maxStepReached: 0 })
  }
})

test('vuelve a Expediente desde Equipo antiguo si faltan líneas sin bajar el máximo', () => {
  for (const version of [1, 2]) {
    assert.deepEqual(migrate(version, 2, 2, true), { stepIndex: 1, maxStepReached: 2 })
    assert.deepEqual(migrate(version, 2, 6, true), {
      stepIndex: 1,
      maxStepReached: version === 1 ? 5 : 4,
    })
  }
})

test('no retrocede otros pasos antiguos aunque falten líneas', () => {
  assert.deepEqual(migrate(2, 4, 7, true), { stepIndex: 3, maxStepReached: 5 })
  assert.deepEqual(migrate(2, 3, 3, true), { stepIndex: 2, maxStepReached: 2 })
})
