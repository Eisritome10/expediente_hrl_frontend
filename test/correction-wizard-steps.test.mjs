import test from 'node:test'
import assert from 'node:assert/strict'
import { applyUrlObservation, restoreDraftState } from '../src/features/protocolos/components/correction-wizard-payload.ts'
import { groupWizardObservations } from '../src/features/protocolos/components/correction-wizard-tasks.ts'
import {
  CORRECTION_STEP_LABELS,
  CORRECTION_STEP_ORDER,
  clampStep,
  correctionProgress,
  correctionShortcut,
  correctionStepValidity,
  correctionStepperStates,
  nextStep,
  nextStepLabel,
  prevStep,
  stepForErrorCode,
  stepApplies,
  visibleCorrectionSteps,
} from '../src/features/protocolos/components/correction-wizard-steps.ts'

test('staff incluye datos y documentos; mine conserva sus pasos sin data', () => {
  const selection = [obs({ document: DOCUMENT, requiresNewDocument: true })]
  assert.deepEqual(visibleCorrectionSteps(selection, [], 'staff'), ['selection', 'data', 'replace', 'add', 'summary'])
  assert.deepEqual(visibleCorrectionSteps(selection, selection, 'staff'), ['data', 'replace', 'add', 'summary'])
  assert.deepEqual(visibleCorrectionSteps(selection, selection, 'mine'), ['replace', 'add', 'summary'])
  assert.equal(stepApplies('data', selection, 'mine'), false)
})

test('el investigador valida el resumen de una observación general solo con texto', () => {
  const observations = [obs({ id: 'o1', text: 'Corregir la observación' })]
  const visible = visibleCorrectionSteps(observations)
  assert.deepEqual(visible, ['summary'])
  assert.equal(correctionStepValidity({
    step: 'summary',
    selectedCount: groupWizardObservations(observations).length,
    dataError: null,
    filesInvalid: false,
    uncoveredTasks: 0,
    detail: 'Respondo a la observación con el detalle de la corrección.',
  }), 'valid')
})

const DOCUMENT = {
  fileId: 'f1',
  documentId: 'd1',
  kind: 'ATTACHMENT',
  documentName: 'Consentimiento',
  version: 1,
  superseded: false,
}

function ev(overrides = {}) {
  return { key: '', altKey: false, ctrlKey: false, metaKey: false, ...overrides }
}

function obs(overrides = {}) {
  return { editableFields: [], requiresNewDocument: false, document: null, ...overrides }
}

test('visibleCorrectionSteps sin observaciones corregibles devuelve selection y summary', () => {
  assert.deepEqual(visibleCorrectionSteps([]), ['selection', 'summary'])
})

test('visibleCorrectionSteps ignora pedidos antiguos de datos en mine', () => {
  assert.deepEqual(visibleCorrectionSteps([obs({ editableFields: ['title'] })]), [
    'summary',
  ])
})

test('visibleCorrectionSteps con solo documento incluye replace', () => {
  assert.deepEqual(visibleCorrectionSteps([obs({ document: DOCUMENT })]), [
    'replace',
  ])
})

test('un documento retirado cambia el reemplazo por un documento nuevo', () => {
  const removed = { ...DOCUMENT, removed: true }
  assert.deepEqual(visibleCorrectionSteps([obs({ document: removed })]), ['add'])
  assert.equal(stepApplies('replace', [obs({ document: removed })]), false)
  assert.equal(stepApplies('add', [obs({ document: removed })]), true)
  assert.equal(stepApplies('add', [obs({ document: DOCUMENT })]), false)
})

test('visibleCorrectionSteps con requiresNewDocument incluye replace', () => {
  assert.deepEqual(visibleCorrectionSteps([obs({ requiresNewDocument: true })]), [
    'add',
  ])
})

test('visibleCorrectionSteps con observación general incluye replace', () => {
  assert.deepEqual(visibleCorrectionSteps([obs()]), ['summary'])
})

test('visibleCorrectionSteps con campos antiguos y documento muestra solo reemplazo y resumen', () => {
  assert.deepEqual(
    visibleCorrectionSteps([obs({ editableFields: ['title'], document: DOCUMENT })]),
    ['replace'],
  )
})

test('visibleCorrectionSteps con campos desconocidos solos es general y no incluye data', () => {
  const visible = visibleCorrectionSteps([obs({ editableFields: ['foo'] })])

  assert.deepEqual(visible, ['summary'])
  assert.equal(visible.includes('data'), false)
})

test('correctionStepValidity selection exige al menos una observación elegida', () => {
  assert.equal(
    correctionStepValidity({
      step: 'selection',
      selectedCount: 0,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: '',
    }),
    'invalid',
  )
  assert.equal(
    correctionStepValidity({
      step: 'selection',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: '',
    }),
    'valid',
  )
})

test('correctionStepValidity data depende del error de validación', () => {
  assert.equal(
    correctionStepValidity({
      step: 'data',
      selectedCount: 1,
      dataError: 'Título requerido',
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: '',
    }),
    'invalid',
  )
  assert.equal(
    correctionStepValidity({
      step: 'data',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: '',
    }),
    'valid',
  )
})

test('correctionStepValidity replace prioriza invalid sobre incomplete', () => {
  assert.equal(
    correctionStepValidity({
      step: 'replace',
      selectedCount: 1,
      dataError: null,
      filesInvalid: true,
      uncoveredTasks: 0,
      detail: '',
    }),
    'invalid',
  )
  assert.equal(
    correctionStepValidity({
      step: 'replace',
      selectedCount: 1,
      dataError: null,
      filesInvalid: true,
      uncoveredTasks: 3,
      detail: '',
    }),
    'invalid',
  )
  assert.equal(
    correctionStepValidity({
      step: 'replace',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 1,
      detail: '',
    }),
    'incomplete',
  )
  assert.equal(
    correctionStepValidity({
      step: 'replace',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: '',
    }),
    'valid',
  )
})

test('correctionStepValidity summary es válido con detalle vacío u opcional', () => {
  assert.equal(
    correctionStepValidity({
      step: 'summary',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: '',
    }),
    'valid',
  )
  assert.equal(
    correctionStepValidity({
      step: 'summary',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: '   ',
    }),
    'valid',
  )
})

test('correctionStepValidity summary rechaza detalles mayores a 2000 caracteres', () => {
  assert.equal(
    correctionStepValidity({
      step: 'summary',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: 'a'.repeat(2001),
    }),
    'invalid',
  )
  assert.equal(
    correctionStepValidity({
      step: 'summary',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: 'a'.repeat(2000),
    }),
    'valid',
  )
})

test('correctionStepValidity summary rechaza selectedCount 0', () => {
  assert.equal(
    correctionStepValidity({
      step: 'summary',
      selectedCount: 0,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: 'Detalle válido',
    }),
    'invalid',
  )
})

test('correctionStepValidity summary es incomplete con tareas sin cubrir', () => {
  assert.equal(
    correctionStepValidity({
      step: 'summary',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 2,
      detail: 'Detalle válido',
    }),
    'incomplete',
  )
})

test('correctionStepValidity summary es valid con detalle y tareas cubiertas', () => {
  assert.equal(
    correctionStepValidity({
      step: 'summary',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: 'Detalle válido',
    }),
    'valid',
  )
})

test('correctionStepValidity summary respeta detailMaxLength custom', () => {
  assert.equal(
    correctionStepValidity({
      step: 'summary',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: '123456',
      detailMaxLength: 5,
    }),
    'invalid',
  )
  assert.equal(
    correctionStepValidity({
      step: 'summary',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: '12345',
      detailMaxLength: 5,
    }),
    'valid',
  )
})

test('correctionStepperStates marca el paso activo como current', () => {
  assert.deepEqual(
    correctionStepperStates({
      visible: ['selection', 'data', 'replace', 'summary'],
      current: 'data',
      maxStep: 'summary',
      validity: {},
    }),
    [
      { id: 'selection', state: 'complete' },
      { id: 'data', state: 'current' },
      { id: 'replace', state: 'complete' },
      { id: 'summary', state: 'review' },
    ],
  )
})

test('correctionStepperStates marca pending los pasos posteriores a maxStep', () => {
  assert.deepEqual(
    correctionStepperStates({
      visible: ['selection', 'data', 'replace', 'summary'],
      current: 'selection',
      maxStep: 'data',
      validity: {},
    }),
    [
      { id: 'selection', state: 'current' },
      { id: 'data', state: 'complete' },
      { id: 'replace', state: 'pending' },
      { id: 'summary', state: 'pending' },
    ],
  )
})

test('correctionStepperStates usa review para summary dentro del máximo y no activo', () => {
  assert.deepEqual(
    correctionStepperStates({
      visible: ['selection', 'data', 'replace', 'summary'],
      current: 'selection',
      maxStep: 'summary',
      validity: {},
    }),
    [
      { id: 'selection', state: 'current' },
      { id: 'data', state: 'complete' },
      { id: 'replace', state: 'complete' },
      { id: 'summary', state: 'review' },
    ],
  )
})

test('correctionStepperStates traduce valid a complete, incomplete a incomplete e invalid a error', () => {
  assert.deepEqual(
    correctionStepperStates({
      visible: ['selection', 'data', 'replace', 'summary'],
      current: 'summary',
      maxStep: 'summary',
      validity: { selection: 'valid', data: 'incomplete', replace: 'invalid' },
    }),
    [
      { id: 'selection', state: 'complete' },
      { id: 'data', state: 'incomplete' },
      { id: 'replace', state: 'error' },
      { id: 'summary', state: 'current' },
    ],
  )
})

test('correctionStepperStates aplica serverErrorStep sobre current y pending', () => {
  assert.deepEqual(
    correctionStepperStates({
      visible: ['selection', 'data', 'replace', 'summary'],
      current: 'data',
      maxStep: 'data',
      validity: {},
      serverErrorStep: 'summary',
    }),
    [
      { id: 'selection', state: 'complete' },
      { id: 'data', state: 'current' },
      { id: 'replace', state: 'pending' },
      { id: 'summary', state: 'error' },
    ],
  )

  assert.deepEqual(
    correctionStepperStates({
      visible: ['selection', 'data', 'replace', 'summary'],
      current: 'data',
      maxStep: 'summary',
      validity: {},
      serverErrorStep: 'data',
    }),
    [
      { id: 'selection', state: 'complete' },
      { id: 'data', state: 'error' },
      { id: 'replace', state: 'complete' },
      { id: 'summary', state: 'review' },
    ],
  )
})

test('correctionStepperStates ajusta maxStep oculto con clampStep', () => {
  assert.deepEqual(
    correctionStepperStates({
      visible: ['selection', 'replace', 'summary'],
      current: 'selection',
      maxStep: 'data',
      validity: {},
    }),
    [
      { id: 'selection', state: 'current' },
      { id: 'replace', state: 'complete' },
      { id: 'summary', state: 'pending' },
    ],
  )
})

test('correctionStepperStates respeta el orden de visible', () => {
  assert.deepEqual(
    correctionStepperStates({
      visible: ['summary', 'selection'],
      current: 'selection',
      maxStep: 'summary',
      validity: {},
    }),
    [
      { id: 'summary', state: 'review' },
      { id: 'selection', state: 'current' },
    ],
  )
})

test('stepForErrorCode asigna los códigos de datos al paso data', () => {
  assert.equal(stepForErrorCode('CORRECTION_SUBMISSION_DATA_INVALID'), 'data')
  assert.equal(stepForErrorCode('CORRECTION_SUBMISSION_DATA_STALE'), 'data')
})

test('stepForErrorCode asigna los códigos de archivos al paso replace', () => {
  assert.equal(stepForErrorCode('CORRECTION_SUBMISSION_FILES_INVALID'), 'replace')
  assert.equal(stepForErrorCode('CORRECTION_SUBMISSION_FILES_PENDING'), 'replace')
  assert.equal(stepForErrorCode('CORRECTION_SUBMISSION_FILE_STALE'), 'replace')
  assert.equal(stepForErrorCode('CORRECTION_SUBMISSION_DOCUMENT_BUSY'), 'replace')
  assert.equal(stepForErrorCode('PROTOCOL_FILE_REQUIRED'), 'replace')
  assert.equal(stepForErrorCode('PROTOCOL_FILE_NAME_DUPLICATE'), 'replace')
  assert.equal(stepForErrorCode('CORRECTION_DRAFT_FILE_MISSING'), 'replace')
  assert.equal(stepForErrorCode('CORRECTION_DRAFT_FILE_NOT_FOUND'), 'replace')
})

test('stepForErrorCode asigna observation invalid al paso selection', () => {
  assert.equal(stepForErrorCode('CORRECTION_SUBMISSION_OBSERVATION_INVALID'), 'selection')
})

test('stepForErrorCode devuelve null para códigos desconocidos o ausentes', () => {
  assert.equal(stepForErrorCode('OTRO'), null)
  assert.equal(stepForErrorCode(''), null)
  assert.equal(stepForErrorCode(null), null)
  assert.equal(stepForErrorCode(undefined), null)
})

test('clampStep conserva el paso cuando es visible', () => {
  assert.equal(
    clampStep('data', ['selection', 'data', 'replace', 'summary']),
    'data',
  )
})

test('clampStep avanza al siguiente visible cuando data está oculto', () => {
  assert.equal(clampStep('data', ['selection', 'replace', 'summary']), 'replace')
})

test('clampStep avanza al siguiente visible cuando replace está oculto', () => {
  assert.equal(clampStep('replace', ['selection', 'summary']), 'summary')
})

test('clampStep cae al último visible cuando no hay paso posterior', () => {
  assert.equal(clampStep('summary', ['selection', 'data']), 'data')
})

test('clampStep cae al primer visible para pasos desconocidos o ausentes', () => {
  assert.equal(clampStep('desconocido', ['selection', 'data', 'summary']), 'selection')
  assert.equal(clampStep(null, ['selection', 'data', 'summary']), 'selection')
  assert.equal(clampStep(undefined, ['selection', 'data', 'summary']), 'selection')
})

test('clampStep devuelve selection cuando visible está vacío', () => {
  assert.equal(clampStep(null, []), 'selection')
  assert.equal(clampStep('data', []), 'selection')
})

test('nextStep y prevStep avanzan y retroceden dentro de los visibles', () => {
  const visible = ['selection', 'data', 'replace', 'summary']

  assert.equal(nextStep('selection', visible), 'data')
  assert.equal(nextStep('replace', visible), 'summary')
  assert.equal(prevStep('summary', visible), 'replace')
  assert.equal(prevStep('data', visible), 'selection')
})

test('nextStep y prevStep devuelven null en los extremos', () => {
  const visible = ['selection', 'data', 'replace', 'summary']

  assert.equal(nextStep('summary', visible), null)
  assert.equal(prevStep('selection', visible), null)
})

test('nextStep y prevStep usan el orden canónico con current oculto', () => {
  const visible = ['selection', 'replace', 'summary']

  assert.equal(nextStep('data', visible), 'replace')
  assert.equal(prevStep('data', visible), 'selection')
  assert.equal(nextStep('summary', ['selection', 'data']), null)
  assert.equal(prevStep('summary', ['selection', 'data']), 'data')
})

test('correctionShortcut reconoce Alt+ArrowRight y Alt+ArrowLeft', () => {
  assert.equal(correctionShortcut(ev({ key: 'ArrowRight', altKey: true })), 'next')
  assert.equal(correctionShortcut(ev({ key: 'ArrowLeft', altKey: true })), 'prev')
})

test('correctionShortcut reconoce Ctrl+s y Meta+S como save', () => {
  assert.equal(correctionShortcut(ev({ key: 's', ctrlKey: true })), 'save')
  assert.equal(correctionShortcut(ev({ key: 'S', metaKey: true })), 'save')
})

test('correctionShortcut ignora combinaciones no reconocidas', () => {
  assert.equal(correctionShortcut(ev({ key: 'Enter' })), null)
  assert.equal(correctionShortcut(ev({ key: 'ArrowRight' })), null)
  assert.equal(correctionShortcut(ev({ key: 'ArrowRight', altKey: true, ctrlKey: true })), null)
  assert.equal(correctionShortcut(ev({ key: 's', ctrlKey: true, altKey: true })), null)
  assert.equal(correctionShortcut(ev({ key: 's' })), null)
})

test('CORRECTION_STEP_ORDER mantiene el orden canónico', () => {
  assert.deepEqual(CORRECTION_STEP_ORDER, ['selection', 'data', 'replace', 'add', 'summary'])
})

test('CORRECTION_STEP_LABELS expone las etiquetas visibles', () => {
  assert.deepEqual(CORRECTION_STEP_LABELS, {
    selection: 'Elegir observación',
    data: 'Datos',
    replace: 'Reemplazar documentos',
    add: 'Agregar documentos',
    summary: 'Resumen y envío',
  })
})


test('objetivo por URL oculta selection y muestra solo los pasos aplicables', () => {
  const observations = [obs({ id: 'data', editableFields: ['title'] }), obs({ id: 'file', document: DOCUMENT })]
  const ids = applyUrlObservation([], 'data', observations)
  const visible = visibleCorrectionSteps(observations, observations.filter((o) => ids.includes(o.id)))
  assert.deepEqual(visible, ['summary'])
  assert.equal(clampStep('selection', visible), 'summary')
  assert.equal(prevStep('summary', visible), null)
})

test('sin objetivo y con varias corregibles mantiene selection', () => {
  const observations = [obs({ id: 'data', editableFields: ['title'] }), obs({ id: 'file', document: DOCUMENT })]
  assert.deepEqual(applyUrlObservation([], null, observations), [])
  assert.deepEqual(visibleCorrectionSteps(observations, []), ['selection', 'replace', 'summary'])
  assert.deepEqual(visibleCorrectionSteps(observations, [observations[1]]), ['replace'])
})

test('selection y summary rechazan una selección múltiple', () => {
  for (const step of ['selection', 'summary']) {
    assert.equal(correctionStepValidity({ step, selectedCount: 2, dataError: null, filesInvalid: false, uncoveredTasks: 0, detail: 'Corregido' }), 'invalid')
  }
})

test('un grupo con reemplazo y agregado muestra ambos pasos y valida una sola selección de grupo', () => {
  const observations = [
    obs({ id: 'replace', groupId: 'g', reviewId: 'r', text: 'Corregir', document: DOCUMENT }),
    obs({ id: 'add', groupId: 'g', reviewId: 'r', text: 'Corregir', requiresNewDocument: true }),
  ]
  const restored = restoreDraftState({ observationIds: ['replace'], detail: 'Corregido', proposedData: {},
    resolution: null, step: 'documents', maxStep: 'summary' }, { observations, original: {} })
  const selected = observations.filter((o) => restored.observationIds.includes(o.id))
  assert.deepEqual(visibleCorrectionSteps(observations, selected), ['replace', 'add', 'summary'])
  assert.deepEqual(visibleCorrectionSteps(observations, selected, 'staff'), ['data', 'replace', 'add', 'summary'])
  assert.equal(clampStep(restored.step, visibleCorrectionSteps(observations, selected)), 'replace')
  for (const step of ['selection', 'summary']) {
    assert.equal(correctionStepValidity({ step, selectedCount: groupWizardObservations(selected).length,
      dataError: null, filesInvalid: false, uncoveredTasks: 0, detail: restored.detail }), 'valid')
  }
})

test('nextStepLabel indica el destino del avance', () => {
  assert.equal(nextStepLabel('data'), 'Continuar: Datos')
  assert.equal(nextStepLabel('replace'), 'Continuar: Reemplazar documentos')
  assert.equal(nextStepLabel('summary'), 'Continuar: Resumen')
})

test('correctionProgress suma el paso actual solo cuando es válido', () => {
  const visible = ['replace', 'summary']
  assert.equal(correctionProgress({ current: 'replace', visible, currentValidity: 'invalid' }), 0)
  assert.equal(correctionProgress({ current: 'replace', visible, currentValidity: 'valid' }), 50)
  assert.equal(correctionProgress({ current: 'summary', visible, currentValidity: 'invalid' }), 50)
  assert.equal(correctionProgress({ current: 'summary', visible, currentValidity: 'valid' }), 100)
})

test('correctionProgress reparte el porcentaje entre los pasos visibles', () => {
  const visible = ['data', 'replace', 'add', 'summary']
  assert.equal(correctionProgress({ current: 'data', visible, currentValidity: 'valid' }), 25)
  assert.equal(correctionProgress({ current: 'add', visible, currentValidity: 'incomplete' }), 50)
  assert.equal(correctionProgress({ current: 'add', visible, currentValidity: 'valid' }), 75)
})

test('correctionProgress tolera pasos ocultos o listas vacías', () => {
  assert.equal(correctionProgress({ current: 'data', visible: ['replace', 'summary'], currentValidity: 'invalid' }), 0)
  assert.equal(correctionProgress({ current: 'data', visible: ['replace', 'summary'], currentValidity: 'valid' }), 50)
  assert.equal(correctionProgress({ current: 'summary', visible: [], currentValidity: 'valid' }), 0)
})

test('el objetivo del borrador oculta selection y conserva el avance aplicable al reabrir', () => {
  const observations = [obs({ id: 'data', editableFields: ['title'] }), obs({ id: 'file', document: DOCUMENT })]
  const restored = restoreDraftState({
    observationIds: ['file'], detail: 'Corregido', proposedData: {}, resolution: null,
    step: 'documents', maxStep: 'summary',
  }, { observations, original: {} })
  const visible = visibleCorrectionSteps(observations, observations.filter((o) => restored.observationIds.includes(o.id)))
  assert.deepEqual(visible, ['replace'])
  assert.equal(clampStep(restored.step, visible), 'replace')
  assert.equal(clampStep(restored.maxStep, visible), 'replace')
})

for (const data of [false, true]) {
  for (const replace of [false, true]) {
    for (const add of [false, true]) {
      test(`pasos aplicables: datos=${data}, reemplazo=${replace}, agregado=${add}`, () => {
        const observation = obs({ editableFields: data ? ['title'] : [], document: replace ? DOCUMENT : null, requiresNewDocument: add })
        const expected = replace && !add
          ? ['replace']
          : !replace && add
            ? ['add']
            : [...(replace ? ['replace'] : []), ...(add ? ['add'] : []), 'summary']
        assert.deepEqual(visibleCorrectionSteps([observation]), expected)
      })
    }
  }
}
for (const step of ['replace', 'add']) {
  test(`${step} exige todas sus ranuras cubiertas y sin errores`, () => {
    const input = { step, selectedCount: 1, dataError: null, filesInvalid: false, uncoveredTasks: 0, detail: '' }
    assert.equal(correctionStepValidity(input), 'valid')
    assert.equal(correctionStepValidity({ ...input, uncoveredTasks: 1 }), 'incomplete')
    assert.equal(correctionStepValidity({ ...input, filesInvalid: true }), 'invalid')
  })
}
test('restaura el paso documents del contrato en el primer paso de archivos aplicable', () => {
  assert.equal(clampStep('documents', ['data', 'replace', 'add', 'summary']), 'replace')
  assert.equal(clampStep('documents', ['add', 'summary']), 'add')
  assert.equal(clampStep('documents', ['data', 'summary']), 'summary')
})
test('resumen bloquea errores de datos y documentos aunque todas las ranuras están cubiertas', () => {
  const input = { step: 'summary', selectedCount: 1, dataError: null, filesInvalid: false, uncoveredTasks: 0, detail: 'Corregido' }
  assert.equal(correctionStepValidity({ ...input, dataError: 'Falta título' }), 'invalid')
  assert.equal(correctionStepValidity({ ...input, filesInvalid: true }), 'invalid')
})

for (const scope of ['staff', 'mine']) {
  for (const legacyFields of [[], ['title', 'studyDesign']]) {
    for (const document of [null, DOCUMENT]) {
      test(`Datos depende solo del scope ${scope}, campos antiguos=${legacyFields.length}, documento=${!!document}`, () => {
        const observation = obs({ editableFields: legacyFields, document })
        assert.equal(stepApplies('data', [observation], scope), scope === 'staff')
        const steps = visibleCorrectionSteps([observation], [observation], scope)
        assert.equal(steps.includes('data'), scope === 'staff')
        assert.equal(steps.includes('replace'), document !== null)
        assert.equal(steps.includes('selection'), false)
        assert.equal(steps.at(-1), scope === 'mine' && document !== null ? 'replace' : 'summary')
        assert.equal(visibleCorrectionSteps([], [], scope).includes('data'), scope === 'staff')
      })
    }
  }
}
