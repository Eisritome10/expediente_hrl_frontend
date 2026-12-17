import { useEffect, useMemo, useRef, useState, type ComponentType, type JSX } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { FormProvider, useWatch, type Path, type SubmitErrorHandler } from 'react-hook-form'
import { Alert, Button, Icon, Skeleton, Stack, cx } from '@hrl/core-ui'
import { FocusLayout } from '@/components/layout/FocusLayout'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormStepper, type FormStepState, type FormStepperStep } from '@/components/shared/form-stepper'
import { WizardFooter } from '@/components/shared/WizardFooter'
import { useAuth } from '@/hooks/useAuth'
import { useProtocol } from '@/features/protocolos/hooks/useProtocols'
import { useAllProtocolReviews } from '@/features/protocolos/hooks/useProtocolReviews'
import {
  useAssessCorrection,
  useAssessCorrectionGroup,
  useProtocolSubmissions,
} from '@/features/protocolos/hooks/useProtocolFiles'
import { useProtocolCorrectionForm } from '@/features/protocolos/hooks/useProtocolCorrectionForm'
import { protocolDetailPath } from '@/features/protocolos/components/protocol-correction-draft'
import { reviewableObservations } from '@/features/protocolos/components/protocol-correction-submissions'
import {
  assessmentScopeForSubmission,
  buildAssessmentIds,
  isAssessmentComplete,
} from '@/features/protocolos/components/submission-assessment-scope'
import { toUpdateProtocolInput } from '@/features/protocolos/components/protocol-correction-payload'
import { validateProtocolFile } from '@/features/protocolos/components/protocol-file-rules'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { ProtocolEditingContext } from '@/features/protocolos/components/steps/editing-context'
import { ExpedienteStep } from '@/features/protocolos/components/steps/ExpedienteStep'
import { EquipoInstitucionStep } from '@/features/protocolos/components/steps/EquipoInstitucionStep'
import { PagoTecnicasStep } from '@/features/protocolos/components/steps/PagoTecnicasStep'
import { DocumentacionStep } from '@/features/protocolos/components/steps/DocumentacionStep'
import type { ProtocolCorrectionFormValues } from '@/features/protocolos/schemas/protocol-correction.schema'
import { protocolStepFields } from '@/features/protocolos/schemas/protocol.schema'
import type { CorrectionSubmission, Protocol, ProtocolReview, SubmissionObservation } from '@/types/entities'
import { AssessmentReviewStep } from './AssessmentReviewStep'
import { AssessmentConfirmStep } from './AssessmentConfirmStep'
import { AssessmentSummaryStep } from './AssessmentSummaryStep'
import { stripEmptyProtocolPatch } from './protocol-patch-preview'

interface EditSectionStep {
  id: 'expediente' | 'equipoInstitucion' | 'pagoTecnicas' | 'documentos'
  label: string
  description: string
  fields: (keyof ProtocolCorrectionFormValues)[]
  Component: ComponentType
}

const STRUCTURE_STEPS: EditSectionStep[] = [
  {
    id: 'expediente',
    label: 'Expediente y líneas',
    description: 'Actualiza título, diseño, líneas de investigación o lugar de ejecución si la observación lo requiere.',
    fields: protocolStepFields.expediente,
    Component: ExpedienteStep,
  },
  {
    id: 'equipoInstitucion',
    label: 'Equipo e institución',
    description: 'Modifica investigadores, asesores, institución o facultad si corresponde.',
    fields: protocolStepFields.equipoInstitucion,
    Component: EquipoInstitucionStep,
  },
  {
    id: 'pagoTecnicas',
    label: 'Pago y técnicas',
    description: 'Edita el propósito de revisión, modalidad, convenio o información de historia clínica.',
    fields: protocolStepFields.pagoTecnicas,
    Component: PagoTecnicasStep,
  },
  {
    id: 'documentos',
    label: 'Documentos adjuntados',
    description: 'Revisa y actualiza los documentos adjuntados o requisitos éticos del expediente.',
    fields: ['ethicsCertificateId', 'ethicsCertificateDate', 'departmentDirectedPermission', ...protocolStepFields.documentos],
    Component: DocumentacionStep,
  },
]

type WizardStepId = 'revisar' | 'reemplazos' | 'agregados' | 'confirm' | EditSectionStep['id']

const REVIEW_STEP_LABEL = 'Revisar'
const CONFIRM_STEP_LABEL = 'Confirmar'

/** Cabecera de cada paso: mismo patrón `ex-review-page__step-header` en todos los tipos. */
function stepHeader(stepId: WizardStepId): { title: string; description: string } {
  if (stepId === 'revisar') {
    return { title: REVIEW_STEP_LABEL, description: 'Comprueba lo que se pidió y lo que envió el investigador.' }
  }
  if (stepId === 'reemplazos') {
    return { title: 'Archivos a reemplazar', description: 'Revisa los documentos que actualizan archivos existentes.' }
  }
  if (stepId === 'agregados') {
    return { title: 'Archivos agregados', description: 'Revisa los nuevos documentos adjuntados y decide la evaluación.' }
  }
  if (stepId === 'confirm') {
    return { title: CONFIRM_STEP_LABEL, description: 'Revisa antes de registrar la evaluación.' }
  }
  const meta = STRUCTURE_STEPS.find((item) => item.id === stepId)!
  return { title: meta.label, description: meta.description }
}

const DEFAULT_ACCEPTED_DETAIL = 'Subsanación aceptada.'
const DECISION_REQUIRED_MESSAGE = 'Elige «Aceptar» o «Rechazar» para continuar.'
const SELECTION_REQUIRED_MESSAGE = 'Debes incluir todas las observaciones requeridas del envío.'
const COMMENT_REQUIRED_MESSAGE = 'Escribe un comentario para rechazar el envío.'

export function AssessmentWizardPage({ committee = false }: { committee?: boolean }): JSX.Element {
  const { id, submissionId } = useParams<{ id: string; submissionId: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const roles = useMemo(
    () => Array.from(new Set([...(user?.roles ?? []), ...(user?.role ? [user.role] : [])])),
    [user],
  )
  const protocolQuery = useProtocol(id ?? null)
  const reviewsQuery = useAllProtocolReviews(id ?? null)
  const submissionsQuery = useProtocolSubmissions(id ?? null, 'staff')
  const detailPath = protocolDetailPath(id ?? '', committee)

  const loading = protocolQuery.isPending || reviewsQuery.isPending || submissionsQuery.isPending
  const isError = protocolQuery.isError || reviewsQuery.isError || submissionsQuery.isError

  const submission = submissionsQuery.data?.find((item) => item.id === submissionId)
  const reviewable = submission && protocolQuery.data
    ? reviewableObservations('staff', submission, protocolQuery.data.status, roles)
    : []

  if (!loading && !isError && protocolQuery.data && submission && reviewable.length > 0) {
    return (
      <AssessmentWizard
        key={`${protocolQuery.data.id}:${submission.id}`}
        protocol={protocolQuery.data}
        reviews={reviewsQuery.data?.data ?? []}
        submission={submission}
        observations={reviewable}
        committee={committee}
        detailPath={detailPath}
      />
    )
  }

  return (
    <FocusLayout
      breadcrumbs={committee
        ? [{ label: 'Protocolos del comité', to: '/comite/protocolos' }, { label: 'Detalle', to: detailPath }, { label: 'Evaluar subsanación' }]
        : [{ label: 'Protocolos', to: '/protocolos' }, { label: 'Detalle', to: detailPath }, { label: 'Evaluar subsanación' }]}
      onNavigateCrumb={(to) => navigate(to)}
      onExit={() => navigate(detailPath)}
    >
      <Stack gap={4} className="ex-wizard-edit">
        {loading ? (
          <Stack gap={3} aria-busy="true">
            <h1 className="ex-wizard-edit__title">Evaluar subsanación</h1>
            <Skeleton height="var(--space-4)" width="33.333%" />
            <Skeleton height="var(--space-4)" width="66.667%" />
          </Stack>
        ) : isError ? (
          <>
            <Alert tone="error">No se pudo cargar la evaluación. Intenta nuevamente en unos minutos.</Alert>
            <Button type="button" tone="plain" className="ex-wizard-action" onClick={() => navigate(detailPath)}>
              Volver al detalle
            </Button>
          </>
        ) : (
          <>
            <h1 className="ex-wizard-edit__title">Evaluación no disponible</h1>
            <Alert tone="info">
              Este envío ya fue evaluado, no pertenece al protocolo o no tienes permiso para dictaminarlo.
            </Alert>
            <Button type="button" tone="plain" className="ex-wizard-action" onClick={() => navigate(detailPath)}>
              Volver al detalle
            </Button>
          </>
        )}
      </Stack>
    </FocusLayout>
  )
}

function AssessmentWizard({
  protocol,
  reviews,
  submission,
  observations,
  committee,
  detailPath,
}: {
  protocol: Protocol
  reviews: readonly ProtocolReview[]
  submission: CorrectionSubmission
  observations: readonly SubmissionObservation[]
  committee: boolean
  detailPath: string
}): JSX.Element {
  const navigate = useNavigate()
  const individualMutation = useAssessCorrection(protocol.id)
  const groupMutation = useAssessCorrectionGroup(protocol.id)
  const busy = individualMutation.isPending || groupMutation.isPending

  const split = useMemo(() => assessmentScopeForSubmission(observations, reviews), [observations, reviews])
  const pendingRequiredIds = useMemo(
    () => (submission.kind === 'DISCHARGE'
      ? submission.observations.filter((o) => o.status === 'IN_REVIEW').map((o) => o.id)
      : assessmentScopeForSubmission(submission.observations.filter((o) => o.status === 'IN_REVIEW'), reviews).required),
    [submission, reviews],
  )

  const isDischarge = submission.kind === 'DISCHARGE'
  const hasReplacedFiles = !isDischarge && submission.files.some((file) => file.action === 'REPLACE')
  const hasAddedFiles = !isDischarge && submission.files.some((file) => file.action === 'ADD')
  const splitFileReviewSteps = hasReplacedFiles && hasAddedFiles

  const [selectedOptional, setSelectedOptional] = useState<ReadonlySet<string>>(() => new Set(split.optional))
  const [decision, setDecision] = useState<'ACCEPTED' | 'REJECTED' | ''>('')
  const [detail, setDetail] = useState('')
  const [commentAttempted, setCommentAttempted] = useState(false)
  const [reportFile, setReportFile] = useState<File | null>(null)
  const [editStructure, setEditStructure] = useState(false)
  const [activeId, setActiveId] = useState<WizardStepId>(
    () => (hasReplacedFiles && hasAddedFiles ? 'reemplazos' : 'revisar'),
  )
  /** Pasos ya visitados: solo lo visitado puede mostrarse «Falta completar» o completado. */
  const [visitedSteps, setVisitedSteps] = useState<ReadonlySet<WizardStepId>>(
    () => new Set<WizardStepId>([hasReplacedFiles && hasAddedFiles ? 'reemplazos' : 'revisar']),
  )
  const [serverErrorStep, setServerErrorStep] = useState<WizardStepId | null>(null)
  const [formError, setFormError] = useState('')
  const [exitOpen, setExitOpen] = useState(false)
  const pendingExitTarget = useRef<string | null>(null)
  const sending = useRef(false)
  const confirming = useRef(false)
  const formAlertRef = useRef<HTMLDivElement>(null)

  const { methods, schema, initial, initialModalityFee, modalityFeeOf } = useProtocolCorrectionForm(protocol)
  const watchedValues = useWatch({ control: methods.control })
  const formValuesSnapshot = useMemo(
    () => ({ ...initial, ...watchedValues }) as ProtocolCorrectionFormValues,
    [initial, watchedValues],
  )
  const chosenIds = buildAssessmentIds(split, selectedOptional)
  const selectionComplete = isAssessmentComplete(pendingRequiredIds, chosenIds)

  const structureActive = decision === 'ACCEPTED' && editStructure

  const visibleStepIds: WizardStepId[] = useMemo(() => {
    const reviewSteps: WizardStepId[] = splitFileReviewSteps ? ['reemplazos', 'agregados'] : ['revisar']
    if (structureActive) {
      return [...reviewSteps, 'confirm', ...STRUCTURE_STEPS.map((step) => step.id)]
    }
    return [...reviewSteps, 'confirm']
  }, [splitFileReviewSteps, structureActive])

  const firstReviewStepId = visibleStepIds[0]
  const decisionStepId: WizardStepId = splitFileReviewSteps ? 'agregados' : 'revisar'
  const effectiveActiveId: WizardStepId = visibleStepIds.includes(activeId) ? activeId : firstReviewStepId
  const currentIndex = visibleStepIds.indexOf(effectiveActiveId)
  /** El resumen final (con la confirmación) vive al final: en «Confirmar» o tras la estructura. */
  const summaryStepId: WizardStepId = structureActive ? STRUCTURE_STEPS[STRUCTURE_STEPS.length - 1].id : 'confirm'

  const selectionError = !selectionComplete || chosenIds.length === 0 ? SELECTION_REQUIRED_MESSAGE : null
  const reportError = reportFile ? validateProtocolFile(reportFile, 'attachment') : null
  /** Motivo de bloqueo para entrar a «Confirmar» o a la estructura desde las pestañas del stepper. */
  const reviewBlockMessage = selectionError ?? (decision === '' ? DECISION_REQUIRED_MESSAGE : null)
  /** Falta algo en «Confirmar»: comentario obligatorio al rechazar o informe inválido. */
  const confirmBlockMessage = selectionError
    ?? (decision === '' ? DECISION_REQUIRED_MESSAGE : null)
    ?? (decision === 'REJECTED' && !detail.trim() ? COMMENT_REQUIRED_MESSAGE : null)
    ?? reportError

  const blockEntering = (target: WizardStepId): string | null => {
    if (target === 'agregados') return selectionError
    if (target === 'reemplazos' || target === 'revisar') return null
    return reviewBlockMessage
  }

  useEffect(() => {
    if (!formError) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    formAlertRef.current?.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' })
    formAlertRef.current?.focus({ preventScroll: true })
  }, [formError])

  const rawPatch = useMemo(() => {
    if (!structureActive) return undefined
    return stripEmptyProtocolPatch(toUpdateProtocolInput({
      values: formValuesSnapshot,
      initial,
      modalityFee: modalityFeeOf(formValuesSnapshot.modalityId),
      initialModalityFee,
    }))
  }, [structureActive, formValuesSnapshot, initial, initialModalityFee, modalityFeeOf])

  const validation = schema.safeParse(formValuesSnapshot)

  /**
   * Estados del stepper con el patrón de `reviewStepperStates`: el paso actual es `current`,
   * los no visitados `pending`, el error del servidor `error` y el resto según validez.
   * Un paso no visitado nunca se muestra «Falta completar» ni cuenta como completado.
   */
  const stepperSteps: FormStepperStep[] = visibleStepIds.map((stepId) => {
    const active = stepId === effectiveActiveId
    const visited = visitedSteps.has(stepId)
    const stateOf = (validState: FormStepState): FormStepState => {
      if (stepId === serverErrorStep) return 'error'
      if (active) return 'current'
      if (!visited) return 'pending'
      return validState
    }

    if (stepId === 'reemplazos') {
      const complete = selectionError === null
      return {
        id: 'reemplazos',
        label: stepHeader('reemplazos').title,
        completed: visited && complete,
        state: stateOf(complete ? 'complete' : 'incomplete'),
      }
    }
    if (stepId === 'agregados' || stepId === 'revisar') {
      const complete = reviewBlockMessage === null
      return {
        id: stepId,
        label: stepHeader(stepId).title,
        completed: visited && complete,
        state: stateOf(complete ? 'complete' : 'incomplete'),
      }
    }
    if (stepId === 'confirm') {
      const complete = confirmBlockMessage === null
      return {
        id: 'confirm',
        label: CONFIRM_STEP_LABEL,
        completed: visited && complete,
        isSummary: summaryStepId === 'confirm',
        state: stateOf(complete ? 'complete' : 'incomplete'),
      }
    }
    const meta = STRUCTURE_STEPS.find((item) => item.id === stepId)!
    const hasError = meta.fields.some((field) => methods.formState.errors[field])
    const hasSchemaIssue = !validation.success && validation.error.issues.some(
      (issue) => issue.path.length === 0 || meta.fields.some((field) => field === issue.path[0]),
    )
    return {
      id: stepId,
      label: meta.label,
      completed: visited && !hasError && !hasSchemaIssue,
      isSummary: summaryStepId === stepId,
      state: stateOf(hasError ? 'error' : hasSchemaIssue ? 'incomplete' : 'complete'),
    }
  })

  const isDirty = Boolean(decision || detail.trim() || reportFile || editStructure || methods.formState.isDirty)

  const requestLeave = (target: string) => {
    if (busy) return
    if (!isDirty) {
      navigate(target, { replace: true })
      return
    }
    pendingExitTarget.current = target
    setExitOpen(true)
  }

  const goToStep = (target: WizardStepId) => {
    setActiveId(target)
    setServerErrorStep(null)
    setVisitedSteps((previous) => {
      if (previous.has(target)) return previous
      const next = new Set(previous)
      next.add(target)
      return next
    })
  }

  const chooseDecision = (next: 'ACCEPTED' | 'REJECTED') => {
    if (busy || selectionError) return
    setDecision(next)
    setCommentAttempted(false)
    if (next === 'REJECTED') setEditStructure(false)
    setFormError('')
    goToStep('confirm')
  }

  const goNext = () => {
    const next = visibleStepIds[currentIndex + 1]
    if (!next) return
    const blocked = blockEntering(next)
    if (blocked) {
      setFormError(blocked)
      return
    }
    setFormError('')
    goToStep(next)
  }

  const goPrevious = () => {
    setFormError('')
    const prev = visibleStepIds[currentIndex - 1]
    if (prev) goToStep(prev)
  }

  const submitAssessment = async (validatedPatch?: ReturnType<typeof stripEmptyProtocolPatch>) => {
    if (sending.current || busy) return
    if (selectionError) {
      setFormError(selectionError)
      goToStep(firstReviewStepId)
      return
    }
    if (!decision) {
      setFormError(DECISION_REQUIRED_MESSAGE)
      goToStep(decisionStepId)
      return
    }
    if (confirmBlockMessage) {
      setFormError(confirmBlockMessage)
      goToStep(confirmBlockMessage === SELECTION_REQUIRED_MESSAGE ? firstReviewStepId : 'confirm')
      return
    }
    sending.current = true
    setFormError('')
    setServerErrorStep(null)
    try {
      const shared = {
        submissionId: submission.id,
        decision,
        detail: detail.trim() || (decision === 'ACCEPTED' ? DEFAULT_ACCEPTED_DETAIL : ''),
        file: reportFile ?? undefined,
        protocolPatch: structureActive ? validatedPatch : undefined,
      }
      if (chosenIds.length >= 2) {
        await groupMutation.mutateAsync({ ...shared, observationIds: chosenIds })
      } else {
        await individualMutation.mutateAsync({ ...shared, observationId: chosenIds[0] })
      }
      navigate(`${detailPath}?pestana=observaciones`, { replace: true })
    } catch (failure) {
      setFormError(getProtocolErrorMessage(failure))
      setServerErrorStep('confirm')
    } finally {
      sending.current = false
    }
  }

  const onStructureInvalid: SubmitErrorHandler<ProtocolCorrectionFormValues> = (errors) => {
    setFormError('Revisa los campos marcados en la estructura del protocolo antes de confirmar.')
    const step = STRUCTURE_STEPS.find((item) => item.fields.some((field) => errors[field]))
    if (step) {
      goToStep(step.id)
      const field = step.fields.find((name) => errors[name])
      let focusField: Path<ProtocolCorrectionFormValues> | undefined = field
      if (field === 'attachedDocuments') {
        const documentErrors = errors.attachedDocuments
        const documentIndex = Array.isArray(documentErrors)
          ? documentErrors.findIndex((error) => error?.value !== undefined)
          : -1
        focusField = documentIndex >= 0 ? `attachedDocuments.${documentIndex}.value` : undefined
      }
      if (focusField) {
        const target = focusField
        requestAnimationFrame(() => methods.setFocus(target))
      }
    }
  }

  const handleConfirm = async () => {
    if (sending.current || confirming.current || busy) return
    setFormError('')
    if (selectionError) {
      setFormError(selectionError)
      goToStep(firstReviewStepId)
      return
    }
    if (!decision) {
      setFormError(DECISION_REQUIRED_MESSAGE)
      goToStep(decisionStepId)
      return
    }
    if (decision === 'REJECTED' && !detail.trim()) {
      // El comentario obligatorio se revela en el campo al intentar confirmar.
      setCommentAttempted(true)
      return
    }
    if (confirmBlockMessage) {
      setFormError(confirmBlockMessage)
      if (confirmBlockMessage === SELECTION_REQUIRED_MESSAGE) goToStep(firstReviewStepId)
      return
    }
    confirming.current = true
    try {
      if (structureActive) {
        await methods.handleSubmit((validatedValues) => {
          const patch = stripEmptyProtocolPatch(toUpdateProtocolInput({
            values: validatedValues,
            initial,
            modalityFee: modalityFeeOf(validatedValues.modalityId),
            initialModalityFee,
          }))
          return submitAssessment(patch)
        }, onStructureInvalid)()
        return
      }
      await submitAssessment(undefined)
    } finally {
      confirming.current = false
    }
  }

  const header = stepHeader(effectiveActiveId)
  const nextStepId = visibleStepIds[currentIndex + 1]
  const bannerMessages = Array.from(new Set([
    effectiveActiveId === firstReviewStepId || effectiveActiveId === decisionStepId ? selectionError : null,
    formError || null,
  ].filter((message): message is string => Boolean(message))))

  const handleToggleOptional = (observationId: string, checked: boolean) => {
    setSelectedOptional((previous) => {
      const next = new Set(previous)
      if (checked) next.add(observationId)
      else next.delete(observationId)
      return next
    })
  }

  const renderFooter = () => {
    if (effectiveActiveId === 'reemplazos') {
      return (
        <WizardFooter>
          <Button type="button" tone="cta" onClick={goNext} disabled={busy || Boolean(selectionError)}>
            Continuar: Archivos agregados <Icon name="sh-chevron" />
          </Button>
        </WizardFooter>
      )
    }

    if (effectiveActiveId === decisionStepId) {
      const blocked = selectionError
      return (
        <WizardFooter onPrevious={currentIndex > 0 ? goPrevious : undefined} previousDisabled={busy}>
          <Stack direction="row" gap={2} className="ex-assessment__decision-actions">
            <Button
              type="button"
              tone="danger"
              disabled={busy || Boolean(blocked)}
              onClick={() => chooseDecision('REJECTED')}
            >
              Rechazar
            </Button>
            <Button
              type="button"
              tone="cta"
              disabled={busy || Boolean(blocked)}
              onClick={() => chooseDecision('ACCEPTED')}
            >
              Aceptar
            </Button>
          </Stack>
        </WizardFooter>
      )
    }

    if (effectiveActiveId === summaryStepId) {
      return (
        <WizardFooter onPrevious={goPrevious} previousDisabled={busy}>
          <Button
            type="button"
            tone="cta"
            loading={busy}
            loadingText="Confirmando evaluación"
            disabled={busy || Boolean(selectionError) || Boolean(reportError)}
            onClick={() => void handleConfirm()}
          >
            Confirmar evaluación
          </Button>
        </WizardFooter>
      )
    }

    return (
      <WizardFooter onPrevious={goPrevious} previousDisabled={busy}>
        <Button
          type="button"
          tone="cta"
          onClick={goNext}
          disabled={busy || Boolean(nextStepId && blockEntering(nextStepId))}
        >
          {nextStepId ? `Continuar: ${stepHeader(nextStepId).title}` : 'Siguiente'} <Icon name="sh-chevron" />
        </Button>
      </WizardFooter>
    )
  }

  return (
    <ProtocolEditingContext.Provider value>
      <FormProvider {...methods}>
        <FocusLayout
          breadcrumbs={committee
            ? [{ label: 'Protocolos del comité', to: '/comite/protocolos' }, { label: `Protocolo ${protocol.expedientNumber}`, to: detailPath }, { label: 'Evaluar subsanación' }]
            : [{ label: 'Protocolos', to: '/protocolos' }, { label: `Protocolo ${protocol.expedientNumber}`, to: detailPath }, { label: 'Evaluar subsanación' }]}
          onNavigateCrumb={requestLeave}
          onExit={() => requestLeave(detailPath)}
          exitDisabled={busy}
          aside={
            <FormStepper
              label="Pasos de la evaluación"
              activeId={effectiveActiveId}
              steps={stepperSteps}
              onSelect={(nextId) => {
                const target = nextId as WizardStepId
                const blocked = blockEntering(target)
                if (blocked) {
                  setFormError(blocked)
                  return
                }
                setFormError('')
                goToStep(target)
              }}
            />
          }
          footer={renderFooter()}
        >
          <form onSubmit={(event) => event.preventDefault()} noValidate className="ex-wizard-edit ex-wizard-edit__form ex-assessment__form">
            <h1 className="ex-wizard-edit__title ex-protocolo-sr-only">Evaluar subsanación</h1>

            {/* En «Revisar» y «Confirmar» el encabezado es solo para lectores de pantalla:
                la primera tarjeta es el primer elemento visible. Los pasos de estructura lo muestran. */}
            <header
              className={cx(
                'ex-review-page__step-header',
                !STRUCTURE_STEPS.some((step) => step.id === effectiveActiveId) && 'ex-protocolo-sr-only',
              )}
            >
              <h2 className="ex-review-page__title">{header.title}</h2>
              <p className="ex-review-page__description">{header.description}</p>
            </header>

            {bannerMessages.length > 0 && (
              <div ref={formAlertRef} tabIndex={-1}>
                <Stack gap={2}>
                  {bannerMessages.map((message) => <FormAlert key={message}>{message}</FormAlert>)}
                </Stack>
              </div>
            )}

            {(splitFileReviewSteps
              ? [
                  { stepId: 'reemplazos' as const, fileSection: 'replace' as const },
                  { stepId: 'agregados' as const, fileSection: 'add' as const },
                ]
              : [{ stepId: 'revisar' as const, fileSection: 'all' as const }]
            ).map(({ stepId, fileSection }) => (
              <div key={stepId} hidden={effectiveActiveId !== stepId}>
                <AssessmentReviewStep
                  fileSection={fileSection}
                  protocol={protocol}
                  reviews={reviews}
                  submission={submission}
                  observations={observations}
                  split={split}
                  selectedOptional={selectedOptional}
                  onToggleOptional={handleToggleOptional}
                  busy={busy}
                />
              </div>
            ))}

            <div hidden={effectiveActiveId !== 'confirm'}>
              {decision !== '' && (
                <AssessmentConfirmStep
                  decision={decision}
                  observationCount={chosenIds.length}
                  isDischarge={submission.kind === 'DISCHARGE'}
                  hasFiles={submission.files.length > 0}
                  detail={detail}
                  onDetailChange={(next) => {
                    setDetail(next)
                    setFormError('')
                  }}
                  reportFile={reportFile}
                  onReportFileChange={setReportFile}
                  reportError={reportError}
                  editStructure={editStructure}
                  onEditStructureChange={setEditStructure}
                  active={effectiveActiveId === 'confirm'}
                  commentAttempted={commentAttempted}
                  busy={busy}
                />
              )}
            </div>

            {structureActive && STRUCTURE_STEPS.map(({ id, Component }) => (
              <div key={id} hidden={effectiveActiveId !== id}>
                <Component />
              </div>
            ))}

            {structureActive && (
              <div hidden={effectiveActiveId !== summaryStepId}>
                <AssessmentSummaryStep
                  protocol={protocol}
                  decision="ACCEPTED"
                  detail={detail}
                  reportFileName={reportFile?.name ?? null}
                  initial={initial}
                  protocolPatch={rawPatch}
                />
              </div>
            )}
          </form>

          <ConfirmDialog
            open={exitOpen}
            onClose={() => setExitOpen(false)}
            onConfirm={() => navigate(pendingExitTarget.current ?? detailPath, { replace: true })}
            title="Salir de la evaluación"
            description="Los cambios realizados en este asistente aún no se han guardado y se perderán."
            confirmLabel="Salir"
          />
        </FocusLayout>
      </FormProvider>
    </ProtocolEditingContext.Provider>
  )
}
