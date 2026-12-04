import test from 'node:test'
import assert from 'node:assert/strict'
import { canCorrectProtocolData } from '../src/features/protocolos/utils/can-correct-protocol-data.ts'

for (const role of ['SUPERADMIN', 'ADMIN', 'CIC', 'CIEI']) {
  test(`permite corregir datos con el rol ${role}`, () => {
    assert.equal(canCorrectProtocolData([role]), true)
  })
}

for (const roles of [['INVESTIGADOR'], [], [null, undefined], null, undefined]) {
  test(`no permite corregir datos para ${JSON.stringify(roles) ?? String(roles)}`, () => {
    assert.equal(canCorrectProtocolData(roles), false)
  })
}

test('permite corregir datos cuando la lista combina roles', () => {
  assert.equal(canCorrectProtocolData(['INVESTIGADOR', 'ADMIN']), true)
})
