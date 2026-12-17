import test from 'node:test'
import assert from 'node:assert/strict'
import {
  canRegisterCorrection,
  canMarkCorrected,
  reviewableObservations,
  correctionSubmissionOriginLabels,
} from '../src/features/protocolos/components/protocol-correction-submissions.ts'

const roles = ['SUPERADMIN', 'ADMIN', 'CIC', 'CIEI', 'INVESTIGADOR', null]
const permissions = [
  { status: 'CIC_OBSERVED', register: [true, true, true, false, false, false], mark: [true, false, true, false, false, false] },
  { status: 'CIEI_OBSERVED', register: [true, true, false, true, false, false], mark: [true, false, false, true, false, false] },
  { status: 'CIC_CORRECTED', register: [false, false, false, false, false, false], mark: [false, false, false, false, false, false] },
  { status: undefined, register: [false, false, false, false, false, false], mark: [false, false, false, false, false, false] },
]

for (const { status, register, mark } of permissions) {
  for (const [index, role] of roles.entries()) {
    test(`permisos de subsanacion: estado ${status}, rol ${role}`, () => {
      assert.equal(canRegisterCorrection(status, [role]), register[index], 'registrar')
      assert.equal(canMarkCorrected(status, [role]), mark[index], 'marcar corregidas')
    })
  }
}

test('los permisos admiten varios roles y deniegan listas vacias o roles ausentes', () => {
  for (const status of ['CIC_OBSERVED', 'CIEI_OBSERVED']) {
    const committee = status === 'CIC_OBSERVED' ? 'CIC' : 'CIEI'
    for (const absentRoles of [[], [undefined], [null, undefined]]) {
      assert.equal(canRegisterCorrection(status, absentRoles), false)
      assert.equal(canMarkCorrected(status, absentRoles), false)
    }
    assert.equal(canRegisterCorrection(status, [null, 'INVESTIGADOR', 'ADMIN']), true)
    assert.equal(canMarkCorrected(status, [null, 'INVESTIGADOR', 'ADMIN']), false)
    assert.equal(canRegisterCorrection(status, ['ADMIN', committee]), true)
    assert.equal(canMarkCorrected(status, ['ADMIN', committee]), true)
  }
})

const observations = Object.freeze(['CIC', 'CIEI'].flatMap((committee) => [
  { id: `${committee}-first`, committee, status: 'IN_REVIEW', resolvedAt: null },
  ...['ACCEPTED', 'REJECTED', 'SUPERSEDED'].map((status) => ({ id: `${committee}-${status}`, committee, status, resolvedAt: null })),
  { id: `${committee}-resolved`, committee, status: 'IN_REVIEW', resolvedAt: '2026-12-01T12:00:00Z' },
  { id: `${committee}-last`, committee, status: 'IN_REVIEW' },
]).map(Object.freeze))
const submission = Object.freeze({ observations })

for (const { status } of permissions) {
  for (const role of roles) {
    for (const scope of ['staff', 'mine']) {
      test(`observaciones evaluables: scope ${scope}, estado ${status}, rol ${role}`, () => {
        let expected = []
        if (scope === 'staff' && status === 'CIC_OBSERVED' && ['SUPERADMIN', 'CIC'].includes(role)) {
          expected = ['CIC-first', 'CIC-last']
        }
        if (scope === 'staff' && status === 'CIEI_OBSERVED' && ['SUPERADMIN', 'CIEI'].includes(role)) {
          expected = ['CIEI-first', 'CIEI-last']
        }
        const result = reviewableObservations(scope, submission, status, [role])
        assert.deepEqual(result.map(({ id }) => id), expected)
        for (const observation of result) assert.equal(observation, observations.find(({ id }) => id === observation.id))
      })
    }
  }
}

test('filtrar observaciones no modifica la entrada y admite envios vacios', () => {
  const original = [...observations]
  assert.deepEqual(reviewableObservations('staff', submission, 'CIC_OBSERVED', ['ADMIN', 'CIC']).map(({ id }) => id), ['CIC-first', 'CIC-last'])
  assert.deepEqual(observations, original)
  assert.deepEqual(reviewableObservations('staff', { observations: [] }, 'CIC_OBSERVED', ['SUPERADMIN']), [])
  assert.deepEqual(reviewableObservations('staff', submission, 'CIC_OBSERVED', []), [])
})

test('las etiquetas identifican el origen de la subsanacion', () => {
  assert.deepEqual(correctionSubmissionOriginLabels, {
    RESEARCHER: 'Enviada por el investigador',
    STAFF: 'Registrada por personal',
  })
})
