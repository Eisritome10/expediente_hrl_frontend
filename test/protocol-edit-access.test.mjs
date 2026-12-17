import test from 'node:test'
import assert from 'node:assert/strict'
import { canEditProtocol, protocolEditBlock } from '../src/features/protocolos/components/protocol-edit-access.ts'

const STAFF = ['SUPERADMIN', 'ADMIN']
const COMMITTEES = [null, 'CIC', 'CIEI']
const STATUSES = ['CREATED', 'CIC_OBSERVED', 'CIC_CORRECTED', 'CIEI_OBSERVED', 'CIEI_CORRECTED', 'FINALIZED']

test('FINALIZED queda bloqueado para todos los roles y comités', () => {
  for (const role of ['SUPERADMIN', 'ADMIN', 'CIC', 'CIEI', 'INVESTIGADOR']) {
    for (const currentCommittee of COMMITTEES) {
      assert.equal(protocolEditBlock([role], 'FINALIZED', currentCommittee), 'FINALIZED')
      assert.equal(canEditProtocol([role], 'FINALIZED', currentCommittee), false)
    }
  }
})

test('SUPERADMIN y ADMIN editan cualquier estado salvo FINALIZED con cualquier comité', () => {
  for (const role of STAFF) {
    for (const status of STATUSES.filter((value) => value !== 'FINALIZED')) {
      for (const currentCommittee of COMMITTEES) {
        assert.equal(protocolEditBlock([role], status, currentCommittee), null)
        assert.equal(canEditProtocol([role], status, currentCommittee), true)
      }
    }
  }
})

test('CIC edita solo en su etapa (comité actual CIC)', () => {
  assert.equal(protocolEditBlock(['CIC'], 'CIC_OBSERVED', 'CIC'), null)
  assert.equal(canEditProtocol(['CIC'], 'CIC_OBSERVED', 'CIC'), true)
  assert.equal(protocolEditBlock(['CIC'], 'CREATED', 'CIC'), null)
  assert.equal(protocolEditBlock(['CIC'], 'CIEI_OBSERVED', 'CIEI'), 'FORBIDDEN')
  assert.equal(canEditProtocol(['CIC'], 'CIEI_OBSERVED', 'CIEI'), false)
  assert.equal(protocolEditBlock(['CIC'], 'CREATED', null), 'FORBIDDEN')
})

test('CIEI edita solo en su etapa (comité actual CIEI)', () => {
  assert.equal(protocolEditBlock(['CIEI'], 'CIEI_OBSERVED', 'CIEI'), null)
  assert.equal(canEditProtocol(['CIEI'], 'CIEI_OBSERVED', 'CIEI'), true)
  assert.equal(protocolEditBlock(['CIEI'], 'CIC_OBSERVED', 'CIC'), 'FORBIDDEN')
  assert.equal(canEditProtocol(['CIEI'], 'CIC_OBSERVED', 'CIC'), false)
  assert.equal(protocolEditBlock(['CIEI'], 'CREATED', null), 'FORBIDDEN')
})

test('CIC y CIEI juntos editan en ambas etapas', () => {
  const roles = ['CIC', 'CIEI']
  assert.equal(protocolEditBlock(roles, 'CIC_OBSERVED', 'CIC'), null)
  assert.equal(protocolEditBlock(roles, 'CIEI_OBSERVED', 'CIEI'), null)
  assert.equal(protocolEditBlock(roles, 'CREATED', null), 'FORBIDDEN')
  assert.equal(protocolEditBlock(roles, 'FINALIZED', 'CIC'), 'FINALIZED')
})

test('INVESTIGADOR o sin rol nunca editan', () => {
  for (const status of STATUSES.filter((value) => value !== 'FINALIZED')) {
    for (const currentCommittee of COMMITTEES) {
      assert.equal(protocolEditBlock(['INVESTIGADOR'], status, currentCommittee), 'FORBIDDEN')
      assert.equal(canEditProtocol(['INVESTIGADOR'], status, currentCommittee), false)
      assert.equal(protocolEditBlock([], status, currentCommittee), 'FORBIDDEN')
      assert.equal(canEditProtocol([], status, currentCommittee), false)
    }
  }
})
