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
    return nextResolve(specifier)
  },
})

const { createProtocolFormDefaultValues } = await import('../src/features/protocolos/schemas/protocol.schema.ts')
const { computeProtocolWizardFieldProgress, clampWizardProgressPercent } = await import('../src/features/protocolos/components/protocol-wizard-progress.ts')
const { computeStepperProgress } = await import('../src/components/shared/form-stepper-progress.ts')

function totalPercent(values, options) {
  const p = computeProtocolWizardFieldProgress(values, options)
  return computeStepperProgress([
    { state: p.tipo.done === p.tipo.total ? 'complete' : 'current', completed: p.tipo.done === p.tipo.total, progress: p.tipo },
    { state: p.expediente.done === p.expediente.total ? 'complete' : 'current', completed: p.expediente.done === p.expediente.total, progress: p.expediente },
    { state: p.equipoInstitucion.done === p.equipoInstitucion.total ? 'complete' : 'current', completed: p.equipoInstitucion.done === p.equipoInstitucion.total, progress: p.equipoInstitucion },
    { state: p.pagoTecnicas.done === p.pagoTecnicas.total ? 'complete' : 'current', completed: p.pagoTecnicas.done === p.pagoTecnicas.total, progress: p.pagoTecnicas },
    { state: p.documentos.done === p.documentos.total ? 'complete' : 'current', completed: p.documentos.done === p.documentos.total, progress: p.documentos },
    { state: 'pending', isSummary: true },
  ]).percent
}

test('el porcentaje crece dinámicamente con cada campo agregado (obligatorios y opcionales)', () => {
  const base = createProtocolFormDefaultValues()
  const opts = { maxStepReached: 1, attachmentFiles: [] }

  const p0 = totalPercent(base, opts)
  const p1 = totalPercent({ ...base, expedientNumber: '542/2026' }, opts)
  const p2 = totalPercent({ ...base, expedientNumber: '542/2026', title: 'Estudio clínico' }, opts)
  const p3 = totalPercent({ ...base, expedientNumber: '542/2026', title: 'Estudio clínico', studyDesign: 'Observacional' }, opts)
  const p4 = totalPercent({ ...base, expedientNumber: '542/2026', title: 'Estudio clínico', studyDesign: 'Observacional', hrlResearchLineId: 'hrl-1' }, opts)
  const p5 = totalPercent({ ...base, expedientNumber: '542/2026', title: 'Estudio clínico', studyDesign: 'Observacional', hrlResearchLineId: 'hrl-1', meta2030ResearchLineId: 'meta-1' }, opts)
  const p6 = totalPercent({ ...base, expedientNumber: '542/2026', title: 'Estudio clínico', studyDesign: 'Observacional', hrlResearchLineId: 'hrl-1', meta2030ResearchLineId: 'meta-1', destinationIds: ['dest-1'] }, opts)

  assert.ok(p1 > p0, `esperado ${p1} > ${p0}`)
  assert.ok(p2 > p1, `esperado ${p2} > ${p1}`)
  assert.ok(p3 > p2, `esperado ${p3} > ${p2}`)
  assert.ok(p4 > p3, `esperado ${p4} > ${p3}`)
  assert.ok(p5 > p4, `esperado ${p5} > ${p4}`)
  assert.ok(p6 > p5, `esperado ${p6} > ${p5}`)
})

test('el progreso no muestra 100% hasta estar en el último paso', () => {
  const complete = {
    ...createProtocolFormDefaultValues(),
    expedientNumber: '542/2026',
    title: 'Estudio clínico',
    studyDesign: 'Observacional',
    hrlResearchLineId: 'hrl-1',
    meta2030ResearchLineId: 'meta-1',
    principalInvestigatorId: 'pi-1',
    reviewPurpose: 'FINES DE INVESTIGACION',
    modalityId: 'mod-1',
    receiptType: 'BOLETA',
    reviewReceipt: 'B001-00001234',
  }
  assert.equal(totalPercent(complete, { maxStepReached: 3, attachmentFiles: [] }) < 100, true)
  assert.equal(totalPercent(complete, { maxStepReached: 4, attachmentFiles: [] }), 100)
  assert.equal(clampWizardProgressPercent(100, false), 99)
  assert.equal(clampWizardProgressPercent(100, true), 100)
  assert.equal(clampWizardProgressPercent(64, false), 64)
})

test('los adjuntos repetidos con archivo no se penalizan y las filas sin archivo quedan pendientes', () => {
  const base = { ...createProtocolFormDefaultValues(), attachedDocuments: [{ value: 'X' }, { value: 'X' }] }
  const both = computeProtocolWizardFieldProgress(base, { maxStepReached: 4, attachmentFiles: [{}, {}] })
  assert.deepEqual(both.documentos, { done: 2, total: 2 })

  const missing = computeProtocolWizardFieldProgress(base, { maxStepReached: 4, attachmentFiles: [{}, null] })
  assert.deepEqual(missing.documentos, { done: 1, total: 2 })

  const emptyName = computeProtocolWizardFieldProgress(
    { ...base, attachedDocuments: [{ value: 'X' }, { value: '' }] },
    { maxStepReached: 4, attachmentFiles: [{}, {}] },
  )
  assert.deepEqual(emptyName.documentos, { done: 1, total: 2 })
})
