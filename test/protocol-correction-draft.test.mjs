import test from 'node:test'
import assert from 'node:assert/strict'
import { correctionDraftValues, readCorrectionDraft } from '../src/features/protocolos/components/protocol-correction-draft.ts'
import { buildProposedData } from '../src/features/protocolos/components/protocol-editable-fields.ts'

const original = {
  title: 'Título vigente', studyDesign: 'Diseño vigente', executionLocation: 'Loreto',
  hrlResearchLineId: 'hrl', meta2030ResearchLineId: 'meta', informedConsent: true,
  usesClinicalHistory: false, requiresClinicalHistoryReview: false, goodPracticesCertificate: false,
}

test('el retorno de edición conserva comentario e id y migra solo datos compatibles', () => {
  const state = { correctionDraft: { observationId: 'o1', values: {
    ...original, expedientNumber: '1/2026', correctionComment: 'Corrección recibida',
    coinvestigatorIds: [], title: 'Título corregido', studyDesign: 'Nuevo diseño',
    informedConsent: false, executionLocation: null, principalInvestigatorId: 'otro',
  } } }
  const draft = readCorrectionDraft(state)
  assert.equal(draft.observationId, 'o1')
  assert.equal(draft.values.correctionComment, 'Corrección recibida')
  const values = correctionDraftValues(draft, original)
  assert.equal(values.title, 'Título corregido')
  assert.equal(values.informedConsent, false)
  assert.equal(values.executionLocation, 'Loreto')
  assert.equal('principalInvestigatorId' in values, false)
  assert.equal(original.title, 'Título vigente')
  assert.deepEqual(buildProposedData(original, values, ['title']), { title: 'TÍTULO CORREGIDO' })
})

test('los estados ajenos o incompletos no abren el retorno de subsanación', () => {
  for (const state of [null, {}, { correctionDraft: null }, { correctionDraft: { values: {} } }]) {
    assert.equal(readCorrectionDraft(state), undefined)
  }
})
