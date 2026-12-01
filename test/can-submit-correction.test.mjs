import test from 'node:test'
import assert from 'node:assert/strict'
import { canSubmitCorrection } from '../src/features/protocolos/utils/can-submit-correction.ts'

test('ADMIN sin comité no puede subsanar un envío en revisión', () => {
  assert.deepEqual(canSubmitCorrection({ role: 'ADMIN', committee: false, submissions: [{ status: 'IN_REVIEW' }] }), {
    canSubmit: false, reason: 'Hay una subsanación en revisión',
  })
})

test('ADMIN sin comité puede subsanar cuando no hay envíos en revisión', () => {
  for (const submissions of [undefined, [], [{ status: 'ACCEPTED' }, { status: 'REJECTED' }, { status: 'SUPERSEDED' }]]) {
    assert.deepEqual(canSubmitCorrection({ role: 'ADMIN', committee: false, submissions }), { canSubmit: true })
  }
})

test('investigador principal y SUPERADMIN pueden enviar con subsanaciones en revisión', () => {
  for (const role of ['INVESTIGADOR', 'SUPERADMIN']) {
    assert.deepEqual(canSubmitCorrection({ role, committee: false, submissions: [{ status: 'IN_REVIEW' }] }), { canSubmit: true })
  }
})

test('ADMIN con rol del comité puede subsanar un envío en revisión', () => {
  assert.deepEqual(canSubmitCorrection({ role: 'ADMIN', committee: true, submissions: [{ status: 'IN_REVIEW' }] }), { canSubmit: true })
})
