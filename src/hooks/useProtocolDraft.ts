import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { PROTOCOL_DRAFT_VERSION, protocolDraftSchema, type ProtocolDraft } from '@/schemas/protocol-draft.schema'
import type { ProtocolFormValues } from '@/schemas/protocol.schema'
import {
  hasProtocolDraftContent, protocolDraftKey, protocolDraftProgress, readProtocolDraft,
  removeProtocolDraft, writeProtocolDraft, type ProtocolDraftReadResult,
} from '@/pages/protocols/protocol-wizard-draft'

interface UseProtocolDraftOptions {
  userId: string
  methods: UseFormReturn<ProtocolFormValues>
  stepIndex: number
  maxStepReached: number
  baseline: ProtocolFormValues
  initial: ProtocolDraftReadResult
}

function snapshot(values: ProtocolFormValues, stepIndex: number, maxStepReached: number): string {
  return JSON.stringify({ values, ...protocolDraftProgress(stepIndex, maxStepReached) })
}

export function useProtocolDraft({
  userId, methods, stepIndex, maxStepReached, baseline, initial,
}: UseProtocolDraftOptions) {
  const { getValues, subscribe } = methods
  const [savedAt, setSavedAt] = useState<string | null>(() => initial.status === 'ok' ? initial.draft.savedAt : null)
  const [storageFailed, setStorageFailed] = useState(initial.status === 'unavailable')
  const [externalChange, setExternalChange] = useState<'updated' | 'removed' | null>(null)
  const progress = useRef(protocolDraftProgress(stepIndex, maxStepReached))
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const stopped = useRef(false)
  const paused = useRef(false)
  const failed = useRef(initial.status === 'unavailable')
  const expected = useRef(initial.status === 'ok' ? JSON.stringify(initial.draft) : null)
  // Inicializar evita escrituras al montar, también durante la comprobación de StrictMode.
  const lastSnapshot = useRef(snapshot(getValues(), stepIndex, maxStepReached))

  const cancelTimer = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current)
    timer.current = null
  }, [])

  const reportFailure = useCallback((failure: boolean) => {
    failed.current = failure
    setStorageFailed(failure)
  }, [])

  const pauseForExternalChange = useCallback((change: 'updated' | 'removed') => {
    paused.current = true
    cancelTimer()
    setExternalChange(change)
  }, [cancelTimer])

  const save = useCallback((force = false): boolean => {
    cancelTimer()
    if (stopped.current || (paused.current && !force)) return false
    const values = getValues()
    const currentSnapshot = snapshot(values, progress.current.stepIndex, progress.current.maxStepReached)
    if (!force && currentSnapshot === lastSnapshot.current) return !failed.current

    const stored = readProtocolDraft(userId)
    if (stored.status === 'unavailable') {
      reportFailure(true)
      return false
    }
    const storedSnapshot = stored.status === 'ok' ? JSON.stringify(stored.draft) : null
    // Detectar también un cambio cuyo evento storage todavía no haya sido entregado.
    if (!force && (stored.status === 'invalid' || storedSnapshot !== expected.current)) {
      pauseForExternalChange(stored.status === 'empty' ? 'removed' : 'updated')
      return false
    }

    const hasContent = hasProtocolDraftContent(values, baseline)
    // Una pestaña vacía solo puede limpiar su propio borrador o hacerlo por decisión explícita.
    if (!hasContent) {
      if ((force || expected.current !== null) && !removeProtocolDraft(userId)) {
        reportFailure(true)
        return false
      }
      expected.current = null
      setSavedAt(null)
    } else {
      const draft: ProtocolDraft = {
        version: PROTOCOL_DRAFT_VERSION,
        userId,
        savedAt: new Date().toISOString(),
        ...progress.current,
        values,
      }
      if (!writeProtocolDraft(draft)) {
        reportFailure(true)
        return false
      }
      // La lectura normaliza los montos NaN que JSON convierte a null.
      expected.current = JSON.stringify(protocolDraftSchema.parse(JSON.parse(JSON.stringify(draft))))
      setSavedAt(draft.savedAt)
    }
    lastSnapshot.current = currentSnapshot
    paused.current = false
    setExternalChange(null)
    reportFailure(false)
    return true
  }, [baseline, cancelTimer, getValues, pauseForExternalChange, reportFailure, userId])

  const scheduleSave = useCallback(() => {
    cancelTimer()
    if (stopped.current || paused.current) return
    if (snapshot(getValues(), progress.current.stepIndex, progress.current.maxStepReached) === lastSnapshot.current) return
    timer.current = setTimeout(() => { save() }, 400)
  }, [cancelTimer, getValues, save])

  useLayoutEffect(() => {
    progress.current = protocolDraftProgress(stepIndex, maxStepReached)
    scheduleSave()
  }, [stepIndex, maxStepReached, scheduleSave])

  useEffect(() => {
    let active = true
    // Leer no borra; la eliminación de borradores incompatibles sucede después del montaje.
    if (initial.status === 'invalid' && readProtocolDraft(userId).status === 'invalid') {
      if (!removeProtocolDraft(userId)) {
        queueMicrotask(() => { if (active) reportFailure(true) })
      }
    }
    return () => { active = false }
  }, [initial, reportFailure, userId])

  useEffect(() => {
    const unsubscribe = subscribe({ formState: { values: true }, callback: scheduleSave })
    const flush = () => { save() }
    const onVisibilityChange = () => { if (document.visibilityState === 'hidden') flush() }
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== protocolDraftKey(userId)) return
      try {
        if (event.storageArea !== window.localStorage) return
      } catch {
        reportFailure(true)
        return
      }
      if (!stopped.current) pauseForExternalChange(event.newValue === null ? 'removed' : 'updated')
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('storage', onStorage)
    return () => {
      unsubscribe()
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('storage', onStorage)
      // No marcar stopped: StrictMode vuelve a instalar el efecto en la misma instancia.
      flush()
    }
  }, [subscribe, scheduleSave, save, pauseForExternalChange, reportFailure, userId])

  useEffect(() => {
    if (!storageFailed) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!stopped.current && failed.current && hasProtocolDraftContent(getValues(), baseline)) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [storageFailed, baseline, getValues])

  const saveNow = useCallback(() => save(true), [save])
  const discard = useCallback((): boolean => {
    // Detener primero, incluso si falla el almacenamiento, para no resucitar un registro exitoso.
    stopped.current = true
    cancelTimer()
    const removed = removeProtocolDraft(userId)
    reportFailure(!removed)
    if (removed) {
      expected.current = null
      setSavedAt(null)
    }
    return removed
  }, [cancelTimer, reportFailure, userId])

  return { savedAt, storageFailed, externalChange, saveNow, discard }
}
