import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactElement } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { FormProvider, useForm, type FieldErrors, type FieldPathValue } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { Alert, Button, Icon, Stack, Steps } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { useCreateProtocol, useProtocol, useRegisteredExpedient } from '@/hooks/useProtocols'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolDraft } from '@/hooks/useProtocolDraft'
import { useProtocolPayment } from '@/hooks/useProtocolPayment'
import { useDraftReferenceReview } from '@/hooks/useDraftReferenceReview'
import {
  getDraftReferenceCorrection, type DraftReferenceCorrection, type DraftReferenceReview,
} from '@/pages/protocols/protocol-draft-references'
import { createProtocolDraftId, isProtocolDraftId, protocolDraftKey, protocolDraftProgress, readProtocolDraft } from '@/pages/protocols/protocol-wizard-draft'
import { FormAlert } from '@/components/shared/FormAlert'
import { getProtocolErrorMessage } from '@/pages/protocols/protocol-error-messages'
import { ProtocolWizardExitDialog } from '@/pages/protocols/ProtocolWizardExitDialog'
import { ProtocolWizardExpedientNotice } from '@/pages/protocols/ProtocolWizardExpedientNotice'
import { ApiError } from '@/types/common'
import { TipoRegistroStep } from '@/pages/protocols/steps/TipoRegistroStep'
import { ExpedienteStep } from '@/pages/protocols/steps/ExpedienteStep'
import { EquipoStep } from '@/pages/protocols/steps/EquipoStep'
import { InstitucionStep } from '@/pages/protocols/steps/InstitucionStep'
import { PagoStep } from '@/pages/protocols/steps/PagoStep'
import { HistoriaClinicaStep } from '@/pages/protocols/steps/HistoriaClinicaStep'
import { DocumentosAdjuntadosStep } from '@/pages/protocols/steps/DocumentosAdjuntadosStep'
import { ResumenStep } from '@/pages/protocols/steps/ResumenStep'
import { HC_REVIEW_FEE, createProtocolFormDefaultValues, protocolFormSchema, protocolStepFields, type ProtocolFormValues } from '@/schemas/protocol.schema'
import type { CreateProtocolInput } from '@/types/entities'
import { PROTOCOL_WIZARD_STEPS } from './protocol-wizard-steps'
import { protocolStepValidity } from './protocol-wizard-validation'

const STEP_RENDERERS: Record<keyof typeof protocolStepFields, (goToStep: (index: number) => void) => ReactElement> = {
  tipo: () => <TipoRegistroStep />,
  expediente: () => <ExpedienteStep />,
  equipo: () => <EquipoStep />,
  institucion: () => <InstitucionStep />,
  pago: () => <PagoStep synchronizePayment={false} />,
  historiaClinica: () => <HistoriaClinicaStep />,
  documentos: () => <DocumentosAdjuntadosStep />,
  resumen: (goToStep) => <ResumenStep onEditStep={goToStep} />,
}
const STEPS = PROTOCOL_WIZARD_STEPS.map((step) => ({ ...step, render: STEP_RENDERERS[step.key] }))

function emptyToUndefined(value: string | undefined): string | undefined {
  return value && value.trim().length > 0 ? value : undefined
}

function numberOrUndefined(value: number | undefined): number | undefined {
  return value !== undefined && !Number.isNaN(value) ? value : undefined
}

function toCreateProtocolInput(values: ProtocolFormValues): CreateProtocolInput {
  const agreementId = values.isAgreement ? emptyToUndefined(values.agreementId) : undefined
  const exonerado = values.isAmendment || values.isAgreement
  const usesClinicalHistory = values.usesClinicalHistory
  const requiresClinicalHistoryReview = usesClinicalHistory ? values.requiresClinicalHistoryReview : false
  const attachedDocuments = values.attachedDocuments.map(({ value }) => value.trim().toUpperCase()).filter(Boolean)
  return {
    expedientNumber: values.expedientNumber,
    receptionDate: values.receptionDate,
    title: values.title,
    executionLocation: values.executionLocation,
    isInstitutional: values.isInstitutional,
    principalInvestigatorId: values.principalInvestigatorId,
    coinvestigatorIds: values.coinvestigatorIds,
    advisorIds: values.advisorIds,
    institutionId: emptyToUndefined(values.institutionId),
    facultyId: emptyToUndefined(values.facultyId),
    destinationIds: values.destinationIds,
    studyDesign: values.studyDesign.trim().toUpperCase(),
    hrlResearchLineId: values.hrlResearchLineId,
    meta2030ResearchLineId: values.meta2030ResearchLineId,
    modalityId: values.modalityId,
    reviewPurpose: values.reviewPurpose.trim().toUpperCase(),
    agreementId,
    reviewPayment: exonerado ? 0 : numberOrUndefined(values.reviewPayment),
    receiptType: exonerado ? undefined : emptyToUndefined(values.receiptType),
    reviewReceipt: exonerado ? undefined : emptyToUndefined(values.reviewReceipt)?.trim().toUpperCase(),
    originalProtocolId: emptyToUndefined(values.originalProtocolId),
    usesClinicalHistory,
    requiresClinicalHistoryReview,
    clinicalHistoryReviewAmount: requiresClinicalHistoryReview ? HC_REVIEW_FEE : undefined,
    clinicalHistoryReceiptType: requiresClinicalHistoryReview ? emptyToUndefined(values.clinicalHistoryReceiptType) : undefined,
    clinicalHistoryReceiptNumber: requiresClinicalHistoryReview ? emptyToUndefined(values.clinicalHistoryReceiptNumber) : undefined,
    goodPracticesCertificate: usesClinicalHistory ? values.goodPracticesCertificate : false,
    informedConsent: values.informedConsent,
    attachedDocuments: attachedDocuments.length > 0 ? attachedDocuments : undefined,
  }
}

export function ProtocolWizardPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const [instance, setInstance] = useState(0)
  const generatedId = useRef<string | null>(null)
  const requestedId = params.get('borrador')
  const validId = isProtocolDraftId(requestedId) ? requestedId : null
  useEffect(() => {
    if (validId) {
      generatedId.current = null
      return
    }
    // Reutilizar el id en la segunda instalación del efecto de StrictMode.
    generatedId.current ??= createProtocolDraftId()
    const next = new URLSearchParams(params)
    next.set('borrador', generatedId.current)
    setParams(next, { replace: true })
  }, [params, setParams, validId])
  if (!user || !validId) return null
  return <ProtocolWizard key={`${user.id}:${validId}:${instance}`} userId={user.id} draftId={validId}
    onRestart={() => setInstance((current) => current + 1)} />
}

function ProtocolWizard({ userId, draftId, onRestart }: { userId: string; draftId: string; onRestart: () => void }) {
  const navigate = useNavigate()
  const [baseline] = useState(createProtocolFormDefaultValues)
  const [initial] = useState(() => readProtocolDraft(userId, draftId))
  const [initialProgress] = useState(() => initial.status === 'ok'
    ? protocolDraftProgress(initial.draft.stepIndex, initial.draft.maxStepReached)
    : { stepIndex: 0, maxStepReached: 0 })
  const [stepIndex, setStepIndex] = useState(initialProgress.stepIndex)
  const [maxStepReached, setMaxStepReached] = useState(initialProgress.maxStepReached)
  const [returnToSummary, setReturnToSummary] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [exitOpen, setExitOpen] = useState(false)
  const [exitError, setExitError] = useState<string | null>(null)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [checkingRegistration, setCheckingRegistration] = useState(false)
  const registrationLock = useRef(false)
  const latestExternalChange = useRef<'updated' | 'removed' | null>(null)
  const mounted = useRef(true)
  const panelRef = useRef<HTMLDivElement>(null)
  const stepsRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(stepIndex)
  const navigationLock = useRef(false)
  const createProtocol = useCreateProtocol()

  const methods = useForm<ProtocolFormValues>({
    resolver: zodResolver(protocolFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: initial.status === 'ok' ? initial.draft.values : baseline,
  })
  // Esta lectura observa todos los datos sin publicar errores en react-hook-form.
  useProtocolPayment(methods)
  const stepValidity = protocolStepValidity(methods.watch())
  const { savedAt, storageFailed, externalChange, saveNow, discard } = useProtocolDraft({
    userId, draftId, methods, stepIndex, maxStepReached, baseline, initial,
  })
  const referenceReview = useDraftReferenceReview(draftId, initial.status === 'ok' ? initial.draft : null)
  const [referenceNotice, setReferenceNotice] = useState<{
    review: DraftReferenceReview; correction: DraftReferenceCorrection
  } | null>(null)
  const appliedReferenceReview = useRef<DraftReferenceReview | null>(null)
  const reviewingReferences = initial.status === 'ok' && (referenceReview.isPending || referenceReview.isFetching
    || (!!referenceReview.data && referenceNotice?.review !== referenceReview.data))
  const latestReviewingReferences = useRef(reviewingReferences)
  const expedientNumber = methods.watch('expedientNumber')
  const registeredExpedient = useRegisteredExpedient(expedientNumber, {
    enabled: !createProtocol.isPending && !createProtocol.isSuccess,
  })
  const registeredProtocolId = registeredExpedient.data?.id ?? null
  useLayoutEffect(() => { latestReviewingReferences.current = reviewingReferences }, [reviewingReferences])
  useLayoutEffect(() => { latestExternalChange.current = externalChange }, [externalChange])
  useEffect(() => {
    mounted.current = true
    // Bloquear de inmediato aunque React todavía no haya renderizado externalChange.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== protocolDraftKey(userId, draftId)) return
      try {
        if (event.storageArea !== window.localStorage) return
        latestExternalChange.current = event.newValue === null ? 'removed' : 'updated'
      } catch {
        // useProtocolDraft informa el fallo de acceso al almacenamiento.
      }
    }
    window.addEventListener('storage', onStorage)
    return () => {
      mounted.current = false
      window.removeEventListener('storage', onStorage)
    }
  }, [userId, draftId])

  // Cierra confirmOpen cuando esas condiciones ponen el diálogo fuera de visibilidad
  // sin POST pendiente.
  useEffect(() => {
    if (createProtocol.isPending) return // No cerrar mientras se registra
    if (registeredProtocolId !== null || externalChange !== null || reviewingReferences) {
      setConfirmOpen(false)
    }
  }, [registeredProtocolId, externalChange, reviewingReferences, createProtocol.isPending])

  // Cierra confirmOpen cuando el usuario edita el número de expediente
  useEffect(() => {
    if (createProtocol.isPending) return
    setConfirmOpen(false)
  }, [expedientNumber, createProtocol.isPending])

  useGSAP(
    () => {
      if (!panelRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.fromTo(panelRef.current, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' })
    },
    { dependencies: [stepIndex], scope: panelRef },
  )

  useEffect(() => {
    const review = referenceReview.data
    if (!review || referenceReview.isFetching || appliedReferenceReview.current === review) return
    appliedReferenceReview.current = review
    const correction = getDraftReferenceCorrection(
      initial.status === 'ok' && methods.getValues().modalityId === initial.draft.values.modalityId
        ? { ...methods.getValues(), reviewPayment: initial.draft.values.reviewPayment }
        : methods.getValues(),
      review
    )
    const applyField = <K extends keyof ProtocolFormValues>(field: K) => {
      methods.setValue(field, correction.patch[field] as FieldPathValue<ProtocolFormValues, K>, { shouldDirty: true })
    }
    const fields = Object.keys(correction.patch) as (keyof ProtocolFormValues)[]
    fields.forEach(applyField)
    const index = STEPS.findIndex((step) => step.id === correction.firstStep)
    if (index >= 0 && index < stepIndex) {
      // El máximo solo avanza al navegar: ningún efecto posterior puede anular este retroceso.
      setStepIndex((current) => Math.min(current, index))
      setReturnToSummary(false)
      setMaxStepReached(index)
    }
    setReferenceNotice({ review, correction })
    if (index >= 0) setConfirmOpen(false)
  }, [referenceReview.data, referenceReview.isFetching, methods, stepIndex, initial])

  // Steps no expone disabled: conservar también el bloqueo de foco y clic del Stepper.
  useLayoutEffect(() => {
    stepsRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]').forEach((button, index) => {
      button.disabled = index > maxStepReached || index === stepIndex
      button.dataset.state = index === stepIndex ? 'current' : index > maxStepReached ? 'pending'
        : STEPS[index].key === 'resumen' ? 'reached' : stepValidity[STEPS[index].key] ? 'complete' : 'incomplete'
    })
  }, [maxStepReached, stepIndex, stepValidity])

  useLayoutEffect(() => {
    if (previousStep.current === stepIndex) return
    const frame = requestAnimationFrame(() => {
      previousStep.current = stepIndex
      // Después del autoFocus de los controles montados, anunciar el encabezado enfocado.
      headingRef.current?.focus({ preventScroll: true })
      headingRef.current?.scrollIntoView({ block: 'nearest' })
    })
    return () => cancelAnimationFrame(frame)
  }, [stepIndex])

  useLayoutEffect(() => {
    const compact = window.matchMedia('(max-width: 899px)')
    const orientSteps = () => stepsRef.current?.querySelector('[role="tablist"]')
      ?.setAttribute('aria-orientation', compact.matches ? 'horizontal' : 'vertical')
    orientSteps()
    compact.addEventListener('change', orientSteps)
    return () => compact.removeEventListener('change', orientSteps)
  }, [])

  const currentStep = STEPS[stepIndex]
  const isLastStep = stepIndex === STEPS.length - 1
  const isAmendment = methods.watch('isAmendment')
  const originalProtocolId = methods.watch('originalProtocolId')
  const { data: originalProtocol } = useProtocol(isAmendment && originalProtocolId ? originalProtocolId : null)

  const goToStep = (index: number, fromSummary = false) => {
    const nextIndex = Math.max(0, Math.min(index, STEPS.length - 1))
    setReturnToSummary(fromSummary && nextIndex !== STEPS.length - 1)
    setStepIndex(nextIndex)
    setMaxStepReached((current) => Math.max(current, nextIndex))
  }

  const goNext = async () => {
    if (navigationLock.current || isLastStep) return
    navigationLock.current = true
    try {
      const fields = protocolStepFields[currentStep.key]
      const isValid = fields.length === 0 || (await methods.trigger(fields, { shouldFocus: true }))
      if (isValid) goToStep(returnToSummary ? STEPS.length - 1 : stepIndex + 1)
    } finally {
      navigationLock.current = false
    }
  }

  const goBack = () => goToStep(stepIndex - 1)

  const handleStepEnter = (event: KeyboardEvent<HTMLFormElement>) => {
    const target = event.target
    if (event.key !== 'Enter' || event.defaultPrevented || event.nativeEvent.isComposing
      || event.nativeEvent.keyCode === 229 || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
      || !(target instanceof HTMLInputElement) || !event.currentTarget.contains(target)
      || !['text', 'search', 'email', 'tel', 'url', 'number', 'date', 'time', 'month', 'week', 'password'].includes(target.type)
      || target.closest('[role="combobox"], [role="switch"], [role="dialog"], [aria-haspopup], [aria-expanded="true"]')
      || document.querySelector('[role="dialog"][aria-modal="true"], dialog[open]')
      // El datalist nativo no expone si está abierto; Enter conserva su selección.
      || target.list) return
    event.preventDefault()
    if (!isLastStep) void goNext()
  }

  const checkBeforeRegistration = async (number = methods.getValues('expedientNumber')) => {
    if (methods.getValues('expedientNumber') !== number) {
      setConfirmOpen(false)
      return false
    }
    const result = await registeredExpedient.refetch({ cancelRefetch: false })
    // El borrador o el número pudieron cambiar mientras esperábamos la respuesta.
    if (!mounted.current || latestExternalChange.current || latestReviewingReferences.current
      || methods.getValues('expedientNumber') !== number) {
      setConfirmOpen(false)
      return false
    }
    if (result.data) {
      setConfirmOpen(false)
      return false
    }
    // Un fallo de red no impide intentar el registro.
    return true
  }

  const openRegistration = async () => {
    if (registrationLock.current || latestExternalChange.current || registeredProtocolId
      || latestReviewingReferences.current || registeredExpedient.isFetching
      || createProtocol.isPending || createProtocol.isSuccess) return
    registrationLock.current = true
    setCheckingRegistration(true)
    try {
      if (await checkBeforeRegistration()) setConfirmOpen(true)
    } finally {
      registrationLock.current = false
      setCheckingRegistration(false)
    }
  }

  const onSubmit = async (values: ProtocolFormValues) => {
    if (latestExternalChange.current || latestReviewingReferences.current || registeredProtocolId
      || createProtocol.isPending || createProtocol.isSuccess) {
      setConfirmOpen(false)
      return
    }
    setFormError(null)
    try {
      if (!await checkBeforeRegistration(values.expedientNumber)) return
      const protocol = await createProtocol.mutateAsync(toCreateProtocolInput(values))
      discard()
      setConfirmOpen(false)
      navigate(`/protocolos/${protocol.id}`)
    } catch (error) {
      setConfirmOpen(false)
      setFormError(error instanceof TypeError ? 'No se pudo conectar con el servidor. Tu borrador se conserva.' : getProtocolErrorMessage(error))
      if (error instanceof ApiError && error.status === 409
        && error.body?.code === 'PROTOCOL_EXPEDIENT_NUMBER_ALREADY_EXISTS') {
        await registeredExpedient.refetch({ cancelRefetch: false })
      }
    }
  }

  const confirmRegistration = async () => {
    if (registrationLock.current || latestExternalChange.current || registeredProtocolId
      || latestReviewingReferences.current || registeredExpedient.isFetching
      || createProtocol.isPending || createProtocol.isSuccess) return
    // Bloquear antes de la validación asíncrona para impedir un segundo envío.
    registrationLock.current = true
    setCheckingRegistration(true)
    try {
      await methods.handleSubmit(onSubmit, (errors: FieldErrors<ProtocolFormValues>) => {
        setConfirmOpen(false)
        const index = STEPS.findIndex((step) => protocolStepFields[step.key].some((field) => errors[field]))
        if (index >= 0) {
          setStepIndex(index)
          setReturnToSummary(false)
          setMaxStepReached(index)
        }
        setFormError('Revisa los campos indicados antes de registrar el protocolo.')
      })()
    } finally {
      registrationLock.current = false
      setCheckingRegistration(false)
    }
  }

  const discardAndExit = () => {
    if (discard()) navigate('/protocolos')
    else setExitError('No se pudo eliminar el borrador. Intenta nuevamente antes de salir.')
  }

  const changeExpedientNumber = () => {
    goToStep(1)
    if (stepIndex === 1) methods.setFocus('expedientNumber')
  }

  return (
    <div className="ex-protocol-wizard-layout">
      <section className="ex-protocol-wizard-navigation" aria-label="Avance del registro">
        <Stack gap={3}>
          <div className="ex-protocol-wizard-navigation-header">
            <strong>Paso {stepIndex + 1} de {STEPS.length}</strong>
          </div>
          {savedAt && (
            // hrl-nativo: estado textual del guardado, sin primitivo tipográfico en el kit.
            <span className="ex-protocol-wizard-saved">Borrador guardado {new Date(savedAt).toLocaleTimeString('es-PE', {
              hour: '2-digit', minute: '2-digit', hour12: false,
            })}</span>
          )}
          {/* hrl-nativo: referencia para suplir disabled, ausente en la API de Steps. */}
          <div ref={stepsRef} className="ex-protocol-wizard-steps">
            <Steps
              label="Pasos del registro"
              steps={STEPS.map((step, index) => ({
                key: step.id,
                title: step.label,
                note: index === stepIndex ? 'Estás aquí' : index > maxStepReached ? 'Pendiente'
                  : step.key === 'resumen' ? 'Por revisar' : stepValidity[step.key] ? 'Completo' : 'Falta completar',
                status: index === stepIndex ? 'partial' : index > maxStepReached || step.key === 'resumen' ? 'empty'
                  : stepValidity[step.key] ? 'ok' : 'error',
              }))}
              active={currentStep.id}
              onChange={(id) => {
                const index = STEPS.findIndex((step) => step.id === id)
                if (index >= 0 && index <= maxStepReached && index !== stepIndex) goToStep(index)
              }}
            />
          </div>
          <span className="ex-protocol-wizard-current" aria-hidden="true">{currentStep.label} · Estás aquí</span>
        </Stack>
      </section>

      <Stack gap={4} className="ex-protocol-wizard-content">
        {initial.status === 'invalid' && (
          <Alert tone="warning">Este borrador está dañado o es incompatible. Puedes descartarlo o guardar una nueva versión.</Alert>
        )}
        {referenceNotice && referenceNotice.correction.labels.length > 0 && (
          <Alert tone="warning" title="Datos del borrador actualizados">
            {`Se quitaron datos que dejaron de ser válidos: ${referenceNotice.correction.labels.join(', ')}. Vuelve a seleccionarlos.`}
          </Alert>
        )}
        {referenceReview.data?.unverified && (
          <Alert tone="warning" title="Verificación incompleta" action={
            <Button type="button" tone="ghost"
              disabled={reviewingReferences || checkingRegistration || createProtocol.isPending || createProtocol.isSuccess}
              onClick={() => {
                void referenceReview.refetch({ cancelRefetch: false })
              }}>
              Reintentar
            </Button>
          }>
            No se pudieron verificar algunos datos del borrador. Se conservaron sus valores.
          </Alert>
        )}
        {storageFailed && (
          <Alert tone="warning" title="Almacenamiento no disponible">
            No se pudo guardar o eliminar el borrador. Conserva esta pestaña abierta para no perder los datos.
          </Alert>
        )}
        {externalChange && (
          <Alert tone="warning" title="El borrador cambió en otra pestaña" action={
              <Stack direction="row" gap={2} wrap>
                <Button type="button" tone="ghost" disabled={createProtocol.isPending} onClick={onRestart}>
                  Cargar la otra versión
                </Button>
                <Button type="button" tone="ghost" disabled={createProtocol.isPending} onClick={() => { saveNow() }}>
                  Conservar esta versión
                </Button>
                {externalChange === 'removed' && (
                  <Button type="button" tone="ghost" disabled={createProtocol.isPending}
                    onClick={() => { if (discard()) onRestart() }}>
                    Empezar de cero
                  </Button>
                )}
              </Stack>
          }>
            {externalChange === 'removed'
              ? 'Otra pestaña eliminó el borrador. El guardado automático está pausado.'
              : 'Otra pestaña actualizó el borrador. El guardado automático está pausado.'}
          </Alert>
        )}

        {!createProtocol.isPending && !createProtocol.isSuccess && <ProtocolWizardExpedientNotice
          expedientNumber={expedientNumber}
          registeredProtocolId={registeredProtocolId}
          onChangeNumber={changeExpedientNumber}
          onViewProtocol={() => { if (registeredProtocolId) navigate(`/protocolos/${registeredProtocolId}`) }}
          onDiscard={() => { setExitError(null); setDiscardOpen(true) }}
        />}

        <FormProvider {...methods}>
          {/* hrl-nativo: formulario de react-hook-form, con validación por paso. */}
          <form
            onSubmit={(event) => event.preventDefault()}
            onKeyDown={handleStepEnter}
            noValidate
            className="ex-protocol-wizard-form"
          >
            <section className="ex-protocol-wizard-panel" aria-labelledby="protocol-step-title">
              <Stack direction="row" align="center" justify="between" gap={3} className="ex-protocol-wizard-header">
                <h2 ref={headingRef} tabIndex={-1} id="protocol-step-title" className="ex-protocol-wizard-title">{currentStep.label}</h2>
                <Button type="button" tone="danger" icon="sh-close"
                  disabled={createProtocol.isPending || checkingRegistration}
                  onClick={() => { setExitError(null); setExitOpen(true) }}>
                  Salir
                </Button>
              </Stack>
              {/* hrl-nativo: referencia del panel para conservar la animación GSAP entre pasos. */}
              <div ref={panelRef} className="ex-protocol-wizard-step-body">{currentStep.render((index) => goToStep(index, true))}</div>
            </section>

            {formError && (
              <Alert tone="error">{formError}</Alert>
            )}

            <Stack direction="row" justify="between" gap={3} wrap className="ex-protocol-wizard-actions">
              <Stack direction="row" align="center" gap={2}>
                <Button type="button" tone="ghost" onClick={goBack} disabled={stepIndex === 0}>
                  {/* GAP-ICON: CaretLeftIcon -> sh-chevron */}
                  <Icon name="sh-chevron" size={16} className="ex-protocol-chevron-back" />
                  Anterior
                </Button>
              </Stack>

              {isLastStep ? (
                <Button type="button" disabled={externalChange !== null || createProtocol.isPending || createProtocol.isSuccess
                  || checkingRegistration || registeredExpedient.isFetching || reviewingReferences || registeredProtocolId !== null}
                  onClick={() => { void openRegistration() }}>
                  Registrar protocolo
                </Button>
              ) : (
                <Button type="button" onClick={goNext}>
                  {returnToSummary ? 'Guardar y volver al resumen' : <span>
                    Continuar<span className="ex-protocol-wizard-next-destination">: {STEPS[stepIndex + 1].label}</span>
                  </span>}
                  <Icon name="sh-chevron" size={16} aria-hidden="true" />
                </Button>
              )}
            </Stack>
          </form>
        </FormProvider>
      </Stack>

      {exitOpen && <ProtocolWizardExitDialog
        externalChange={externalChange}
        error={exitError}
        onClose={() => setExitOpen(false)}
        onDiscard={discardAndExit}
        onSave={() => {
          if (saveNow()) navigate('/protocolos?vista=borradores')
          else setExitError('No se pudo guardar el borrador. Intenta nuevamente antes de salir.')
        }}
      />}

      {discardOpen && <ConfirmDialog
        open={discardOpen}
        onClose={() => setDiscardOpen(false)}
        onConfirm={discardAndExit}
        title="Descartar borrador"
        confirmLabel="Descartar y salir"
        cancelTone="danger"
        description={<Stack gap={3}>
          Se eliminará el borrador y volverás a la lista de protocolos. Esta acción no se puede deshacer.
          {externalChange && <Alert tone="warning">El borrador cambió en otra pestaña. También se eliminará esa versión.</Alert>}
          {exitError && <FormAlert>{exitError}</FormAlert>}
        </Stack>}
      />}

      {confirmOpen && (createProtocol.isPending || (!registeredProtocolId && !externalChange
        && !reviewingReferences)) && <ConfirmDialog
        open={confirmOpen}
        onClose={() => { if (!createProtocol.isPending && !registrationLock.current) setConfirmOpen(false) }}
        onConfirm={() => { void confirmRegistration() }}
        loading={createProtocol.isPending || checkingRegistration || registeredExpedient.isFetching}
        confirmLabel="Registrar"
        cancelTone="danger"
        tone="brand"
        title="Confirmar registro"
        description={
          isAmendment ? (
            <>
              ¿Confirmas registrar la enmienda del protocolo original{' '}
              {/* hrl-nativo: énfasis semántico del protocolo que se confirma. */}
              <strong>N° {originalProtocol?.expedientNumber ?? 'seleccionado'}</strong>? Revisa los datos del resumen antes
              de continuar. Una vez registrada no se puede editar.
            </>
          ) : (
            <>
              ¿Confirmas registrar el protocolo{' '}
              {/* hrl-nativo: énfasis semántico del expediente que se confirma. */}
              <strong>
                {expedientNumber || 'sin número de expediente'}
              </strong>
              ? Revisa los
              datos del resumen antes de continuar. Una vez registrado no se puede editar.
            </>
          )
        }
      />}
    </div>
  )
}
