import { useEffect, useMemo, useRef, useState, type ComponentType, type JSX } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { FormProvider, useWatch, type Path, type SubmitErrorHandler } from 'react-hook-form'
import { Alert, Button, Icon, Skeleton, Stack } from '@hrl/core-ui'
import { FocusLayout } from '@/components/layout/FocusLayout'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { FormAlert } from '@/components/shared/FormAlert'
import { FormStepper, type FormStepperStep } from '@/components/shared/form-stepper'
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
import {
  PROTOCOL_FILE_EMPTY_MESSAGE,
  PROTOCOL_FILE_TOO_LARGE_MESSAGE,
  PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE,
  validateProtocolFile,
} from '@/features/protocolos/components/protocol-file-rules'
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

type WizardStepId = 'aprobacion' | EditSectionStep['id'] | 'resumen'

const DEFAULT_ACCEPTED_DETAIL = 'Subsanación aceptada.'
const RESULT_REQUIRED_MESSAGE = 'Selecciona el resultado de la evaluación.'
const COMMENT_REQUIRED_MESSAGES: readonly string[] = [
  'Escribe un comentario de revisión.',
  'Escribe un comentario para rechazar el envío.',
]
/** Mensajes de validación del asistente; nunca se confunden con errores del servidor. */
const VALIDATION_MESSAGES: readonly string[] = [
  RESULT_REQUIRED_MESSAGE,
  ...COMMENT_REQUIRED_MESSAGES,
  'Debes incluir todas las observaciones requeridas del envío.',
  PROTOCOL_FILE_EMPTY_MESSAGE,
  PROTOCOL_FILE_TOO_LARGE_MESSAGE,
  PROTOCOL_FILE_UNSUPPORTED_TYPE_MESSAGE,
]
/** Errores de campo: se muestran bajo su control y nunca en el banner. */
const FIELD_ERROR_MESSAGES: readonly string[] = [RESULT_REQUIRED_MESSAGE, ...COMMENT_REQUIRED_MESSAGES]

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

  const [selectedOptional, setSelectedOptional] = useState<ReadonlySet<string>>(() => new Set(split.optional))
  const [decision, setDecision] = useState<'ACCEPTED' | 'REJECTED' | ''>('')
  const [detail, setDetail] = useState('')
  const [reportFile, setReportFile] = useState<File | null>(null)
  const [editStructure, setEditStructure] = useState(false)
  const [activeId, setActiveId] = useState<WizardStepId>('aprobacion')
  const [formError, setFormError] = useState('')
  const [exitOpen, setExitOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const pendingExitTarget = useRef<string | null>(null)
  const sending = useRef(false)
  const formAlertRef = useRef<HTMLDivElement>(null)
  const approvalSectionRef = useRef<HTMLDivElement>(null)

  const { methods, schema, initial, initialModalityFee, modalityFeeOf } = useProtocolCorrectionForm(protocol)
  const watchedValues = useWatch({ control: methods.control })
  const formValuesSnapshot = useMemo(
    () => ({ ...initial, ...watchedValues }) as ProtocolCorrectionFormValues,
    [initial, watchedValues],
  )
  const chosenIds = buildAssessmentIds(split, selectedOptional)
  const selectionComplete = isAssessmentComplete(pendingRequiredIds, chosenIds)

  const visibleStepIds: WizardStepId[] = useMemo(() => {
    if (decision === 'ACCEPTED' && editStructure) {
      return ['aprobacion', 'expediente', 'equipoInstitucion', 'pagoTecnicas', 'documentos', 'resumen']
    }
    return ['aprobacion', 'resumen']
  }, [decision, editStructure])

  const effectiveActiveId: WizardStepId = visibleStepIds.includes(activeId) ? activeId : 'aprobacion'
  const currentIndex = visibleStepIds.indexOf(effectiveActiveId)

  const reviewStepError = (() => {
    if (!selectionComplete || chosenIds.length === 0) return 'Debes incluir todas las observaciones requeridas del envío.'
    if (!decision) return 'Selecciona el resultado de la evaluación.'
    if (decision === 'REJECTED' && !detail.trim()) return 'Escribe un comentario para rechazar el envío.'
    if (reportFile) return validateProtocolFile(reportFile, 'attachment')
    return null
  })()

  /**
   * Errores de campo derivados del intento de avance: viven bajo su control y desaparecen
   * en cuanto el campo deja de estar incompleto.
   */
  const resultError = formError === RESULT_REQUIRED_MESSAGE && !decision ? RESULT_REQUIRED_MESSAGE : null
  const commentError = decision === 'REJECTED' && COMMENT_REQUIRED_MESSAGES.includes(formError) && !detail.trim() ? formError : null
  const effectiveDetail = detail.trim() || (decision === 'ACCEPTED' ? DEFAULT_ACCEPTED_DETAIL : '')

  /**
   * Error vigente del banner, derivado en render para no limpiar el estado dentro de un efecto:
   * un mensaje de validación solo se muestra mientras siga siendo el problema actual del paso,
   * y los errores de campo nunca llegan al banner.
   */
  const lingeringError = formError && VALIDATION_MESSAGES.includes(formError) && formError !== reviewStepError
    ? null
    : formError
  const visibleError = lingeringError && FIELD_ERROR_MESSAGES.includes(lingeringError) ? null : lingeringError

  useEffect(() => {
    const section = approvalSectionRef.current
    // C5: el foco va al primer campo con error; si el error es del paso, al banner.
    if (resultError) {
      section?.querySelector<HTMLInputElement>('input[type="radio"]')?.focus()
      return
    }
    if (commentError) {
      section?.querySelector<HTMLTextAreaElement>('textarea')?.focus()
      return
    }
    if (!visibleError || !VALIDATION_MESSAGES.includes(visibleError)) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    formAlertRef.current?.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' })
    formAlertRef.current?.focus({ preventScroll: true })
  }, [resultError, commentError, visibleError])

  const rawPatch = useMemo(() => {
    if (decision !== 'ACCEPTED' || !editStructure) return undefined
    return stripEmptyProtocolPatch(toUpdateProtocolInput({
      values: formValuesSnapshot,
      initial,
      modalityFee: modalityFeeOf(formValuesSnapshot.modalityId),
      initialModalityFee,
    }))
  }, [decision, editStructure, formValuesSnapshot, initial, initialModalityFee, modalityFeeOf])

  const validation = schema.safeParse(formValuesSnapshot)

  const stepperSteps: FormStepperStep[] = visibleStepIds.map((stepId) => {
    const active = stepId === effectiveActiveId
    if (stepId === 'aprobacion') {
      return {
        id: 'aprobacion',
        label: 'Evaluación',
        completed: reviewStepError === null,
        state: active ? 'current' : reviewStepError === null ? 'complete' : 'incomplete',
      }
    }
    if (stepId === 'resumen') {
      return {
        id: 'resumen',
        label: 'Resumen y confirmación',
        isSummary: true,
        state: active ? 'current' : 'pending',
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
      completed: !hasError && !hasSchemaIssue,
      state: hasError ? 'error' : active ? 'current' : hasSchemaIssue ? 'incomplete' : 'complete',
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

  /** Un paso de destino deja la evaluación cuando aparece después de 'aprobacion'. */
  const leavesReviewStep = (targetId: WizardStepId) =>
    visibleStepIds.indexOf(targetId) > visibleStepIds.indexOf('aprobacion')

  const goNext = () => {
    const next = visibleStepIds[currentIndex + 1]
    if (next && reviewStepError && leavesReviewStep(next)) {
      setFormError(reviewStepError)
      return
    }
    setFormError('')
    if (next) setActiveId(next)
  }

  const goPrevious = () => {
    setFormError('')
    const prev = visibleStepIds[currentIndex - 1]
    if (prev) setActiveId(prev)
  }

  const submitAssessment = async (validatedPatch?: ReturnType<typeof stripEmptyProtocolPatch>) => {
    if (sending.current || busy) return
    if (reviewStepError || !decision) {
      setFormError(reviewStepError ?? 'Selecciona el resultado de la evaluación.')
      setActiveId('aprobacion')
      return
    }
    sending.current = true
    setFormError('')
    try {
      const shared = {
        submissionId: submission.id,
        decision,
        detail: effectiveDetail,
        file: reportFile ?? undefined,
        protocolPatch: decision === 'ACCEPTED' && editStructure ? validatedPatch : undefined,
      }
      if (chosenIds.length >= 2) {
        await groupMutation.mutateAsync({ ...shared, observationIds: chosenIds })
      } else {
        await individualMutation.mutateAsync({ ...shared, observationId: chosenIds[0] })
      }
      navigate(`${detailPath}?pestana=observaciones`, { replace: true })
    } catch (failure) {
      setFormError(getProtocolErrorMessage(failure))
    } finally {
      sending.current = false
    }
  }

  const onStructureInvalid: SubmitErrorHandler<ProtocolCorrectionFormValues> = (errors) => {
    setFormError('Revisa los campos marcados en la estructura del protocolo antes de confirmar.')
    const step = STRUCTURE_STEPS.find((item) => item.fields.some((field) => errors[field]))
    if (step) {
      setActiveId(step.id)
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
    setFormError('')
    if (reviewStepError || !decision) {
      setFormError(reviewStepError ?? 'Selecciona el resultado de la evaluación.')
      setActiveId('aprobacion')
      return
    }
    if (decision === 'ACCEPTED' && editStructure) {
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
  }

  const selectedObservationItems = observations.filter((o) => chosenIds.includes(o.id))
  const currentStepTitle = stepperSteps.find((s) => s.id === effectiveActiveId)?.label ?? 'Evaluar subsanación'

  const chosenCount = chosenIds.length
  const chosenNoun = chosenCount === 1 ? 'observación' : 'observaciones'
  const confirmDescription = (
    <>
      <p>
        {decision === 'ACCEPTED'
          ? `Se registrará la aceptación de ${chosenCount} ${chosenNoun}. Los archivos del envío se promoverán como versión vigente.`
          : `Se registrará el rechazo de ${chosenCount} ${chosenNoun}. El investigador deberá presentar una nueva corrección y ningún archivo se aplicará.`}
      </p>
      <p>Se notificará al investigador.</p>
    </>
  )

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
                if (reviewStepError && leavesReviewStep(target)) {
                  setFormError(reviewStepError)
                  return
                }
                setFormError('')
                setActiveId(target)
              }}
            />
          }
          footer={
            <WizardFooter onPrevious={goPrevious} previousDisabled={busy || currentIndex === 0}>
              {effectiveActiveId !== 'resumen' ? (
                <Button type="button" tone="cta" onClick={goNext} disabled={busy}>
                  Siguiente <Icon name="sh-chevron" />
                </Button>
              ) : (
                <Button
                  type="button"
                  tone="cta"
                  loading={busy}
                  loadingText="Confirmando evaluación"
                  disabled={busy}
                  onClick={() => setConfirmOpen(true)}
                >
                  Confirmar evaluación
                </Button>
              )}
            </WizardFooter>
          }
        >
          <form onSubmit={(event) => event.preventDefault()} noValidate className="ex-wizard-edit ex-wizard-edit__form ex-assessment__form">
            <h1 className="ex-wizard-edit__title ex-protocolo-sr-only">Evaluar subsanación</h1>

            {effectiveActiveId !== 'aprobacion' && (
              <h2 className="ex-wizard-edit__step-title">{currentStepTitle}</h2>
            )}

            {visibleError && (
              <div ref={formAlertRef} tabIndex={-1}>
                <FormAlert>{visibleError}</FormAlert>
              </div>
            )}

            <div ref={approvalSectionRef} hidden={effectiveActiveId !== 'aprobacion'}>
              <AssessmentReviewStep
                protocolId={protocol.id}
                submission={submission}
                observations={observations}
                split={split}
                selectedOptional={selectedOptional}
                onToggleOptional={(id, checked) => {
                  setSelectedOptional((previous) => {
                    const next = new Set(previous)
                    if (checked) next.add(id)
                    else next.delete(id)
                    return next
                  })
                }}
                decision={decision}
                onDecisionChange={(next) => {
                  setDecision(next)
                  if (next === 'REJECTED') setEditStructure(false)
                }}
                detail={detail}
                onDetailChange={setDetail}
                reportFile={reportFile}
                onReportFileChange={setReportFile}
                editStructure={editStructure}
                onEditStructureChange={setEditStructure}
                resultError={resultError}
                commentError={commentError}
                busy={busy}
              />
            </div>

            {decision === 'ACCEPTED' && editStructure && STRUCTURE_STEPS.map(({ id, description, Component }) => (
              <div key={id} hidden={effectiveActiveId !== id}>
                <Stack gap={3}>
                  <p className="ex-correction-muted">{description}</p>
                  <Component />
                </Stack>
              </div>
            ))}

            <div hidden={effectiveActiveId !== 'resumen'}>
              <AssessmentSummaryStep
                protocol={protocol}
                submission={submission}
                selectedObservations={selectedObservationItems}
                decision={decision}
                detail={effectiveDetail}
                reportFile={reportFile}
                editStructure={editStructure}
                initial={initial}
                protocolPatch={rawPatch}
              />
            </div>
          </form>

          <ConfirmDialog
            open={confirmOpen}
            onClose={() => setConfirmOpen(false)}
            onConfirm={() => { setConfirmOpen(false); void handleConfirm() }}
            title="Confirmar evaluación"
            confirmLabel="Registrar evaluación"
            tone="brand"
            loading={busy}
            description={confirmDescription}
          />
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
