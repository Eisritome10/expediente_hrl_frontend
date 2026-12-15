import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Alert, Button, Icon, Skeleton, Stack } from '@hrl/core-ui'
import { FocusLayout } from '@/components/layout/FocusLayout'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FormStepper } from '@/components/shared/form-stepper'
import { WizardFooter } from '@/components/shared/WizardFooter'
import { FormAlert } from '@/components/shared/FormAlert'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { notify } from '@/lib/notify'
import { ApiError } from '@/types/common'
import { useAuth } from '@/hooks/useAuth'
import { allowedRegisterResolutions } from '../protocol-correction-submissions'
import { AutosaveBadge } from '@/features/protocolos/components/AutosaveBadge'
import { useCorrectionWizardSource, type WizardSource, type WizardSourceResult } from '@/features/protocolos/hooks/useCorrectionWizardSource'
import { useCorrectionDraftMutations } from '@/features/protocolos/hooks/useCorrectionDraft'
import { useCorrectionWizardState } from '@/features/protocolos/hooks/useCorrectionWizardState'
import { useCorrectionLineOptions } from '@/features/protocolos/hooks/useCorrectionLineOptions'
import {
  CORRECTION_STEP_LABELS,
  clampStep,
  correctionProgress,
  correctionShortcut,
  correctionStepValidity,
  correctionStepperStates,
  nextStep,
  nextStepLabel,
  stepApplies,
  prevStep,
  stepForErrorCode,
  type CorrectionStepId,
  type StepValidity,
} from '@/features/protocolos/components/correction-wizard-steps'
import {
  correctionDetailForSubmit,
  dataChangeRows,
  draftFilesToEntries,
  staleDraftFileIds,
  uncoveredDocumentTasks,
} from '@/features/protocolos/components/correction-wizard-payload'
import { groupWizardObservations, wizardDocumentSlots } from '../correction-wizard-tasks'
import { pendingReservations, requiresCorrectionFiles, validateCorrectionEntries } from '@/features/protocolos/components/correction-submission-files'
import { buildProposedData, validateProposedDraft } from '@/features/protocolos/components/protocol-editable-fields'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { CorrectionTasksStep } from '@/features/protocolos/components/correction-wizard/CorrectionTasksStep'
import { CorrectionDataStep } from '@/features/protocolos/components/correction-wizard/CorrectionDataStep'
import { CorrectionDocumentsStep } from '@/features/protocolos/components/correction-wizard/CorrectionDocumentsStep'
import { CorrectionDetailField } from '@/features/protocolos/components/correction-wizard/CorrectionDetailField'
import { CorrectionSummaryStep } from '@/features/protocolos/components/correction-wizard/CorrectionSummaryStep'
import { CorrectionWizardExitDialog } from '@/features/protocolos/components/correction-wizard/CorrectionWizardExitDialog'
import { readCorrectionDraft } from '@/features/protocolos/components/protocol-correction-draft'

type WizardStatus = Exclude<WizardSourceResult['status'], 'ready'>

export function CorrectionWizardPage({ scope, committee = false }: { scope: ProtocolFilesScope; committee?: boolean }) {
  const { id } = useParams<{ id: string }>()
  const [params] = useSearchParams()
  const urlObservationId = params.get('observacion')
  const result = useCorrectionWizardSource(scope, id, committee)
  const backTo = scope === 'mine' ? '/mis-protocolos' : committee ? '/comite' : '/protocolos'

  if (result.status !== 'ready') return <WizardStatusScreen status={result.status} backTo={backTo} />

  return <CorrectionWizard key={result.source.protocolId} source={result.source} scope={scope} committee={committee} urlObservationId={urlObservationId} />
}

function WizardStatusScreen({ status, backTo }: { status: WizardStatus; backTo: string }) {
  const navigate = useNavigate()
  const rootLabel = backTo === '/mis-protocolos' ? 'Mis protocolos' : 'Protocolos'

  return (
    <FocusLayout
      breadcrumbs={[{ label: rootLabel, to: backTo }, { label: 'Subsanar' }]}
      onNavigateCrumb={(to) => navigate(to)}
      onExit={() => navigate(backTo)}
    >
      <Stack gap={4} data-slot="correction-wizard-status" className="ex-correction-page">
        {status === 'loading' ? (
          <div role="status" data-slot="skeleton">
            <span className="ex-protocolo-sr-only">Cargando…</span>
            <Skeleton height="10rem" />
          </div>
        ) : (
          <>
            {status === 'error' && (
              <div data-slot="alert"><Alert tone="error" title={<span data-slot="alert-title">No se pudo cargar la subsanación</span>}>
                <span data-slot="alert-description">Intenta nuevamente en unos minutos.</span>
              </Alert></div>
            )}
            {status === 'not-found' && (
              <div data-slot="alert"><Alert tone="error" title={<span data-slot="alert-title">Protocolo no encontrado</span>}>
              </Alert></div>
            )}
            {status === 'not-available' && (
              /* hrl-nativo: Alert informativo fija status; se conserva el role alert original. */
              <Stack gap={1} role="alert" data-slot="alert" className="ex-correction-notice">
                <h2 data-slot="alert-title" className="ex-correction-notice__title">Subsanación no disponible</h2>
                <p data-slot="alert-description" className="ex-correction-message">Este protocolo no admite subsanaciones en este momento o no tienes permiso para registrarlas.</p>
              </Stack>
            )}
            <Button type="button" tone="ghost" className="ex-correction-page__back" onClick={() => navigate(backTo)}>
              Volver
            </Button>
          </>
        )}
      </Stack>
    </FocusLayout>
  )
}

function CorrectionWizard({ source, scope, committee, urlObservationId }: {
  source: WizardSource
  scope: ProtocolFilesScope
  committee: boolean
  urlObservationId?: string | null
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const roles = [...(user?.roles ?? []), ...(user?.role ? [user.role] : [])]
  const canAccept = source.canAccept && allowedRegisterResolutions(roles).includes('ACCEPTED')
  const [legacyDraft] = useState(() => scope === 'staff' ? readCorrectionDraft(location.state) : undefined)
  const state = useCorrectionWizardState({ source, scope, urlObservationId, legacyDraft })
  useEffect(() => {
    if (legacyDraft && state.savedAt) {
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null })
    }
  }, [legacyDraft, state.savedAt, location.pathname, location.search, navigate])
  const { submit } = useCorrectionDraftMutations(source.protocolId, scope)
  const submitLock = useRef(false)
  const [submitting, setSubmitting] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [exitOpen, setExitOpen] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [exitError, setExitError] = useState<string | null>(null)
  const [draftFilesBusy, setDraftFilesBusy] = useState(false)
  const exitPath = useRef(source.detailPath)
  const needsLines = state.dataFields.some((field) => field === 'hrlResearchLineId' || field === 'meta2030ResearchLineId')
  const lineOptions = useCorrectionLineOptions(scope, source.protocolId, needsLines)
  const lineNames: Record<string, string> = {}
  if (lineOptions.options) {
    for (const line of [...lineOptions.options.hrl, ...lineOptions.options.meta2030]) lineNames[line.id] = line.name
  }
  const dataRows = dataChangeRows(source.values, state.values, state.dataFields, lineNames)

  const reservations = pendingReservations(source.submissions)
  const requiresFiles = requiresCorrectionFiles(state.selected)
  const draftFiles = state.draftFiles
  const staleIds = staleDraftFileIds(draftFiles, source.currentFiles)
  const uncovered = uncoveredDocumentTasks(state.selected, draftFiles, source.currentFiles)
  const uncoveredReplace = uncovered.filter((task) => task.kind === 'REPLACE').length
  const uncoveredAdd = uncovered.filter((task) => task.kind === 'ADD').length
  const documentsError = validateCorrectionEntries({
    entries: draftFilesToEntries(draftFiles),
    requiresFiles,
    currentFiles: source.currentFiles,
    attachedDocuments: source.attachedDocuments,
    reservations,
  })
  const slots = wizardDocumentSlots(groupWizardObservations(state.selected), draftFiles)
  const staleTarget = slots.replace.some((slot) => slot.document.superseded
    || !source.currentFiles.some((file) => file.id === slot.document.fileId && file.current))
  const changedData = buildProposedData(source.values, state.values, state.dataFields)
  const dataError = changedData ? validateProposedDraft(state.values, Object.keys(changedData)) : null
  const effectiveResolution = scope === 'staff'
    ? (state.resolution === 'ACCEPTED' && !canAccept ? 'IN_REVIEW' : state.resolution ?? 'IN_REVIEW')
    : null

  const validity: Record<CorrectionStepId, StepValidity> = {
    selection: 'valid',
    data: 'valid',
    replace: 'valid',
    add: 'valid',
    summary: 'valid',
  }
  const stepsToValidate = state.visibleSteps.includes('summary')
    ? state.visibleSteps
    : ([...state.visibleSteps, 'summary'] as const)
  for (const step of stepsToValidate) {
    const action = step === 'replace' ? 'REPLACE' : step === 'add' ? 'ADD' : null
    const stepFiles = action ? draftFiles.filter((file) => file.action === action) : draftFiles
    const stepDocumentsError = action ? validateCorrectionEntries({
      entries: draftFilesToEntries(stepFiles), requiresFiles: false,
      currentFiles: source.currentFiles, attachedDocuments: source.attachedDocuments, reservations,
    }) : documentsError
    validity[step] = !stepApplies(step, state.selected, scope) ? 'valid' : correctionStepValidity({
      step,
      selectedCount: groupWizardObservations(state.selected).length,
      dataError,
      filesInvalid: stepDocumentsError !== null || slots.unassigned.length > 0
        || ((step === 'replace' || step === 'summary') && staleTarget),
      uncoveredTasks: step === 'replace' ? uncoveredReplace
        : step === 'add' ? uncoveredAdd
        : uncovered.length,
      detail: state.detail,
    })
  }

  // Motivo concreto por el que el resumen queda inválido; sigue el orden de correctionStepValidity('summary').
  const summaryReason: string | null = validity.summary !== 'invalid' ? null : (() => {
    if (groupWizardObservations(state.selected).length !== 1) return 'Elige una observación para continuar.'
    if (state.detail.trim().length > 2000) return 'El detalle supera los 2000 caracteres.'
    if (dataError) return dataError
    if (documentsError !== null) return documentsError
    if (staleTarget) return 'Hay un documento a reemplazar que ya no está vigente. Quítalo o cámbialo para continuar.'
    if (slots.unassigned.length > 0) return `${slots.unassigned.length} archivo(s) no coinciden con un documento pedido por la observación. Quítalo o cámbialo para continuar.`
    return 'Revisa los pasos marcados con error para continuar.'
  })()

  const [serverErrorStep, setServerErrorStep] = useState<CorrectionStepId | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const current = clampStep(state.step, state.visibleSteps)
  const applies = stepApplies(current, state.selected, scope)
  const index = state.visibleSteps.indexOf(current)
  const total = state.visibleSteps.length
  const maxIndex = state.visibleSteps.indexOf(clampStep(state.maxStep, state.visibleSteps))
  const next = nextStep(current, state.visibleSteps)
  const isLast = next === null
  const prev = prevStep(current, state.visibleSteps)
  const busy = submitting || exiting || draftFilesBusy

  // Motivo puntual del botón deshabilitado; se oculta cuando el paso es válido.
  const hintId = useId()
  const missingDocumentHint = (): string | null => {
    if (current !== 'replace' && current !== 'add') return null
    const missing = current === 'replace'
      ? slots.replace.filter((s) => s.file === null).length
      : slots.add.filter((s) => s.file === null).length
    if (missing === 0) return null
    return missing === 1
      ? 'Falta 1 documento por cargar'
      : `Faltan ${missing} documentos por cargar`
  }
  const stepHint: string | null = (() => {
    if (busy) return null
    if (isLast) {
      const missingHint = missingDocumentHint()
      if (missingHint) return missingHint
      if (validity.summary === 'valid') return null
      return summaryReason ?? null
    }
    if (next === null || validity[current] === 'valid') return null
    return missingDocumentHint()
  })()

  // El paso de documentos eleva su estado de ocupado; el aviso del navegador
  // debe sobrevivir al desmontaje de ese paso.
  useEffect(() => {
    if (!draftFilesBusy) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [draftFilesBusy])

  const headingRef = useRef<HTMLHeadingElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const previousStep = useRef(current)
  useLayoutEffect(() => {
    if (previousStep.current === current) return
    const frame = requestAnimationFrame(() => {
      previousStep.current = current
      headingRef.current?.focus({ preventScroll: true })
      headingRef.current?.closest('main')?.scrollTo({ top: 0, behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [current])

  const stepErrorMessage = (step: CorrectionStepId): string | null => {
    if (step === 'selection') return 'Elige una observación para continuar.'
    if (step === 'data') return dataError
    if (step === 'replace' || step === 'add') return documentsError ?? 'Hay archivos que ya no se pueden aplicar. Quítalos o cámbialos para continuar.'
    return state.selectedIds.length === 0
      ? 'Elige una observación para continuar.'
      : 'Describe la corrección en el detalle (máximo 2000 caracteres).'
  }

  // Los atajos respetan el estado ocupado y la validez del paso actual.
  const handleKeyDown = (event: Parameters<typeof state.onKeyDown>[0]) => {
    if (busy) return
    const shortcut = correctionShortcut(event)
    if (validity[current] !== 'valid' && shortcut === 'next') return
    if ((shortcut === 'next' && next !== null) || (shortcut === 'prev' && prev !== null)) setServerErrorStep(null)
    state.onKeyDown(event)
  }

  const handleNext = () => {
    if (validity[current] !== 'valid') {
      setFormError(stepErrorMessage(current))
      return
    }
    setFormError(null)
    setServerErrorStep(null)
    state.goNext()
  }

  const handlePrev = () => {
    setFormError(null)
    setServerErrorStep(null)
    state.goPrev()
  }

  const openSubmit = () => {
    if (submitLock.current || busy) return
    const stepsToValidate = state.visibleSteps.includes('summary')
    ? state.visibleSteps
    : ([...state.visibleSteps, 'summary'] as const)
  for (const step of stepsToValidate) {
      if (validity[step] === 'invalid') {
        setFormError(stepErrorMessage(step))
        setServerErrorStep(null)
        state.goTo(step)
        return
      }
    }
    if (state.visibleSteps.length === 1 && validity.summary === 'invalid') {
      setFormError(summaryReason ?? stepErrorMessage(current))
      setServerErrorStep(null)
      return
    }
    if (!stepApplies('replace', state.selected) && !stepApplies('add', state.selected) && (documentsError !== null || staleIds.length > 0)) {
      setFormError(stepErrorMessage('replace'))
      setServerErrorStep(null)
      state.goTo('summary')
      return
    }
    setFormError(null)
    setConfirmOpen(true)
  }

  const confirmSubmit = async () => {
    if (submitLock.current || submitting) return
    submitLock.current = true
    setSubmitting(true)
    setFormError(null)
    try {
      // El envío lleva el payload completo; flush evita que un autoguardado en vuelo recree el borrador.
      await state.flush()
      const proposedData = buildProposedData(source.values, state.values, state.dataFields)
      await submit.mutateAsync({
        detail: correctionDetailForSubmit(state.detail),
        observationIds: [...state.selectedIds],
        proposedData,
        resolution: scope === 'staff' ? (effectiveResolution ?? 'IN_REVIEW') : undefined,
      })
      notify.success(scope === 'mine' ? 'Subsanación enviada.' : 'Subsanación registrada.')
      navigate(source.detailPath)
    } catch (error) {
      setConfirmOpen(false)
      const code = error instanceof ApiError ? error.body?.code : undefined
      setFormError(error instanceof TypeError
        ? 'No se pudo conectar con el servidor. Tu borrador se conserva.'
        : getProtocolErrorMessage(error))
      const mappedStep = stepForErrorCode(code)
      const step = mappedStep === 'replace'
        ? (current === 'add' ? 'add' : state.visibleSteps.includes('replace') ? 'replace' : state.visibleSteps.includes('add') ? 'add' : 'summary')
        : mappedStep
      if (step !== null && state.visibleSteps.includes(step)) {
        setServerErrorStep(step)
        state.goTo(step)
      }
    } finally {
      submitLock.current = false
      setSubmitting(false)
    }
  }

  const openExit = (path?: string) => {
    if (busy || submitLock.current) return
    exitPath.current = path ?? source.detailPath
    setExitError(null)
    setExitOpen(true)
  }

  const saveAndExit = async () => {
    setExiting(true)
    setExitError(null)
    try {
      const ok = await state.flush()
      if (ok) {
        notify.success('Borrador guardado.')
        navigate(exitPath.current)
      } else {
        setExitError('No se pudo guardar el borrador. Intenta nuevamente antes de salir.')
      }
    } catch {
      setExitError('No se pudo guardar el borrador. Intenta nuevamente antes de salir.')
    } finally {
      setExiting(false)
    }
  }

  const discardAndExit = async () => {
    setExiting(true)
    setExitError(null)
    try {
      await state.discardDraft()
      navigate(exitPath.current)
    } catch {
      setExitError('No se pudo descartar el borrador. Intenta nuevamente antes de salir.')
    } finally {
      setExiting(false)
    }
  }

  const breadcrumbs = scope === 'mine'
    ? [
        { label: 'Mis protocolos', to: '/mis-protocolos' },
        { label: `Protocolo ${source.expedientNumber}`, to: source.detailPath },
        { label: 'Subsanar' },
      ]
    : [
        { label: 'Protocolos', to: committee ? '/comite/protocolos' : '/protocolos' },
        { label: `Protocolo ${source.expedientNumber}`, to: source.detailPath },
        { label: 'Subsanar' },
      ]

  const stepperStates = correctionStepperStates({
    visible: state.visibleSteps,
    current,
    maxStep: state.maxStep,
    validity,
    serverErrorStep,
  })

  return (
    <FocusLayout
      breadcrumbs={breadcrumbs}
      onNavigateCrumb={(to) => openExit(to)}
      onExit={() => openExit()}
      exitDisabled={busy}
      status={<AutosaveBadge savedAt={state.savedAt ? state.savedAt.toISOString() : null} storageFailed={state.saveFailed} paused={false} />}
      aside={state.visibleSteps.length > 1 ? <FormStepper
        label="Pasos de la subsanación"
        percent={correctionProgress({ current, visible: state.visibleSteps, currentValidity: validity[current] })}
        steps={stepperStates.map((step, visibleIndex) => ({
          id: step.id,
          label: CORRECTION_STEP_LABELS[step.id],
          state: step.state,
          disabled: busy || visibleIndex > maxIndex || (visibleIndex > index && state.visibleSteps.slice(0, visibleIndex).some((id) => validity[id] !== 'valid')),
        }))}
        activeId={current}
        onSelect={(id) => {
          const targetIndex = state.visibleSteps.findIndex((step) => step === id)
          if (targetIndex >= 0 && targetIndex <= maxIndex && id !== current
            && (targetIndex < index || state.visibleSteps.slice(0, targetIndex).every((step) => validity[step] === 'valid'))) {
            setFormError(null)
            setServerErrorStep(null)
            state.goTo(state.visibleSteps[targetIndex])
          }
        }}
      /> : undefined}
      footer={
        <div data-slot="correction-wizard-footer">
          <WizardFooter
            onPrevious={prev === null ? undefined : handlePrev}
            previousDisabled={busy}
            hint={stepHint ? <span id={hintId}>{stepHint}</span> : undefined}
          >
            <Stack direction="row" wrap align="center" gap={2} data-slot="correction-wizard-actions">
              {!isLast && next !== null && (
                <Button type="button" tone="cta" onClick={handleNext} disabled={busy || next === null || validity[current] !== 'valid'}
                  aria-describedby={stepHint ? hintId : undefined}>
                  <span>{nextStepLabel(next)}</span>
                  <Icon name="sh-chevron" />
                </Button>
              )}
              {isLast && (
                <Button type="button" tone="cta" loading={submitting}
                  loadingText={scope === 'mine' ? 'Enviar subsanación' : 'Registrar subsanación'}
                  aria-describedby={stepHint ? hintId : undefined}
                  disabled={busy || validity.summary === 'invalid'} onClick={openSubmit}>
                  {scope === 'mine' ? 'Enviar subsanación' : 'Registrar subsanación'}
                </Button>
              )}
            </Stack>
          </WizardFooter>
        </div>
      }
    >
      <Stack gap={4} data-slot="correction-wizard-content" className="ex-correction-page" onKeyDown={handleKeyDown}>
        {!state.hydrated ? (
          <div role="status" data-slot="skeleton">
            <span className="ex-protocolo-sr-only">Cargando borrador…</span>
            <Skeleton height="10rem" />
          </div>
        ) : (
          /* hrl-nativo: los tipos de Stack no declaran noValidate; se conserva el formulario nativo. */
          <form data-slot="correction-wizard-form" onSubmit={(event) => event.preventDefault()} noValidate className="ex-correction-page__form">
            {state.saveFailed && (
              /* hrl-nativo: Alert de aviso fija status; se conserva alert y el color de advertencia. */
              <Stack gap={1} role="alert" data-slot="alert" className="ex-correction-notice ex-correction-page__save-warning">
                <h2 data-slot="alert-title" className="ex-correction-notice__title">No se pudo guardar el borrador</h2>
                <p data-slot="alert-description" className="ex-correction-message">
                  Se reintentará al seguir editando. Conserva esta pestaña abierta para no perder los cambios.
                </p>
              </Stack>
            )}
            <Stack as="section" gap={3} aria-labelledby="correction-step-title" className="ex-correction-page__step">
              <p role="status" className="ex-protocolo-sr-only">Paso {index + 1} de {total}</p>
              <h2 id="correction-step-title" ref={headingRef} tabIndex={-1}
                className="ex-correction-page__title ex-protocolo-sr-only">
                {CORRECTION_STEP_LABELS[current]}
              </h2>
              {formError && <FormAlert>{formError}</FormAlert>}
              {scope === 'staff' && current === 'selection' && <p className="ex-correction-metadata">Registras una corrección recibida del investigador por correo u otro medio.</p>}
              {legacyDraft && current === 'selection' && <p className="ex-correction-metadata">Se recuperaron el comentario y los datos compatibles de la edición. Revisa los cambios de datos en el paso Datos.</p>}
              <div ref={panelRef} className="ex-correction-page__panel">
                {!applies && <p className="ex-correction-muted">No aplica a lo seleccionado</p>}
                {current === 'selection' && <CorrectionTasksStep
                  observations={state.observations}
                  selectedIds={state.selectedIds}
                  onChange={state.setSelectedIds}
                  droppedCount={state.restoredDroppedCount}
                  disabled={busy}
                />}
                {current === 'data' && applies && <CorrectionDataStep
                  fields={state.dataFields}
                  original={source.values}
                  draft={state.values}
                  onChange={state.changeValue}
                  lineOptions={lineOptions.options}
                  lineLoading={lineOptions.isPending}
                  lineError={lineOptions.isError}
                  disabled={busy}
                />}
                {((current === 'replace' || current === 'add') && applies || current === 'summary' && slots.unassigned.length > 0) && <CorrectionDocumentsStep
                  key={`${state.selectedIds.join('-')}-${current}`}
                  mode={current === 'replace' ? 'replace' : 'add'}
                  unassignedOnly={current === 'summary'}
                  protocolId={source.protocolId}
                  scope={scope}
                  files={draftFiles}
                  currentFiles={source.currentFiles}
                  reservations={reservations}
                  attachedDocuments={source.attachedDocuments}
                  observations={state.selected}
                  disabled={busy}
                  onBusyChange={setDraftFilesBusy}
                />}
                {isLast && (current === 'add' || current === 'replace') && applies && <CorrectionDetailField
                  detail={state.detail}
                  onDetailChange={state.setDetail}
                  requiresDetailOpen={false}
                  disabled={busy}
                />}
                {current === 'summary' && documentsError && <p role="alert" className="ex-correction-error">{documentsError}</p>}
                {current === 'summary' && <CorrectionSummaryStep
                  observations={state.selected}
                  detail={state.detail}
                  onDetailChange={state.setDetail}
                  dataRows={dataRows}
                  files={draftFiles}
                  currentFiles={source.currentFiles}
                  uncovered={uncovered}
                  staleFileIds={staleIds}
                  scope={scope === 'mine' ? 'researcher' : 'staff'}
                  canAccept={canAccept}
                  resolution={effectiveResolution}
                  onResolutionChange={state.setResolution}
                  disabled={busy}
                />}
              </div>
            </Stack>
          </form>
        )}
      </Stack>

      {confirmOpen && <ConfirmDialog
        open={confirmOpen}
        onClose={() => { if (!submitting && !submitLock.current) setConfirmOpen(false) }}
        onConfirm={() => { void confirmSubmit() }}
        loading={submitting}
        confirmLabel={scope === 'mine' ? 'Enviar' : 'Registrar'}
        cancelTone="ghost"
        tone="brand"
        title={scope === 'mine' ? 'Confirmar envío' : 'Confirmar registro'}
        description={<div className="ex-correction-page__confirmation">
          {scope === 'mine' ? (
            <>
              <p className="ex-correction-page__confirmation-text">
                ¿Confirmas enviar la subsanación de 1 observación?
              </p>
              <p className="ex-correction-page__confirmation-text">Quedará En revisión del comité y no podrás editar este envío.</p>
            </>
          ) : (
            <>
              <p className="ex-correction-page__confirmation-text">Se registrará la subsanación en nombre del investigador principal, a quien se notificará por correo.</p>
              {effectiveResolution === 'ACCEPTED' ? (
                <>
                  <p className="ex-correction-page__confirmation-text">La observación se marcará como corregida.</p>
                  {dataRows.length > 0 && <p className="ex-correction-page__confirmation-text">Los datos propuestos se aplicarán al protocolo.</p>}
                </>
              ) : <p className="ex-correction-page__confirmation-text">Quedará en revisión.</p>}
            </>
          )}
          {uncovered.length > 0 && <p className="ex-correction-page__confirmation-text">Aún hay tareas de documentos sin cubrir; el envío se permite igualmente.</p>}
        </div>}
      />}

      {exitOpen && <CorrectionWizardExitDialog
        saving={exiting}
        error={exitError}
        onClose={() => setExitOpen(false)}
        onSave={() => { void saveAndExit() }}
        onDiscard={() => { void discardAndExit() }}
      />}
    </FocusLayout>
  )
}
