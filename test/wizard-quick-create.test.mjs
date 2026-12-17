import test from 'node:test'
import assert from 'node:assert/strict'
import {
  appendUniqueSelection,
  applyCreatedResearcherSelection,
  mergeCreatedOptions,
} from '../src/features/protocolos/components/wizard-quick-create.ts'

test('appendUniqueSelection agrega el ID nuevo sin duplicar ni mutar el arreglo original', () => {
  const original = ['a', 'b']
  assert.deepEqual(appendUniqueSelection(original, 'c'), ['a', 'b', 'c'])
  assert.deepEqual(appendUniqueSelection(original, 'b'), ['a', 'b'])
  assert.deepEqual(appendUniqueSelection(original, ''), ['a', 'b'])
  assert.deepEqual(original, ['a', 'b'])
})

test('mergeCreatedOptions incluye elementos recién creados solo si aún no están en el catálogo', () => {
  const catalog = [{ id: '1', label: 'Uno' }, { id: '2', label: 'Dos' }]
  const created = [{ id: '2', label: 'Dos caché' }, { id: '3', label: 'Tres' }]
  assert.deepEqual(mergeCreatedOptions(catalog, created), [
    { id: '1', label: 'Uno' },
    { id: '2', label: 'Dos' },
    { id: '3', label: 'Tres' },
  ])
})

test('applyCreatedResearcherSelection asigna el rol correcto respetando exclusiones entre principal, coinvestigador y asesor', () => {
  const base = {
    principalInvestigatorId: 'p1',
    coinvestigatorIds: ['c1'],
    advisorIds: ['a1'],
  }

  assert.deepEqual(applyCreatedResearcherSelection('principal', 'r-new', base), {
    principalInvestigatorId: 'r-new',
  })

  assert.deepEqual(applyCreatedResearcherSelection('coinvestigator', 'r-new', base), {
    coinvestigatorIds: ['c1', 'r-new'],
  })

  assert.deepEqual(applyCreatedResearcherSelection('advisor', 'r-new', base), {
    advisorIds: ['a1', 'r-new'],
  })

  assert.deepEqual(applyCreatedResearcherSelection('principal', null, base), {})
  assert.deepEqual(applyCreatedResearcherSelection('advisor', 'c1', base), {})
  assert.deepEqual(applyCreatedResearcherSelection('principal', 'c1', base), {
    principalInvestigatorId: 'c1',
    coinvestigatorIds: [],
  })
})
