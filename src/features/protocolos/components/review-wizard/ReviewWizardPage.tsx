import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { FocusLayout } from '@/components/layout/FocusLayout'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormStepper } from '@/components/shared/form-stepper'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { downloadReviewDraftReport } from '@/api/review-drafts'
import { useObservationTypes } from '@/hooks/useObservationTypes'
import { useAvailableRequestableDocuments } from '@/hooks/useRequestableDocuments'
import { notify } from '@/lib/notify'
import { ApiError } from '@/types/common'
import { AutosaveBadge } from '@/features/protocolos/components/AutosaveBadge'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { basicIssues, expandedObservationCount, expandObservations, observationIssueMessage, requestIssues, validateWizardObservations } from '@/features/protocolos/components/review-wizard-model'
import {
  REVIEW_STEP_LABELS, REVIEW_STEP_ORDER, nextReviewStep, prevReviewStep,
  reviewShortcut, reviewStepForErrorCode, reviewStepValidity, reviewStepperStates,
  type ReviewStepId,
} from '@/features/protocolos/components/review-wizard-steps'
import { useReviewDraftMutations } from '@/features/protocolos/hooks/useReviewDraft'
import { useReviewWizardSource, type ReviewWizardSource, type ReviewWizardSourceResult } from '@/features/protocolos/hooks/useReviewWizardSource'
import { useReviewWizardState } from '@/features/protocolos/hooks/useReviewWizardState'
import { ReviewObservationsStep } from '@/features/protocolos/components/review-wizard/ReviewObservationsStep'
import { ReviewRequestsStep } from '@/features/protocolos/components/review-wizard/ReviewRequestsStep'
import { ReviewReportStep } from '@/features/protocolos/components/review-wizard/ReviewReportStep'
import { ReviewSummaryStep } from '@/features/protocolos/components/review-wizard/ReviewSummaryStep'
import { ReviewWizardExitDialog } from '@/features/protocolos/components/review-wizard/ReviewWizardExitDialog'
import { ReviewEditWizard } from './ReviewEditWizard'

export function ReviewWizardPage({ committee = false }: { committee?: boolean }) {
  const { id } = useParams<{ id: string }>()
  const [search] = useSearchParams()
  const editReviewId = search.get('editar')
  const result = useReviewWizardSource(id, committee, editReviewId)
  const backTo = editReviewId !== null ? `${committee ? '/comite' : '/protocolos'}/${id}` : committee ? '/comite/protocolos' : '/protocolos'

  if (result.status !== 'ready') return <WizardStatusScreen status={result.status} backTo={backTo} editing={editReviewId !== null} />
  if (result.source.review) return <ReviewEditWizard key={result.source.review.id} source={result.source} review={result.source.review} />
  return <ReviewWizard key={`${result.source.protocolId}:${result.source.committee}`} source={result.source} backTo={backTo} />
}

function WizardStatusScreen({ status, backTo, editing }: {
  editing: boolean
  status: Exclude<ReviewWizardSourceResult['status'], 'ready'>
  backTo: string
}) {
  const navigate = useNavigate()
  return <FocusLayout breadcrumbs={[{ label: 'Protocolos', to: backTo }, { label: editing ? 'Editar dictamen' : 'Observar' }]}
    onNavigateCrumb={(to) => navigate(to)} onExit={() => navigate(backTo)}>
    <div data-slot="review-wizard-status" className="space-y-4">
      {status === 'loading' ? <Skeleton role="status" className="h-40 w-full"><span className="sr-only">Cargando…</span></Skeleton> : <>
        {status === 'error' && <Alert variant="destructive">
          <AlertTitle>{editing ? 'No se pudo cargar el dictamen' : 'No se pudo cargar la observación'}</AlertTitle>
          <AlertDescription>Intenta nuevamente en unos minutos.</AlertDescription>
        </Alert>}
        {status === 'not-found' && <Alert variant="destructive"><AlertTitle>Protocolo no encontrado</AlertTitle></Alert>}
        {status === 'not-editable' && <Alert><AlertTitle>No se puede editar este dictamen</AlertTitle><AlertDescription>El dictamen no existe, no tiene observaciones pendientes o no tienes permiso para editarlo.</AlertDescription></Alert>}
        {status === 'not-available' && <Alert>
          <AlertTitle>Observación no disponible</AlertTitle>
          <AlertDescription>Este protocolo no admite observaciones en este momento o no tienes permiso para registrarlas.</AlertDescription>
        </Alert>}
        <Button type="button" variant="outline" className="min-h-11" onClick={() => navigate(backTo)}>Volver</Button>
      </>}
    </div>
  </FocusLayout>
}

function ReviewWizard({ source, backTo }: { source: ReviewWizardSource; backTo: string }) {
  const navigate = useNavigate()
  const types = useObservationTypes(source.committee)
  const suggestions = useAvailableRequestableDocuments()
  const state = useReviewWizardState({ source, typeIds: (types.data ?? []).map((type) => type.id), typesReady: types.isSuccess })
  const { submit } = useReviewDraftMutations(source.protocolId, source.committee)
  const submitLock = useRef(false)
  const reportLock = useRef(false)
  const exitLock = useRef(false)
  const exitPath = useRef(source.detailPath)
  const droppedNotified = useRef(false)
  const [submitting, setSubmitting] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [exitOpen, setExitOpen] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [exitError, setExitError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [reportError, setReportError] = useState<string | null>(null)
  const [showErrors, setShowErrors] = useState(false)
  const [serverErrorStep, setServerErrorStep] = useState<ReviewStepId | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(state.step)
  const current = state.step
  const index = REVIEW_STEP_ORDER.indexOf(current)
  const maxIndex = REVIEW_STEP_ORDER.indexOf(state.maxStep)
  const next = nextReviewStep(current)
  const prev = prevReviewStep(current)
  const reportBusy = state.uploadingReport || state.removingReport
  const busy = submitting || exiting || reportBusy
  const locked = busy || confirmOpen || exitOpen || !state.hydrated || types.isError
  const observationsError = validateWizardObservations(state.observations)
  const validity = {
    observations: reviewStepValidity({ step: 'observations', observations: state.observations }),
    requests: reviewStepValidity({ step: 'requests', observations: state.observations }),
    report: reviewStepValidity({ step: 'report', observations: state.observations }),
    summary: reviewStepValidity({ step: 'summary', observations: state.observations }),
  }
  const expandedCount = expandedObservationCount(state.observations)
  const stepperStates = reviewStepperStates({ current, maxStep: state.maxStep, validity, serverErrorStep })

  useEffect(() => {
    if (!state.restoredDropped || droppedNotified.current) return
    droppedNotified.current = true
    notify.error('Algunos tipos o documentos del borrador ya no están disponibles. Revisa las observaciones antes de enviar.')
  }, [state.restoredDropped])

  useEffect(() => {
    if (!state.uploadingReport) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [state.uploadingReport])

  useLayoutEffect(() => {
    if (!state.hydrated || previousStep.current === current) return
    const frame = requestAnimationFrame(() => {
      previousStep.current = current
      headingRef.current?.focus({ preventScroll: true })
      headingRef.current?.closest('main')?.scrollTo({ top: 0, behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [current, state.hydrated])

  const errorMessage = (error: unknown) => error instanceof TypeError
    ? 'No se pudo conectar con el servidor. Tu borrador se conserva.'
    : getProtocolErrorMessage(error)

  const validateStep = (step: ReviewStepId) => {
    setShowErrors(true)
    if (validity[step] !== 'invalid') return true
    if (step === 'observations' || step === 'requests') {
      const issuesForStep = step === 'observations' ? basicIssues : requestIssues
      const observationIndex = state.observations.findIndex((observation) => issuesForStep(observation).length > 0)
      const issue = observationIndex >= 0 ? issuesForStep(state.observations[observationIndex])[0] : null
      setFormError(issue ? `Observación ${observationIndex + 1}: ${observationIssueMessage(issue)}` : observationsError)
    } else setFormError(observationsError)
    return false
  }

  const handleNext = () => {
    if (locked || !validateStep(current)) return
    setFormError(null)
    setServerErrorStep(null)
    setReportError(null)
    state.goNext()
  }

  const goTo = (step: ReviewStepId) => {
    if (locked) return
    if (REVIEW_STEP_ORDER.indexOf(step) > index && !validateStep(current)) return
    setFormError(null)
    setServerErrorStep(null)
    setReportError(null)
    state.goTo(step)
  }

  const handleKeyDown = (event: Parameters<typeof state.onKeyDown>[0]) => {
    const shortcut = reviewShortcut(event)
    if (!shortcut) return
    if (locked || reportLock.current || submitLock.current || exitLock.current) {
      event.preventDefault()
      return
    }
    if (shortcut === 'next' && !validateStep(current)) {
      event.preventDefault()
      return
    }
    setFormError(null)
    if (shortcut !== 'save') {
      setServerErrorStep(null)
      setReportError(null)
    }
    state.onKeyDown(event)
  }

  const openSubmit = () => {
    if (locked || submitLock.current) return
    for (const step of REVIEW_STEP_ORDER) {
      if (!validateStep(step)) { state.goTo(step); return }
    }
    setFormError(null)
    setConfirmOpen(true)
  }

  const confirmSubmit = async () => {
    if (submitLock.current || reportLock.current || exiting) return
    submitLock.current = true
    setSubmitting(true)
    setFormError(null)
    try {
      if (!await state.flush()) {
        setConfirmOpen(false)
        setFormError('No se pudo guardar el borrador. Intenta nuevamente antes de enviar.')
        return
      }
      await submit.mutateAsync({ observations: expandObservations(state.observations).map((observation) => ({
        ...observation, typeId: observation.typeId ?? '',
      })) })
      notify.success('Observaciones registradas.')
      navigate(source.detailPath)
    } catch (error) {
      setConfirmOpen(false)
      setFormError(errorMessage(error))
      const step = reviewStepForErrorCode(error instanceof ApiError ? error.body?.code : undefined)
      if (step !== null) {
        setShowErrors(true)
        setServerErrorStep(step)
        state.goTo(step)
      }
    } finally {
      submitLock.current = false
      setSubmitting(false)
    }
  }

  const changeReport = async (file: File | null) => {
    if (locked || reportLock.current) return
    reportLock.current = true
    setReportError(null)
    setFormError(null)
    try {
      if (file) await state.uploadReport(file)
      else await state.removeReport()
    } catch (error) {
      setReportError(errorMessage(error))
    } finally {
      reportLock.current = false
    }
  }

  const openExit = (path = source.detailPath) => {
    if (busy || confirmOpen || reportLock.current || submitLock.current || exitLock.current) return
    // Antes de hidratar no hay cambios locales que guardar ni descartar.
    if (!state.hydrated) { navigate(path); return }
    exitPath.current = path
    setExitError(null)
    setExitOpen(true)
  }

  const leave = async (discard: boolean) => {
    if (exitLock.current) return
    exitLock.current = true
    setExiting(true)
    setExitError(null)
    try {
      if (discard) await state.discardDraft()
      else {
        if (!await state.flush()) {
          setExitError('No se pudo guardar el borrador. Intenta nuevamente antes de salir.')
          return
        }
        notify.success('Borrador guardado.')
      }
      navigate(exitPath.current)
    } catch (error) {
      setExitError(errorMessage(error))
    } finally {
      exitLock.current = false
      setExiting(false)
    }
  }

  return <FocusLayout
    breadcrumbs={[{ label: 'Protocolos', to: backTo }, { label: `Protocolo ${source.expedientNumber}`, to: source.detailPath }, { label: 'Observar' }]}
    onNavigateCrumb={openExit} onExit={() => openExit()} exitDisabled={busy || confirmOpen}
    status={<AutosaveBadge savedAt={state.savedAt?.toISOString() ?? null} storageFailed={state.saveFailed} paused={false} />}
    aside={<FormStepper label="Pasos de la observación" activeId={current}
      steps={stepperStates.map((step, stepIndex) => ({ ...step, label: REVIEW_STEP_LABELS[step.id], disabled: locked || stepIndex > maxIndex }))}
      onSelect={(id) => {
        const step = REVIEW_STEP_ORDER.find((step) => step === id)
        if (step && REVIEW_STEP_ORDER.indexOf(step) <= maxIndex) goTo(step)
      }} />}
    footer={<div data-slot="review-wizard-actions" className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center gap-2 sm:gap-3">
      <Button type="button" variant="outline" disabled={locked || prev === null} onClick={() => { if (prev) goTo(prev) }}
        className="min-h-11">
        <ChevronLeft aria-hidden="true" />Anterior
      </Button>
      {next !== null && <Button type="button" disabled={locked} onClick={handleNext}
        className="h-auto min-h-11 min-w-0 max-w-full whitespace-normal text-center">
        <span>Continuar: {REVIEW_STEP_LABELS[next]}</span><ChevronRight aria-hidden="true" />
      </Button>}
      {current === 'summary' && <Button type="button" variant="default" className="min-h-11" loading={submitting}
        disabled={locked} onClick={openSubmit}>Revisar y registrar</Button>}
    </div>}>
    <div data-slot="review-wizard-content" className="space-y-4" onKeyDown={handleKeyDown}>
      {types.isError || (!state.hydrated && state.draftQuery.isError) ? <Alert variant="destructive">
        <AlertTitle>No se pudo cargar el borrador o los tipos de observación</AlertTitle>
        <AlertDescription>
          <p>Intenta nuevamente para continuar con tu borrador.</p>
          <Button type="button" variant="outline" className="min-h-11" onClick={() => {
            if (types.isError) void types.refetch()
            if (state.draftQuery.isError) void state.draftQuery.refetch()
          }}>Reintentar</Button>
        </AlertDescription>
      </Alert> : !state.hydrated ? <Skeleton role="status" className="h-40 w-full"><span className="sr-only">Cargando borrador…</span></Skeleton> : <form
        data-slot="review-wizard-form" noValidate onSubmit={(event) => event.preventDefault()} className="space-y-4">
        {state.saveFailed && <Alert className="bg-warning-soft text-warning-foreground">
          <AlertTitle>No se pudo guardar el borrador</AlertTitle>
          <AlertDescription className="text-inherit">Se reintentará al seguir editando. Conserva esta pestaña abierta para no perder los cambios.</AlertDescription>
        </Alert>}
        {suggestions.isError && <Alert>
          <AlertDescription>No se pudieron cargar los documentos frecuentes. Puedes escribir sus nombres en «Otro documento».</AlertDescription>
        </Alert>}
        <section aria-labelledby="review-step-title" className="space-y-3">
          <p role="status" className="sr-only">Paso {index + 1} de {REVIEW_STEP_ORDER.length}</p>
          <h2 id="review-step-title" ref={headingRef} tabIndex={-1}
            className="text-section font-semibold focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2">{REVIEW_STEP_LABELS[current]}</h2>
          <fieldset disabled={locked} inert={locked} className="min-w-0 space-y-4">
            {current === 'observations' && <ReviewObservationsStep committee={source.committee} observations={state.observations} observationTypes={types.data ?? []}
              showErrors={showErrors} expandedCount={expandedCount}
              onUpdate={state.updateObservation} />}
            {current === 'requests' && <ReviewRequestsStep observations={state.observations} observationTypes={types.data ?? []}
              documents={source.documents} suggestions={suggestions.data ?? []} showErrors={showErrors}
              onUpdate={state.updateObservation} onEditObservation={() => state.goTo('observations')} />}
            {current === 'report' && <ReviewReportStep report={state.report} uploading={reportBusy} error={reportError}
              onUpload={(file) => { void changeReport(file) }} onRemove={() => { void changeReport(null) }}
              load={() => downloadReviewDraftReport(source.protocolId, source.committee)} />}
            {current === 'summary' && <ReviewSummaryStep observations={state.observations} observationTypes={types.data ?? []}
              documents={source.documents} report={state.report} expandedCount={expandedCount} onEdit={goTo} />}
          </fieldset>
        </section>
        {formError && <FormAlert>{formError}</FormAlert>}
      </form>}
    </div>
    {confirmOpen && <ConfirmDialog open onClose={() => { if (!submitLock.current) setConfirmOpen(false) }}
      onConfirm={() => { void confirmSubmit() }} loading={submitting} title="Confirmar registro de observaciones"
      confirmLabel="Registrar observaciones" tone="brand" description={<div className="space-y-2">
        <p>Se registrarán {expandedCount} observaciones del comité {source.committee}.</p>
        <p>Se notificará al equipo investigador con las observaciones y el informe adjunto, si lo agregaste.</p>
      </div>} />}
    {exitOpen && <ReviewWizardExitDialog saving={exiting} error={exitError} onClose={() => { if (!exitLock.current) setExitOpen(false) }}
      onSave={() => { void leave(false) }} onDiscard={() => { void leave(true) }} />}
  </FocusLayout>
}
