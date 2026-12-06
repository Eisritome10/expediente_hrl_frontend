import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import type { CorrectionDraftFile, CorrectionDraftPayload } from '@/types/entities'
import { useCorrectionDraftMutations, useCorrectionDraftQuery } from './useCorrectionDraft'
import type { WizardSource } from './useCorrectionWizardSource'
import {
  applyUrlObservation,
  buildDraftPayload,
  payloadsEqual,
  restoreDraftState,
} from '../components/correction-wizard-payload'
import {
  CORRECTION_STEP_ORDER,
  dischargeSelectionEligible,
  type CorrectionKind,
  clampStep,
  correctionShortcut,
  nextStep,
  prevStep,
  visibleCorrectionSteps,
  type CorrectionStepId,
} from '../components/correction-wizard-steps'
import {
  changeDraftValue,
  normalizeClinicalHistoryDraft,
  PROTOCOL_EDITABLE_FIELDS,
  type EditableValue,
  type EditableValues,
  type ProtocolEditableField,
} from '../components/protocol-editable-fields'
import type { WizardObservation } from '../components/correction-wizard-tasks'
import { correctionDraftValues, type ProtocolCorrectionDraft } from '../components/protocol-correction-draft'

const AUTOSAVE_DELAY_MS = 800

type WizardResolution = 'IN_REVIEW' | 'ACCEPTED' | null

type WizardState = {
  kind: CorrectionKind
  hydrated: boolean
  restoredDroppedCount: number
  selectedIds: string[]
  detail: string
  resolution: WizardResolution
  values: EditableValues
  step: CorrectionStepId
  maxStep: CorrectionStepId
}

/** Estado y acciones del asistente de subsanación, respaldado por el borrador del servidor. */
export type CorrectionWizardState = {
  kind: CorrectionKind
  hydrated: boolean
  draftQuery: ReturnType<typeof useCorrectionDraftQuery>
  draftFiles: CorrectionDraftFile[]
  restoredDroppedCount: number
  selectedIds: string[]
  detail: string
  resolution: WizardResolution
  values: EditableValues
  step: CorrectionStepId
  maxStep: CorrectionStepId
  selected: WizardObservation[]
  visibleSteps: CorrectionStepId[]
  dataFields: ProtocolEditableField[]
  setKind: (kind: CorrectionKind) => void
  observations: WizardObservation[]
  setSelectedIds: (ids: string[]) => void
  setDetail: (value: string) => void
  setResolution: (value: WizardResolution) => void
  changeValue: (field: ProtocolEditableField, value: EditableValue) => void
  goTo: (step: CorrectionStepId) => void
  goNext: () => void
  goPrev: () => void
  flush: () => Promise<boolean>
  savedAt: Date | null
  saving: boolean
  saveFailed: boolean
  discardDraft: () => Promise<void>
  onKeyDown: (event: ReactKeyboardEvent | KeyboardEvent) => void
}

function isWizardObservation(value: WizardObservation | undefined): value is WizardObservation {
  return value !== undefined
}

function laterStep(a: CorrectionStepId, b: CorrectionStepId): CorrectionStepId {
  return CORRECTION_STEP_ORDER.indexOf(a) >= CORRECTION_STEP_ORDER.indexOf(b) ? a : b
}

export function useCorrectionWizardState({ source, scope, urlObservationId, legacyDraft }: {
  source: WizardSource
  scope: ProtocolFilesScope
  urlObservationId?: string | null
  legacyDraft?: ProtocolCorrectionDraft
}): CorrectionWizardState {
  const draftQuery = useCorrectionDraftQuery(source.protocolId, scope, { touch: true })
  const { savePayload, discard } = useCorrectionDraftMutations(source.protocolId, scope)

  const [state, setState] = useState<WizardState>(() => ({
    kind: 'CORRECTION',
    hydrated: false,
    restoredDroppedCount: 0,
    selectedIds: [],
    detail: '',
    resolution: null,
    values: normalizeClinicalHistoryDraft(source.values),
    step: 'selection',
    maxStep: 'selection',
  }))
  const [savedAt, setSavedAt] = useState<Date | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)

  const selectionEditedRef = useRef(false)
  const hydratedRef = useRef(false)
  const discardedRef = useRef(false)
  const lastSavedPayloadRef = useRef<CorrectionDraftPayload | null>(null)
  const initialPayloadRef = useRef<CorrectionDraftPayload | null>(null)
  const inFlightRef = useRef<Promise<boolean> | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const savePayloadRef = useRef(savePayload)
  const discardRef = useRef(discard)
  savePayloadRef.current = savePayload
  discardRef.current = discard

  const observations = scope === 'staff' && state.kind === 'DISCHARGE'
    ? source.dischargeObservations ?? source.observations : source.observations
  const observationsById = useMemo(() => {
    const map = new Map<string, WizardObservation>()
    for (const observation of observations) map.set(observation.id, observation)
    return map
  }, [observations])

  const selected = useMemo(
    () => state.selectedIds.map((id) => observationsById.get(id)).filter(isWizardObservation),
    [state.selectedIds, observationsById],
  )
  const visibleSteps = useMemo(() => visibleCorrectionSteps(observations, selected, scope, state.kind), [observations, selected, scope, state.kind])
  const dataFields = useMemo(
    () => scope === 'staff' && state.kind === 'CORRECTION' ? [...PROTOCOL_EDITABLE_FIELDS] : [],
    [scope, state.kind],
  )

  const payload = useMemo<CorrectionDraftPayload>(() => buildDraftPayload({
    observationIds: state.selectedIds,
    detail: state.detail,
    resolution: state.resolution,
    values: state.values,
    original: source.values,
    fields: dataFields,
    step: clampStep(state.step, visibleSteps),
    maxStep: clampStep(state.maxStep, visibleSteps),
  }), [
    state.selectedIds,
    state.detail,
    state.resolution,
    state.values,
    state.step,
    state.maxStep,
    source.values,
    dataFields,
    visibleSteps,
  ])

  const payloadRef = useRef(payload)
  payloadRef.current = payload

  const { isSuccess, isError, data } = draftQuery

  // Hidratación única: restaura el borrador del servidor o parte del estado inicial.
  useEffect(() => {
    if (hydratedRef.current) return
    if (!isSuccess && !isError) return
    hydratedRef.current = true

    let nextState: WizardState
    let persisted: CorrectionDraftPayload | null = null

    if (isSuccess && data?.exists) {
      const targetIds = applyUrlObservation(
        legacyDraft?.observationId ? [legacyDraft.observationId, ...data.payload.observationIds] : data.payload.observationIds,
        urlObservationId,
        source.observations,
      )
      const restored = restoreDraftState({ ...data.payload, observationIds: targetIds }, {
        observations: source.observations,
        original: source.values,
        scope,
      })
      const selectedIds = applyUrlObservation(restored.observationIds, urlObservationId, source.observations)
      nextState = {
        kind: 'CORRECTION',
        hydrated: true,
        restoredDroppedCount: data.payload.observationIds.filter((id) => !targetIds.includes(id)).length,
        selectedIds,
        detail: restored.detail,
        resolution: restored.resolution,
        values: restored.values,
        step: clampStep(restored.step, CORRECTION_STEP_ORDER),
        maxStep: clampStep(restored.maxStep, CORRECTION_STEP_ORDER),
      }
      persisted = data.payload
    } else {
      const selectedIds = applyUrlObservation(legacyDraft?.observationId ? [legacyDraft.observationId] : [], urlObservationId, source.observations)
      nextState = {
        kind: 'CORRECTION',
        hydrated: true,
        restoredDroppedCount: 0,
        selectedIds,
        detail: '',
        resolution: null,
        values: normalizeClinicalHistoryDraft(source.values),
        step: clampStep('selection', visibleSteps),
        maxStep: clampStep('selection', visibleSteps),
      }
    }

    const baselineState = nextState
    if (scope === 'staff' && legacyDraft) {
      nextState = {
        ...nextState,
        values: normalizeClinicalHistoryDraft(correctionDraftValues(legacyDraft, nextState.values)),
        detail: legacyDraft.values.correctionComment,
        step: 'selection',
      }
    }
    const hydratedSteps = visibleCorrectionSteps(source.observations,
      nextState.selectedIds.map((id) => observationsById.get(id)).filter(isWizardObservation), scope)
    nextState.step = clampStep(nextState.step, hydratedSteps)
    nextState.maxStep = clampStep(nextState.maxStep, hydratedSteps)
    setState((current) => ({
      ...nextState,
      selectedIds: selectionEditedRef.current ? current.selectedIds : nextState.selectedIds,
    }))
    lastSavedPayloadRef.current = persisted
    initialPayloadRef.current = persisted === null
      ? buildDraftPayload({
        observationIds: baselineState.selectedIds,
        detail: baselineState.detail,
        resolution: baselineState.resolution,
        values: baselineState.values,
        original: source.values,
        fields: dataFields,
        step: baselineState.step,
        maxStep: baselineState.maxStep,
      })
      : null
  }, [isSuccess, isError, data, source.observations, source.values, urlObservationId, observationsById, scope, legacyDraft, visibleSteps, dataFields])

  const cancelTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const hasPendingChanges = useCallback((): boolean => {
    const baseline = lastSavedPayloadRef.current ?? initialPayloadRef.current
    if (baseline === null) return false
    return !payloadsEqual(payloadRef.current, baseline)
  }, [])

  // Guarda el payload más reciente, encadenando tras cualquier guardado en vuelo.
  const save = useCallback(async (): Promise<boolean> => {
    cancelTimer()
    const previous = inFlightRef.current
    const task = (async (): Promise<boolean> => {
      if (previous !== null) await previous.catch(() => undefined)
      for (;;) {
        const target = payloadRef.current
        const baseline = lastSavedPayloadRef.current ?? initialPayloadRef.current
        const pending = baseline !== null && !payloadsEqual(target, baseline)
        // Si el borrador se descartó no se puede enviar el PUT; con cambios
        // pendientes el guardado no puede considerarse exitoso.
        if (discardedRef.current) return !pending
        if (!pending) return true
        try {
          await savePayloadRef.current.mutateAsync({
            observationIds: [...target.observationIds],
            detail: target.detail,
            resolution: target.resolution,
            step: target.step,
            maxStep: target.maxStep,
            proposedData: { ...target.proposedData },
          })
          lastSavedPayloadRef.current = target
          setSavedAt(new Date())
          setSaveFailed(false)
        } catch {
          setSaveFailed(true)
          return false
        }
        if (payloadsEqual(payloadRef.current, target)) return true
      }
    })()
    inFlightRef.current = task
    try {
      return await task
    } finally {
      if (inFlightRef.current === task) inFlightRef.current = null
    }
  }, [cancelTimer])

  const flush = useCallback(async (): Promise<boolean> => {
    cancelTimer()
    if (!hasPendingChanges()) return true
    return save()
  }, [cancelTimer, hasPendingChanges, save])

  const discardDraft = useCallback(async (): Promise<void> => {
    cancelTimer()
    // Espera a que termine cualquier PUT en vuelo para que no recree el borrador
    // después del DELETE.
    const previous = inFlightRef.current
    if (previous !== null) await previous.catch(() => undefined)
    discardedRef.current = true
    try {
      await discardRef.current.mutateAsync()
    } catch (error) {
      discardedRef.current = false
      throw error
    }
  }, [cancelTimer])

  const setSelectedIds = useCallback((ids: string[]) => {
    selectionEditedRef.current = true
    setState((current) => {
      const expanded = ids.length > 0 ? applyUrlObservation(ids, null, observations) : []
      const selectedIds = current.kind === 'DISCHARGE'
        && !dischargeSelectionEligible(observations.filter((o) => expanded.includes(o.id))) ? [] : expanded
      return { ...current, selectedIds }
    })
  }, [observations])

  const setKind = useCallback((kind: CorrectionKind) => {
    if (scope !== 'staff') return
    setState((current) => {
      const available = kind === 'DISCHARGE' ? source.dischargeObservations ?? source.observations : source.observations
      const expanded = applyUrlObservation(current.selectedIds, null, available)
      const selectedIds = kind === 'DISCHARGE' && !dischargeSelectionEligible(available.filter((o) => expanded.includes(o.id))) ? [] : expanded
      const visible = visibleCorrectionSteps(available, available.filter((o) => selectedIds.includes(o.id)), scope, kind)
      return { ...current, kind, selectedIds, step: visible[0], maxStep: visible[0] }
    })
  }, [scope, source.observations, source.dischargeObservations])

  const setDetail = useCallback((value: string) => {
    setState((current) => ({ ...current, detail: value }))
  }, [])

  const setResolution = useCallback((value: WizardResolution) => {
    setState((current) => ({ ...current, resolution: value }))
  }, [])

  const changeValue = useCallback((field: ProtocolEditableField, value: EditableValue) => {
    setState((current) => ({ ...current, values: changeDraftValue(current.values, field, value) }))
  }, [])

  const goTo = useCallback((step: CorrectionStepId) => {
    setState((current) => {
      const visible = visibleSteps
      const next = clampStep(step, visible)
      return { ...current, step: next, maxStep: laterStep(current.maxStep, next) }
    })
  }, [visibleSteps])

  const goNext = useCallback(() => {
    setState((current) => {
      const visible = visibleSteps
      const next = nextStep(clampStep(current.step, visible), visible)
      if (next === null) return current
      return { ...current, step: next, maxStep: laterStep(current.maxStep, next) }
    })
  }, [visibleSteps])

  const goPrev = useCallback(() => {
    setState((current) => {
      const visible = visibleSteps
      const next = prevStep(clampStep(current.step, visible), visible)
      if (next === null) return current
      return { ...current, step: next }
    })
  }, [visibleSteps])

  const onKeyDown = useCallback((event: ReactKeyboardEvent | KeyboardEvent) => {
    const shortcut = correctionShortcut(event)
    if (shortcut === 'next') {
      event.preventDefault()
      goNext()
      return
    }
    if (shortcut === 'prev') {
      event.preventDefault()
      goPrev()
      return
    }
    if (shortcut === 'save') {
      event.preventDefault()
      void flush()
    }
  }, [flush, goNext, goPrev])

  // La firma evita reprogramar el autoguardado en renders cuyo payload no cambió
  // (por ejemplo, tras actualizar `savedAt` o `saveFailed`).
  const payloadSignature = JSON.stringify(payload)

  useEffect(() => {
    if (!state.hydrated || discardedRef.current) return
    const baseline = lastSavedPayloadRef.current ?? initialPayloadRef.current
    if (baseline === null || payloadsEqual(payload, baseline)) return
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      void save()
    }, AUTOSAVE_DELAY_MS)
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [payloadSignature, state.hydrated, save])

  return {
    kind: state.kind,
    observations,
    setKind,
    hydrated: state.hydrated,
    draftQuery,
    draftFiles: draftQuery.data?.files ?? [],
    restoredDroppedCount: state.restoredDroppedCount,
    selectedIds: state.selectedIds,
    detail: state.detail,
    resolution: state.resolution,
    values: state.values,
    step: state.step,
    maxStep: state.maxStep,
    selected,
    visibleSteps,
    dataFields,
    setSelectedIds,
    setDetail,
    setResolution,
    changeValue,
    goTo,
    goNext,
    goPrev,
    flush,
    savedAt,
    saving: savePayload.isPending,
    saveFailed,
    discardDraft,
    onKeyDown,
  }
}
