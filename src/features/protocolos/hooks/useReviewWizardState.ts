import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import type { ReviewDraftObservation, ReviewDraftPayload, ReviewDraftStep } from '@/types/entities'
import { useReviewDraftMutations, useReviewDraftQuery } from '@/features/protocolos/hooks/useReviewDraft'
import type { ReviewWizardSource } from '@/features/protocolos/hooks/useReviewWizardSource'
import { newReviewObservation } from '@/features/protocolos/components/review-wizard-model'
import { buildReviewDraftPayload, restoreReviewDraft, reviewPayloadsEqual } from '@/features/protocolos/components/review-wizard-payload'
import { clampReviewStep, nextReviewStep, prevReviewStep, REVIEW_STEP_ORDER, reviewShortcut } from '@/features/protocolos/components/review-wizard-steps'

const AUTOSAVE_DELAY_MS = 800

function laterStep(a: ReviewDraftStep, b: ReviewDraftStep): ReviewDraftStep {
  return REVIEW_STEP_ORDER.indexOf(a) >= REVIEW_STEP_ORDER.indexOf(b) ? a : b
}

export function useReviewWizardState({ source, typeIds, typesReady }: {
  source: ReviewWizardSource
  typeIds: readonly string[]
  typesReady: boolean
}) {
  const draftQuery = useReviewDraftQuery(source.protocolId, source.committee, { touch: true })
  const mutations = useReviewDraftMutations(source.protocolId, source.committee)
  const mutationsRef = useRef(mutations)
  mutationsRef.current = mutations

  const [state, setState] = useState<ReviewDraftPayload>(() => ({
    observations: [newReviewObservation('review-observation-1')],
    step: 'observations',
    maxStep: 'observations',
  }))
  const [hydrated, setHydrated] = useState(false)
  const [restoredDropped, setRestoredDropped] = useState(false)
  const [savedAt, setSavedAt] = useState<Date | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const hydratedRef = useRef(false)
  const discardedRef = useRef(false)
  const baselineRef = useRef<ReviewDraftPayload | null>(null)
  const inFlightRef = useRef<Promise<boolean> | null>(null)
  const reportFlightRef = useRef<Promise<void> | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const payload = useMemo(() => buildReviewDraftPayload(state), [state])
  const payloadRef = useRef(payload)
  payloadRef.current = payload

  const { isSuccess, data } = draftQuery
  useEffect(() => {
    // Un GET fallido no autoriza a sobrescribir un borrador que aún no se leyó.
    if (hydratedRef.current || !typesReady || !isSuccess || !data) return
    const restored = restoreReviewDraft(data.payload, { typeIds, fileIds: source.fileIds })
    const next = data.exists ? buildReviewDraftPayload(restored) : buildReviewDraftPayload({
      observations: [newReviewObservation('review-observation-1')],
      step: 'observations',
      maxStep: 'observations',
    })
    hydratedRef.current = true
    baselineRef.current = data.exists ? buildReviewDraftPayload(data.payload) : next
    payloadRef.current = next
    setState(next)
    setRestoredDropped(data.exists && restored.dropped)
    setSavedAt(data.exists && data.updatedAt ? new Date(data.updatedAt) : null)
    setHydrated(true)
  }, [isSuccess, data, typesReady, typeIds, source.fileIds])

  const cancelTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const save = useCallback(async (): Promise<boolean> => {
    cancelTimer()
    if (!hydratedRef.current || discardedRef.current) return false
    const previous = inFlightRef.current
    const task = (async (): Promise<boolean> => {
      if (previous) await previous
      for (;;) {
        if (discardedRef.current) return false
        const target = payloadRef.current
        if (baselineRef.current && reviewPayloadsEqual(target, baselineRef.current)) return true
        try {
          const draft = await mutationsRef.current.savePayload.mutateAsync(buildReviewDraftPayload(target))
          baselineRef.current = target
          setSavedAt(draft.updatedAt ? new Date(draft.updatedAt) : new Date())
          setSaveFailed(false)
        } catch {
          setSaveFailed(true)
          return false
        }
        if (reviewPayloadsEqual(payloadRef.current, target)) return true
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
    try {
      if (reportFlightRef.current) await reportFlightRef.current
    } catch {
      return false
    }
    return save()
  }, [cancelTimer, save])

  const changeReport = useCallback(async (file: File | null): Promise<void> => {
    if (!hydratedRef.current || discardedRef.current) throw new Error('El borrador no está disponible.')
    const previous = reportFlightRef.current
    const task = (async () => {
      if (previous) await previous.catch(() => undefined)
      if (discardedRef.current) throw new Error('El borrador no está disponible.')
      if (file) await mutationsRef.current.uploadReport.mutateAsync(file)
      else await mutationsRef.current.removeReport.mutateAsync()
      setSavedAt(new Date())
    })()
    reportFlightRef.current = task
    try {
      await task
    } finally {
      if (reportFlightRef.current === task) reportFlightRef.current = null
    }
  }, [])

  const uploadReport = useCallback((file: File) => changeReport(file), [changeReport])
  const removeReport = useCallback(() => changeReport(null), [changeReport])

  const discardDraft = useCallback(async (): Promise<void> => {
    cancelTimer()
    // Bloquea operaciones nuevas antes de esperar los PUT/POST en vuelo.
    discardedRef.current = true
    await Promise.allSettled([inFlightRef.current, reportFlightRef.current])
    try {
      await mutationsRef.current.discard.mutateAsync()
    } catch (error) {
      discardedRef.current = false
      throw error
    }
  }, [cancelTimer])

  const updateObservation = useCallback((key: string, changes: Partial<Omit<ReviewDraftObservation, 'key'>>) => {
    setState((current) => ({
      ...current,
      observations: current.observations.map((observation) => observation.key === key
        ? { ...observation, ...changes, key: observation.key }
        : observation),
    }))
  }, [])

  const goTo = useCallback((step: ReviewDraftStep) => {
    const next = clampReviewStep(step)
    setState((current) => ({ ...current, step: next, maxStep: laterStep(current.maxStep, next) }))
  }, [])
  const goNext = useCallback(() => {
    setState((current) => {
      const next = nextReviewStep(current.step)
      return next ? { ...current, step: next, maxStep: laterStep(current.maxStep, next) } : current
    })
  }, [])
  const goPrev = useCallback(() => {
    setState((current) => {
      const next = prevReviewStep(current.step)
      return next ? { ...current, step: next } : current
    })
  }, [])
  const onKeyDown = useCallback((event: ReactKeyboardEvent | KeyboardEvent) => {
    const shortcut = reviewShortcut(event)
    if (!shortcut) return
    event.preventDefault()
    if (shortcut === 'next') goNext()
    else if (shortcut === 'prev') goPrev()
    else void flush()
  }, [flush, goNext, goPrev])

  const payloadSignature = JSON.stringify(payload)
  useEffect(() => {
    if (!hydrated || discardedRef.current || !baselineRef.current
      || reviewPayloadsEqual(payloadRef.current, baselineRef.current)) return
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      void save()
    }, AUTOSAVE_DELAY_MS)
    return cancelTimer
  }, [payloadSignature, hydrated, save, cancelTimer])

  return {
    hydrated, draftQuery, restoredDropped,
    observations: state.observations,
    step: state.step,
    maxStep: state.maxStep,
    report: draftQuery.data?.report ?? null,
    updateObservation,
    goTo, goNext, goPrev, onKeyDown,
    flush, savedAt, saveFailed,
    saving: mutations.savePayload.isPending || mutations.uploadReport.isPending || mutations.removeReport.isPending,
    uploadingReport: mutations.uploadReport.isPending,
    removingReport: mutations.removeReport.isPending,
    uploadReport, removeReport, discardDraft,
  }
}

export type ReviewWizardState = ReturnType<typeof useReviewWizardState>
