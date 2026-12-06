import test from 'node:test'
import assert from 'node:assert/strict'
import { restoreDraftState } from '../src/features/protocolos/components/correction-wizard-payload.ts'
import {
  CORRECTION_STEP_LABELS,
  CORRECTION_STEP_ORDER,
  clampStep,
  correctionShortcut,
  correctionStepValidity,
  correctionStepperStates,
  nextStep,
  nextStepLabel,
  stepApplies,
  prevStep,
  stepForErrorCode,
  visibleCorrectionSteps,
} from '../src/features/protocolos/components/correction-wizard-steps.ts'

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

test('visibleCorrectionSteps con solo datos incluye data', () => {
  assert.deepEqual(visibleCorrectionSteps([obs({ editableFields: ['title'] })]), [
    'selection',
    'data',
    'summary',
  ])
})

test('visibleCorrectionSteps con solo documento incluye documents', () => {
  assert.deepEqual(visibleCorrectionSteps([obs({ document: DOCUMENT })]), [
    'selection',
    'documents',
    'summary',
  ])
})

test('visibleCorrectionSteps con requiresNewDocument incluye documents', () => {
  assert.deepEqual(visibleCorrectionSteps([obs({ requiresNewDocument: true })]), [
    'selection',
    'documents',
    'summary',
  ])
})

test('visibleCorrectionSteps con observación general incluye documents', () => {
  assert.deepEqual(visibleCorrectionSteps([obs()]), ['selection', 'documents', 'summary'])
})

test('visibleCorrectionSteps con datos y documento devuelve los cuatro pasos en orden', () => {
  assert.deepEqual(
    visibleCorrectionSteps([obs({ editableFields: ['title'], document: DOCUMENT })]),
    ['selection', 'data', 'documents', 'summary'],
  )
})

test('visibleCorrectionSteps con campos desconocidos solos es general y no incluye data', () => {
  const visible = visibleCorrectionSteps([obs({ editableFields: ['foo'] })])

  assert.deepEqual(visible, ['selection', 'documents', 'summary'])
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

test('correctionStepValidity documents prioriza invalid sobre incomplete', () => {
  assert.equal(
    correctionStepValidity({
      step: 'documents',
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
      step: 'documents',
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
      step: 'documents',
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
      step: 'documents',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: '',
    }),
    'valid',
  )
})

test('correctionStepValidity summary rechaza detalle vacío o solo espacios', () => {
  assert.equal(
    correctionStepValidity({
      step: 'summary',
      selectedCount: 1,
      dataError: null,
      filesInvalid: false,
      uncoveredTasks: 0,
      detail: '',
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
      detail: '   ',
    }),
    'invalid',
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
      visible: ['selection', 'data', 'documents', 'summary'],
      current: 'data',
      maxStep: 'summary',
      validity: {},
    }),
    [
      { id: 'selection', state: 'complete' },
      { id: 'data', state: 'current' },
      { id: 'documents', state: 'complete' },
      { id: 'summary', state: 'review' },
    ],
  )
})

test('correctionStepperStates marca pending los pasos posteriores a maxStep', () => {
  assert.deepEqual(
    correctionStepperStates({
      visible: ['selection', 'data', 'documents', 'summary'],
      current: 'selection',
      maxStep: 'data',
      validity: {},
    }),
    [
      { id: 'selection', state: 'current' },
      { id: 'data', state: 'complete' },
      { id: 'documents', state: 'pending' },
      { id: 'summary', state: 'pending' },
    ],
  )
})

test('correctionStepperStates usa review para summary dentro del máximo y no activo', () => {
  assert.deepEqual(
    correctionStepperStates({
      visible: ['selection', 'data', 'documents', 'summary'],
      current: 'selection',
      maxStep: 'summary',
      validity: {},
    }),
    [
      { id: 'selection', state: 'current' },
      { id: 'data', state: 'complete' },
      { id: 'documents', state: 'complete' },
      { id: 'summary', state: 'review' },
    ],
  )
})

test('correctionStepperStates traduce valid a complete, incomplete a incomplete e invalid a error', () => {
  assert.deepEqual(
    correctionStepperStates({
      visible: ['selection', 'data', 'documents', 'summary'],
      current: 'summary',
      maxStep: 'summary',
      validity: { selection: 'valid', data: 'incomplete', documents: 'invalid' },
    }),
    [
      { id: 'selection', state: 'complete' },
      { id: 'data', state: 'incomplete' },
      { id: 'documents', state: 'error' },
      { id: 'summary', state: 'current' },
    ],
  )
})

test('correctionStepperStates aplica serverErrorStep sobre current y pending', () => {
  assert.deepEqual(
    correctionStepperStates({
      visible: ['selection', 'data', 'documents', 'summary'],
      current: 'data',
      maxStep: 'data',
      validity: {},
      serverErrorStep: 'summary',
    }),
    [
      { id: 'selection', state: 'complete' },
      { id: 'data', state: 'current' },
      { id: 'documents', state: 'pending' },
      { id: 'summary', state: 'error' },
    ],
  )

  assert.deepEqual(
    correctionStepperStates({
      visible: ['selection', 'data', 'documents', 'summary'],
      current: 'data',
      maxStep: 'summary',
      validity: {},
      serverErrorStep: 'data',
    }),
    [
      { id: 'selection', state: 'complete' },
      { id: 'data', state: 'error' },
      { id: 'documents', state: 'complete' },
      { id: 'summary', state: 'review' },
    ],
  )
})

test('correctionStepperStates ajusta maxStep oculto con clampStep', () => {
  assert.deepEqual(
    correctionStepperStates({
      visible: ['selection', 'documents', 'summary'],
      current: 'selection',
      maxStep: 'data',
      validity: {},
    }),
    [
      { id: 'selection', state: 'current' },
      { id: 'documents', state: 'complete' },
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

test('stepForErrorCode asigna los códigos de archivos al paso documents', () => {
  assert.equal(stepForErrorCode('CORRECTION_SUBMISSION_FILES_INVALID'), 'documents')
  assert.equal(stepForErrorCode('CORRECTION_SUBMISSION_FILES_PENDING'), 'documents')
  assert.equal(stepForErrorCode('CORRECTION_SUBMISSION_FILE_STALE'), 'documents')
  assert.equal(stepForErrorCode('CORRECTION_SUBMISSION_DOCUMENT_BUSY'), 'documents')
  assert.equal(stepForErrorCode('PROTOCOL_FILE_REQUIRED'), 'documents')
  assert.equal(stepForErrorCode('PROTOCOL_FILE_NAME_DUPLICATE'), 'documents')
  assert.equal(stepForErrorCode('CORRECTION_DRAFT_FILE_MISSING'), 'documents')
  assert.equal(stepForErrorCode('CORRECTION_DRAFT_FILE_NOT_FOUND'), 'documents')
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
    clampStep('data', ['selection', 'data', 'documents', 'summary']),
    'data',
  )
})

test('clampStep avanza al siguiente visible cuando data está oculto', () => {
  assert.equal(clampStep('data', ['selection', 'documents', 'summary']), 'documents')
})

test('clampStep avanza al siguiente visible cuando documents está oculto', () => {
  assert.equal(clampStep('documents', ['selection', 'summary']), 'summary')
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
  const visible = ['selection', 'data', 'documents', 'summary']

  assert.equal(nextStep('selection', visible), 'data')
  assert.equal(nextStep('documents', visible), 'summary')
  assert.equal(prevStep('summary', visible), 'documents')
  assert.equal(prevStep('data', visible), 'selection')
})

test('nextStep y prevStep devuelven null en los extremos', () => {
  const visible = ['selection', 'data', 'documents', 'summary']

  assert.equal(nextStep('summary', visible), null)
  assert.equal(prevStep('selection', visible), null)
})

test('nextStep y prevStep usan el orden canónico con current oculto', () => {
  const visible = ['selection', 'documents', 'summary']

  assert.equal(nextStep('data', visible), 'documents')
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
  assert.deepEqual(CORRECTION_STEP_ORDER, ['selection', 'data', 'documents', 'summary'])
})

test('CORRECTION_STEP_LABELS expone las etiquetas visibles', () => {
  assert.deepEqual(CORRECTION_STEP_LABELS, {
    selection: 'Qué corregir',
    data: 'Datos',
    documents: 'Documentos',
    summary: 'Resumen y envío',
  })
})


test('los pasos y su numeracion permanecen al seleccionar y quitar observaciones', () => {
  const allCorrectable = [obs({ editableFields: ['title'] }), obs({ document: DOCUMENT })]
  const visible = visibleCorrectionSteps(allCorrectable)
  for (const selection of [[], [allCorrectable[0]], allCorrectable, [allCorrectable[1]], []]) {
    assert.deepEqual(visibleCorrectionSteps(allCorrectable), ['selection', 'data', 'documents', 'summary'])
    assert.equal(visible.length, 4)
    assert.equal(visible.indexOf(clampStep('documents', visible)) + 1, 3)
    assert.equal(stepApplies('data', selection), selection.includes(allCorrectable[0]))
    assert.equal(stepApplies('documents', selection), selection.includes(allCorrectable[1]))
  }
})

test('un paso sin tareas permite continuar al siguiente paso estable', () => {
  const allCorrectable = [obs({ editableFields: ['title'] }), obs({ document: DOCUMENT })]
  const visible = visibleCorrectionSteps(allCorrectable)
  assert.equal(stepApplies('data', [allCorrectable[1]]), false)
  assert.equal(nextStep('data', visible), 'documents')
  assert.equal(stepApplies('documents', [allCorrectable[0]]), false)
  assert.equal(nextStep('documents', visible), 'summary')
  assert.equal(stepApplies('selection', []), true)
  assert.equal(stepApplies('summary', []), true)
  assert.equal(stepApplies('documents', [obs()]), true)
  assert.equal(stepApplies('data', [obs({ editableFields: ['desconocido'] })]), false)
})

test('nextStepLabel indica el destino del avance', () => {
  assert.equal(nextStepLabel('data'), 'Continuar: Datos')
  assert.equal(nextStepLabel('documents'), 'Continuar: Documentos')
  assert.equal(nextStepLabel('summary'), 'Continuar: Resumen')
})

test('reabrir un borrador con seleccion parcial conserva Paso k de N y el avance maximo', () => {
  const observations = [obs({ id: 'data', editableFields: ['title'] }), obs({ id: 'file', document: DOCUMENT })]
  const visible = visibleCorrectionSteps(observations)
  for (const step of visible) {
    const restored = restoreDraftState({
      observationIds: ['file'], detail: 'Corregido', proposedData: {}, resolution: null,
      step, maxStep: 'summary',
    }, { observations, original: {} })
    const reopenedVisible = visibleCorrectionSteps(observations)
    assert.equal(`Paso ${reopenedVisible.indexOf(clampStep(restored.step, reopenedVisible)) + 1} de ${reopenedVisible.length}`,
      `Paso ${visible.indexOf(step) + 1} de 4`)
    assert.equal(clampStep(restored.maxStep, reopenedVisible), 'summary')
    assert.deepEqual(restored.observationIds, ['file'])
  }
})
