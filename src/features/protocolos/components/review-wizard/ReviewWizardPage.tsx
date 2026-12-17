import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Alert, Button, Icon, Skeleton, Stack } from '@hrl/core-ui'
import { FocusLayout } from '@/components/layout/FocusLayout'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormStepper } from '@/components/shared/form-stepper'
import { WizardFooter } from '@/components/shared/WizardFooter'
import { downloadReviewDraftReport } from '@/api/review-drafts'
import { useObservationTypes } from '@/hooks/useObservationTypes'
import { useAvailableRequestableDocuments } from '@/hooks/useRequestableDocuments'
import { notify } from '@/lib/notify'
import { ApiError } from '@/types/common'
import { AutosaveBadge } from '@/features/protocolos/components/AutosaveBadge'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { expandedObservationCount, expandObservations, OBSERVE_BLOCK_MESSAGE, stepObservationsError, validateWizardObservations, requestedDocumentsCapacity, requestedDocumentsCapacityMessage } from '@/features/protocolos/components/review-wizard-model'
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

/** Miga raíz del asistente: el comité usa «Protocolos del comité», como la evaluación. */
const protocolsCrumbLabel = (path: string): string => path.startsWith('/comite') ? 'Protocolos del comité' : 'Protocolos'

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
  return <FocusLayout breadcrumbs={[{ label: protocolsCrumbLabel(backTo), to: backTo }, { label: editing ? 'Editar dictamen' : 'Observar' }]}
    onNavigateCrumb={(to) => navigate(to)} onExit={() => navigate(backTo)}>
    <Stack data-slot="review-wizard-status" gap={4}>
      {status === 'loading' ? <div role="status" data-slot="skeleton"><span className="ex-protocolo-sr-only">Cargando…</span><Skeleton height="10rem" /></div> : <>
        {status === 'error' && <Alert tone="error" title={editing ? 'No se pudo cargar el dictamen' : 'No se pudo cargar la observación'}>
          Intenta nuevamente en unos minutos.
        </Alert>}
        {status === 'not-found' && <Alert tone="error" title="Protocolo no encontrado" />}
        {/* hrl-nativo: los avisos informativos del kit usan status; se conserva alert. */}
        {status === 'not-editable' && <div role="alert" data-slot="alert" className="ex-review-page__notice"><div data-slot="alert-title">No se puede editar este dictamen</div><div data-slot="alert-description">El dictamen no existe, no tiene observaciones pendientes o no tienes permiso para editarlo.</div></div>}
        {status === 'not-available' && <div role="alert" data-slot="alert" className="ex-review-page__notice">
          <div data-slot="alert-title">Observación no disponible</div>
          <div data-slot="alert-description">Este protocolo no admite observaciones en este momento o no tienes permiso para registrarlas.</div>
        </div>}
        {status === 'observe-blocked' && <div role="alert" data-slot="alert" className="ex-review-page__notice">
          <div data-slot="alert-title">Observación no disponible</div>
          <div data-slot="alert-description">{OBSERVE_BLOCK_MESSAGE}</div>
        </div>}
        <Button type="button" tone="ghost" className="ex-review-action" onClick={() => navigate(backTo)}>Volver</Button>
      </>}
    </Stack>
  </FocusLayout>
}

const REVIEW_STEP_DESCRIPTIONS: Record<ReviewStepId, string> = {
  observations: 'Define el tipo de observación y detalla qué debe corregir o aclarar el investigador.',
  requests: 'Opcional: solicita modificar archivos existentes o incorporar documentos nuevos.',
  report: 'Opcional: adjunta un informe en PDF, Word o imagen como respaldo del dictamen.',
  summary: 'Revisa los datos antes de registrar la observación y notificar al investigador.',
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
  const [errorStep, setErrorStep] = useState<ReviewStepId | null>(null)
  const [serverErrorStep, setServerErrorStep] = useState<ReviewStepId | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(state.step)
  const current = state.step
  const showErrors = errorStep === current
  const index = REVIEW_STEP_ORDER.indexOf(current)
  const maxIndex = REVIEW_STEP_ORDER.indexOf(state.maxStep)
  const next = nextReviewStep(current)
  const prev = prevReviewStep(current)
  const reportBusy = state.uploadingReport || state.removingReport
  const busy = submitting || exiting || reportBusy
  const locked = busy || confirmOpen || exitOpen || !state.hydrated || types.isError
  const observationsError = validateWizardObservations(state.observations, source.blocklist)
  const stepRequirementsError = stepObservationsError(state.observations, source.blocklist)
  const requestedCount = state.observations.reduce((count, observation) => count + (observation.addDocuments ? observation.requestedDocuments.length : 0), 0)
  const documentCapacity = requestedDocumentsCapacity({
    existing: source.existing.length,
    pending: source.pendingRequests.length,
    requested: requestedCount,
  })
  const attachmentError = documentCapacity.exceeds
    ? `No puedes superar ${documentCapacity.max} adjuntos. ${requestedDocumentsCapacityMessage(documentCapacity)}`
    : null
  const validity = {
    observations: reviewStepValidity({ step: 'observations', observations: state.observations, blocklist: source.blocklist }),
    requests: reviewStepValidity({ step: 'requests', observations: state.observations, blocklist: source.blocklist, attachmentError }),
    report: reviewStepValidity({ step: 'report', observations: state.observations, blocklist: source.blocklist }),
    summary: reviewStepValidity({ step: 'summary', observations: state.observations, blocklist: source.blocklist, attachmentError }),
  }
  const expandedCount = expandedObservationCount(state.observations)
  const stepperStates = reviewStepperStates({ current, maxStep: state.maxStep, validity, serverErrorStep })

  /**
   * Mensaje del banner: los requisitos que no se ven con el asterisco ni con el campo vacío
   * (nombres bloqueados o repetidos y límites de cantidad) se muestran siempre, porque el botón
   * principal queda deshabilitado mientras existan. En Resumen no hay campos visibles y se
   * conserva el detalle completo.
   */
  const stepError = current === 'summary' ? (attachmentError ?? observationsError) : (attachmentError ?? stepRequirementsError)
  const bannerError = formError ?? stepError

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
    setErrorStep(step)
    return validity[step] !== 'invalid'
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
        setErrorStep(step)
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
    breadcrumbs={[{ label: protocolsCrumbLabel(backTo), to: backTo }, { label: `Protocolo ${source.expedientNumber}`, to: source.detailPath }, { label: 'Observar' }]}
    onNavigateCrumb={openExit} onExit={() => openExit()} exitDisabled={busy || confirmOpen}
    status={<AutosaveBadge savedAt={state.savedAt?.toISOString() ?? null} storageFailed={state.saveFailed} paused={false} />}
    aside={<FormStepper label="Pasos de la observación" activeId={current}
      steps={stepperStates.map((step, stepIndex) => ({ ...step, label: REVIEW_STEP_LABELS[step.id], disabled: locked || stepIndex > maxIndex }))}
      onSelect={(id) => {
        const step = REVIEW_STEP_ORDER.find((step) => step === id)
        if (step && REVIEW_STEP_ORDER.indexOf(step) <= maxIndex) goTo(step)
      }} />}
    footer={<WizardFooter onPrevious={prev !== null ? () => goTo(prev) : undefined} previousDisabled={locked}>
      {next !== null && <Button type="button" tone="cta" disabled={locked || validity[current] === 'invalid'} onClick={handleNext}>
        <span>Continuar: {REVIEW_STEP_LABELS[next]}</span><Icon name="sh-chevron" />
      </Button>}
      {current === 'summary' && <Button type="button" tone="cta" loading={submitting} loadingText="Revisar y registrar"
        disabled={locked || validity.summary === 'invalid'} onClick={openSubmit}>Revisar y registrar</Button>}
    </WizardFooter>}>
    <Stack data-slot="review-wizard-content" gap={4} onKeyDown={handleKeyDown}>
      {types.isError || (!state.hydrated && state.draftQuery.isError) ? <Alert tone="error"
        title="No se pudo cargar el borrador o los tipos de observación"
        action={<Button type="button" tone="ghost" className="ex-review-action" onClick={() => {
            if (types.isError) void types.refetch()
            if (state.draftQuery.isError) void state.draftQuery.refetch()
          }}>Reintentar</Button>}>
        Intenta nuevamente para continuar con tu borrador.
      </Alert> : !state.hydrated ? <div role="status" data-slot="skeleton"><span className="ex-protocolo-sr-only">Cargando borrador…</span><Skeleton height="10rem" /></div> : <form
        data-slot="review-wizard-form" noValidate onSubmit={(event) => event.preventDefault()} className="ex-review-page__form">
        {/* hrl-nativo: se conserva role alert en los avisos no destructivos. */}
        {state.saveFailed && <div role="alert" data-slot="alert" className="ex-review-page__notice ex-review-page__save-warning">
          <div data-slot="alert-title">No se pudo guardar el borrador</div>
          <div data-slot="alert-description">Se reintentará al seguir editando. Conserva esta pestaña abierta para no perder los cambios.</div>
        </div>}
        {suggestions.isError && <div role="alert" data-slot="alert" className="ex-review-page__notice">
          <div data-slot="alert-description">No se pudieron cargar los documentos frecuentes. Puedes escribir sus nombres en «Otro documento».</div>
        </div>}
        <Stack as="section" gap={4} aria-labelledby="review-step-title">
          <p role="status" className="ex-protocolo-sr-only">Paso {index + 1} de {REVIEW_STEP_ORDER.length}</p>
          <header className="ex-review-page__step-header">
            <h2 id="review-step-title" ref={headingRef} tabIndex={-1}
              className="ex-review-page__title">{REVIEW_STEP_LABELS[current]}</h2>
            <p className="ex-review-page__description">{REVIEW_STEP_DESCRIPTIONS[current]}</p>
          </header>
          {bannerError && <FormAlert>{bannerError}</FormAlert>}
          <fieldset disabled={locked} inert={locked} className="ex-review-page__fieldset">
            {current === 'observations' && <ReviewObservationsStep committee={source.committee} observations={state.observations} observationTypes={types.data ?? []}
              showErrors={showErrors} expandedCount={expandedCount}
              onUpdate={state.updateObservation} />}
            {current === 'requests' && <ReviewRequestsStep observations={state.observations}
              documents={source.documents} suggestions={suggestions.data ?? []} showErrors={showErrors}
              existing={source.existing} pendingNames={source.pendingRequests.map((request) => request.name)}
              onUpdate={(key, patch) => {
                if ('modifyDocuments' in patch || 'addDocuments' in patch) setErrorStep(null)
                state.updateObservation(key, patch)
              }} />}
            {current === 'report' && <ReviewReportStep report={state.report} uploading={reportBusy} error={reportError}
              onUpload={(file) => { void changeReport(file) }} onRemove={() => { void changeReport(null) }}
              load={() => downloadReviewDraftReport(source.protocolId, source.committee)} />}
            {current === 'summary' && <ReviewSummaryStep observations={state.observations} observationTypes={types.data ?? []}
              documents={source.documents} report={state.report} loadReport={() => downloadReviewDraftReport(source.protocolId, source.committee)} expandedCount={expandedCount} onEdit={goTo} />}
          </fieldset>
        </Stack>
      </form>}
    </Stack>
    {confirmOpen && <ConfirmDialog open onClose={() => { if (!submitLock.current) setConfirmOpen(false) }}
      onConfirm={() => { void confirmSubmit() }} loading={submitting} title="Confirmar registro de observaciones"
      confirmLabel="Registrar observaciones" tone="brand" description={<Stack gap={2} className="ex-review-page__confirmation">
        <p>{expandedCount <= 1
          ? <>Se registrará 1 observación del comité {source.committee}.</>
          : <>Se registrará la observación del comité {source.committee} con {expandedCount} solicitudes de documento asociadas.</>}
        </p>
        <p>Se notificará al equipo investigador con las observaciones y el informe adjunto, si lo agregaste.</p>
      </Stack>} />}
    {exitOpen && <ReviewWizardExitDialog saving={exiting} error={exitError} onClose={() => { if (!exitLock.current) setExitOpen(false) }}
      onSave={() => { void leave(false) }} onDiscard={() => { void leave(true) }} />}
  </FocusLayout>
}
