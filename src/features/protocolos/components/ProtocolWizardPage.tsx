import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactElement } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { FormProvider, useForm, useWatch, type FieldErrors, type FieldPathValue } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useGSAP } from '@gsap/react'
import { useQueryClient } from '@tanstack/react-query'
import gsap from 'gsap'
import { Button, Icon, Stack } from '@hrl/core-ui'
import { FocusLayout } from '@/components/layout/FocusLayout'
import { FormStepper, type FormStepperStep } from '@/components/shared/form-stepper'
import { WizardFooter } from '@/components/shared/WizardFooter'
import { AutosaveBadge } from '@/features/protocolos/components/AutosaveBadge'
import { notify } from '@/lib/notify'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { useCreateProtocol, useProtocol, useRegisteredExpedient } from '@/features/protocolos/hooks/useProtocols'
import { useAuth } from '@/hooks/useAuth'
import { useProtocolDraft } from '@/features/protocolos/hooks/useProtocolDraft'
import { useProtocolPayment } from '@/features/protocolos/hooks/useProtocolPayment'
import { useDraftReferenceReview } from '@/features/protocolos/hooks/useDraftReferenceReview'
import {
  getDraftReferenceCorrection, type DraftReferenceCorrection, type DraftReferenceReview,
} from '@/features/protocolos/components/protocol-draft-references'
import { createProtocolDraftId, isProtocolDraftId, protocolDraftKey, protocolDraftProgress, readProtocolDraft } from '@/features/protocolos/components/protocol-wizard-draft'
import { FormAlert } from '@/components/shared/FormAlert'
import { getProtocolErrorMessage } from '@/features/protocolos/components/protocol-error-messages'
import { ProtocolWizardExitDialog } from '@/features/protocolos/components/ProtocolWizardExitDialog'
import { ProtocolWizardExpedientNotice } from '@/features/protocolos/components/ProtocolWizardExpedientNotice'
import { ApiError } from '@/types/common'
import { TipoRegistroStep } from '@/features/protocolos/components/steps/TipoRegistroStep'
import { ExpedienteStep } from '@/features/protocolos/components/steps/ExpedienteStep'
import { ProtocoloDocumentosStep } from '@/features/protocolos/components/steps/ProtocoloDocumentosStep'
import { EquipoInstitucionStep } from '@/features/protocolos/components/steps/EquipoInstitucionStep'
import { PagoTecnicasStep } from '@/features/protocolos/components/steps/PagoTecnicasStep'
import { ResumenStep } from '@/features/protocolos/components/steps/ResumenStep'
import { HC_REVIEW_FEE, createProtocolFormDefaultValues, protocolFormSchema, protocolStepFields, type ProtocolFormValues, type ProtocolStepKey } from '@/features/protocolos/schemas/protocol.schema'
import type { CreateProtocolInput } from '@/types/entities'
import { PROTOCOL_WIZARD_STEPS } from '@/features/protocolos/components/protocol-wizard-steps'
import { protocolStepValidity } from '@/features/protocolos/components/protocol-wizard-validation'
import { computeStepperProgress } from '@/components/shared/form-stepper-progress'
import { clampWizardProgressPercent, computeProtocolWizardFieldProgress } from '@/features/protocolos/components/protocol-wizard-progress'
import { useWizardDraftFiles } from '@/features/protocolos/hooks/useWizardDraftFiles'
import { attachmentsWithoutType, hasWizardDraftFiles, incompleteWizardRows } from '@/features/protocolos/components/protocol-draft-files'
import { promoteProtocolDraft } from '@/api/protocol-drafts'

const STEP_RENDERERS: Record<Exclude<ProtocolStepKey, 'documentos' | 'resumen'>, () => ReactElement> = {
  tipo: () => <TipoRegistroStep />,
  expediente: () => <ExpedienteStep />,
  equipoInstitucion: () => <EquipoInstitucionStep />,
  pagoTecnicas: () => <PagoTecnicasStep synchronizePayment={false} />,
}
const STEPS = PROTOCOL_WIZARD_STEPS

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
    clinicalHistoryReviewAmount: requiresClinicalHistoryReview ? (exonerado ? 0 : HC_REVIEW_FEE) : undefined,
    clinicalHistoryReceiptType: requiresClinicalHistoryReview ? (exonerado ? null : emptyToUndefined(values.clinicalHistoryReceiptType)) : undefined,
    clinicalHistoryReceiptNumber: requiresClinicalHistoryReview ? (exonerado ? null : emptyToUndefined(values.clinicalHistoryReceiptNumber)) : undefined,
    goodPracticesCertificate: usesClinicalHistory ? values.goodPracticesCertificate : false,
    informedConsent: values.informedConsent,
    attachedDocuments: attachedDocuments.length > 0 ? attachedDocuments : undefined,
  }
}

const WIZARD_UPLOAD_FAILURE_DURATION_MS = 8000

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
  const queryClient = useQueryClient()
  const [uploadingFiles, setUploadingFiles] = useState(false)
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
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousStorageFailed = useRef(false)
  const previousStep = useRef(stepIndex)
  const navigationLock = useRef(false)
  const createProtocol = useCreateProtocol()

  const methods = useForm<ProtocolFormValues>({ mode: 'onTouched', reValidateMode: 'onChange',
    resolver: zodResolver(protocolFormSchema),
    defaultValues: initial.status === 'ok' ? initial.draft.values : baseline,
  })
  const wizardFiles = useWizardDraftFiles(methods, draftId)
  const attachedDocuments = useWatch({ control: methods.control, name: 'attachedDocuments' })
  const incompleteFiles = incompleteWizardRows(wizardFiles.files, attachedDocuments)
  const filesWithoutType = attachmentsWithoutType(wizardFiles.files)
  const documentsIncomplete = incompleteFiles.length > 0 || filesWithoutType.length > 0
  const documentsError = incompleteFiles.length > 0
    ? 'Completa el nombre y selecciona el archivo de cada adjunto, o quita la fila antes de continuar.'
    : 'Falta el tipo de documento en algún adjunto. Edítalo y elige su tipo antes de continuar.'
  const registrationBusy = createProtocol.isPending || checkingRegistration || uploadingFiles || wizardFiles.busy
  // Esta lectura observa todos los datos sin publicar errores en react-hook-form.
  useProtocolPayment(methods)
  const watchedValues = useWatch({ control: methods.control }) as ProtocolFormValues
  const stepValidity = protocolStepValidity(watchedValues)
  stepValidity.documentos &&= !documentsIncomplete
  const stepFieldProgress = computeProtocolWizardFieldProgress(watchedValues, {
    maxStepReached,
    attachmentFiles: wizardFiles.files.attachments,
  })
  const { savedAt, storageFailed, externalChange, saveNow, discard } = useProtocolDraft({
    userId, draftId, methods, stepIndex, maxStepReached, baseline, initial,
  })
  useEffect(() => {
    if (storageFailed && !previousStorageFailed.current) {
      notify.error('No se pudo guardar o eliminar el borrador. Conserva esta pestaña abierta para no perder los datos.', {
        id: 'protocol-draft-storage-failed',
      })
    }
    previousStorageFailed.current = storageFailed
  }, [storageFailed])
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
    if (createProtocol.isPending || uploadingFiles || registrationLock.current) return // No cerrar mientras se registra o se suben archivos
    if (registeredProtocolId !== null || externalChange !== null || reviewingReferences) {
      setConfirmOpen(false)
    }
  }, [registeredProtocolId, externalChange, reviewingReferences, createProtocol.isPending, uploadingFiles])

  // Cierra confirmOpen cuando el usuario edita el número de expediente
  useEffect(() => {
    if (createProtocol.isPending || uploadingFiles || registrationLock.current) return
    setConfirmOpen(false)
  }, [expedientNumber, createProtocol.isPending, uploadingFiles])

  useGSAP(
    () => {
      if (!panelRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap.fromTo(panelRef.current, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out', clearProps: 'opacity,transform' })
    },
    { dependencies: [stepIndex], scope: panelRef },
  )

  useEffect(() => {
    if (createProtocol.isPending || uploadingFiles || createProtocol.isSuccess) return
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
  }, [referenceReview.data, referenceReview.isFetching, methods, stepIndex, initial, createProtocol.isPending, uploadingFiles, createProtocol.isSuccess])

  useLayoutEffect(() => {
    if (previousStep.current === stepIndex) return
    const frame = requestAnimationFrame(() => {
      previousStep.current = stepIndex
      // Después del autoFocus de los controles montados, anunciar el encabezado enfocado.
      headingRef.current?.focus({ preventScroll: true })
      headingRef.current?.closest('main')?.scrollTo({ top: 0, behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [stepIndex])

  const currentStep = STEPS[stepIndex]
  const isLastStep = stepIndex === STEPS.length - 1
  const wizardStepperSteps: FormStepperStep[] = STEPS.map((step, index) => ({
    id: step.id,
    label: step.label,
    disabled: registrationBusy || createProtocol.isSuccess || index > maxStepReached,
    isSummary: step.key === 'resumen',
    completed: step.key === 'resumen' ? false : Boolean(stepValidity[step.key]),
    progress: step.key === 'resumen' ? undefined : stepFieldProgress[step.key],
    state: index === stepIndex ? 'current' : index > maxStepReached ? 'pending'
      : step.key === 'resumen' ? 'review' : stepValidity[step.key] ? 'complete' : 'incomplete',
  }))
  const wizardProgressPercent = clampWizardProgressPercent(computeStepperProgress(wizardStepperSteps).percent, isLastStep)
  const isAmendment = methods.watch('isAmendment')
  const originalProtocolId = methods.watch('originalProtocolId')
  const { data: originalProtocol } = useProtocol(isAmendment && originalProtocolId ? originalProtocolId : null)

  const goToStep = (index: number, fromSummary = false) => {
    if (registrationLock.current || registrationBusy || createProtocol.isSuccess) return
    const nextIndex = Math.max(0, Math.min(index, STEPS.length - 1))
    setReturnToSummary(fromSummary && nextIndex !== STEPS.length - 1)
    setStepIndex(nextIndex)
    setMaxStepReached((current) => Math.max(current, nextIndex))
  }

  const goNext = async () => {
    if (navigationLock.current || registrationLock.current || registrationBusy || isLastStep || registeredProtocolId !== null) return
    navigationLock.current = true
    try {
      const fields = protocolStepFields[currentStep.key]
      const isValid = fields.length === 0 || (await methods.trigger(fields, { shouldFocus: true }))
      if (currentStep.key === 'documentos' && documentsIncomplete) {
        setFormError(documentsError)
        return
      }
      setFormError(null)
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
      || document.querySelector('[role="dialog"], [role="alertdialog"]')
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
    if (documentsIncomplete) {
      setFormError(documentsError)
      goToStep(STEPS.findIndex((step) => step.key === 'documentos'))
      return
    }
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
    if (incompleteWizardRows(wizardFiles.files, values.attachedDocuments).length || attachmentsWithoutType(wizardFiles.files).length) {
      setConfirmOpen(false)
      setStepIndex(STEPS.findIndex((step) => step.key === 'documentos'))
      setFormError('Completa el nombre, el archivo y el tipo de documento de cada adjunto, o quita la fila antes de registrar.')
      return
    }
    const hadFiles = hasWizardDraftFiles(wizardFiles.files)
    let protocol: { id: string }
    try {
      if (!await checkBeforeRegistration(values.expedientNumber)) return
      protocol = await createProtocol.mutateAsync(toCreateProtocolInput(values))
    } catch (error) {
      setConfirmOpen(false)
      setFormError(error instanceof TypeError ? 'No se pudo conectar con el servidor. Tu borrador se conserva.' : getProtocolErrorMessage(error))
      if (error instanceof ApiError && error.status === 409
        && error.body?.code === 'PROTOCOL_EXPEDIENT_NUMBER_ALREADY_EXISTS') {
        await registeredExpedient.refetch({ cancelRefetch: false })
      }
      return
    }
    discard()
    if (hadFiles) {
      setUploadingFiles(true)
      let result: Awaited<ReturnType<typeof promoteProtocolDraft>> | null = null
      for (let attempt = 0; attempt < 2 && !result; attempt += 1) {
        try {
          result = await promoteProtocolDraft(draftId, protocol.id)
        } catch {
          // se reintenta una vez
        }
      }
      const failedNames = result === null
        ? wizardFiles.files.attachments.flatMap((file) => (file ? [file.originalName] : []))
        : result.pending.map((item) => item.documentName ?? item.originalName)
      if (result === null || result.pending.length > 0) {
        notify.error('El protocolo se registró, pero algunos archivos no se pudieron adjuntar.', {
          duration: WIZARD_UPLOAD_FAILURE_DURATION_MS,
          description: `${failedNames.join(', ')} Súbelos desde el detalle del protocolo.`,
        })
      }
      await Promise.allSettled([
        queryClient.invalidateQueries({ queryKey: ['protocol-files', protocol.id] }),
        queryClient.invalidateQueries({ queryKey: ['protocols'] }),
      ])
      setUploadingFiles(false)
    }
    setConfirmOpen(false)
    navigate(`/protocolos/${protocol.id}`)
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
    if (discard()) {
      void wizardFiles.discardServer()
      navigate('/protocolos')
    } else setExitError('No se pudo eliminar el borrador. Intenta nuevamente antes de salir.')
  }

  const changeExpedientNumber = () => {
    goToStep(1)
    if (stepIndex === 1) methods.setFocus('expedientNumber')
  }

  const exitDisabled = registrationBusy
  const openExit = () => {
    if (exitDisabled || registrationLock.current) return
    setExitError(null)
    setExitOpen(true)
  }

  return (
    <FocusLayout
      breadcrumbs={[{ label: 'Protocolos', to: '/protocolos' }, { label: 'Nuevo protocolo' }]}
      onNavigateCrumb={openExit}
      onExit={openExit}
      exitDisabled={exitDisabled}
      status={<AutosaveBadge savedAt={savedAt} storageFailed={storageFailed} paused={externalChange !== null} />}
      aside={<FormStepper
        label="Pasos del registro"
        percent={wizardProgressPercent}
        steps={wizardStepperSteps}
        activeId={currentStep.id}
        onSelect={(id) => {
          const index = STEPS.findIndex((step) => step.id === id)
          if (index >= 0 && index <= maxStepReached && index !== stepIndex) goToStep(index)
        }}
      />}
      footer={
        <div data-slot="protocol-wizard-actions">
          <WizardFooter
            onPrevious={stepIndex > 0 ? goBack : undefined}
            previousDisabled={registrationBusy || createProtocol.isSuccess}
          >
            {isLastStep ? (
              <Button data-slot="button" type="button" tone="cta"
                disabled={externalChange !== null || registrationBusy || createProtocol.isSuccess
                  || checkingRegistration || registeredExpedient.isFetching || reviewingReferences || registeredProtocolId !== null}
                onClick={() => { void openRegistration() }}>
                {uploadingFiles ? 'Subiendo archivos…' : 'Registrar protocolo'}
              </Button>
            ) : (
              <Button data-slot="button" type="button" tone="cta" onClick={goNext}
                disabled={registrationBusy || createProtocol.isSuccess || registeredProtocolId !== null} className="ex-wizard-page__continue">
                {returnToSummary ? (
                  <>
                    <span className="ex-wizard-page__compact-label">Guardar</span>
                    <span className="ex-wizard-page__full-label">Guardar y volver al resumen</span>
                  </>
                ) : (
                  <span>Continuar<span className="ex-wizard-page__full-label">: {STEPS[stepIndex + 1].label}</span></span>
                )}
                <Icon name="sh-chevron" />
              </Button>
            )}
          </WizardFooter>
        </div>
      }
    >
      <Stack data-slot="protocol-wizard-content" gap={4} className="ex-wizard-page">
        {uploadingFiles && <p role="status" className="ex-wizard-page__upload-status">El protocolo se registró. Subiendo archivos, espera a que termine la operación.</p>}
        {initial.status === 'invalid' && (
          // hrl-nativo: Alert no reenvía role ni admite títulos y acciones sin anidar regiones live.
          <Stack role="alert" data-slot="alert" gap={2} className="ex-wizard-notice">
            <div data-slot="alert-description">
              Este borrador está dañado o es incompatible. Puedes descartarlo o guardar una nueva versión.
            </div>
          </Stack>
        )}
        {referenceNotice && referenceNotice.correction.labels.length > 0 && (
          // hrl-nativo: Alert no reenvía role ni admite títulos y acciones sin anidar regiones live.
          <Stack role="alert" data-slot="alert" gap={2} className="ex-wizard-notice">
            <strong data-slot="alert-title">Datos del borrador actualizados</strong>
            <div data-slot="alert-description">
              {`Se quitaron datos que dejaron de ser válidos: ${referenceNotice.correction.labels.join(', ')}. Vuelve a seleccionarlos.`}
            </div>
          </Stack>
        )}
        {referenceReview.data?.unverified && (
          // hrl-nativo: Alert no reenvía role ni admite títulos y acciones sin anidar regiones live.
          <Stack role="alert" data-slot="alert" gap={2} className="ex-wizard-notice">
            <strong data-slot="alert-title">Verificación incompleta</strong>
            <div data-slot="alert-description">
              No se pudieron verificar algunos datos del borrador. Se conservaron sus valores.
              <Button data-slot="button" type="button" tone="plain"
                disabled={reviewingReferences || checkingRegistration || createProtocol.isPending || createProtocol.isSuccess}
                onClick={() => { void referenceReview.refetch({ cancelRefetch: false }) }}>
                Reintentar
              </Button>
            </div>
          </Stack>
        )}
        {storageFailed && (
          // hrl-nativo: Alert no reenvía role ni admite títulos y acciones sin anidar regiones live.
          <Stack role="alert" data-slot="alert" gap={2} className="ex-wizard-notice">
            <strong data-slot="alert-title">Almacenamiento no disponible</strong>
            <div data-slot="alert-description">
              No se pudo guardar o eliminar el borrador. Conserva esta pestaña abierta para no perder los datos.
            </div>
          </Stack>
        )}
        {externalChange && (
          // hrl-nativo: Alert no reenvía role ni admite títulos y acciones sin anidar regiones live.
          <Stack role="alert" data-slot="alert" gap={2} className="ex-wizard-notice">
            <strong data-slot="alert-title">El borrador cambió en otra pestaña</strong>
            <div data-slot="alert-description">
              {externalChange === 'removed'
                ? 'Otra pestaña eliminó el borrador. El guardado automático está pausado.'
                : 'Otra pestaña actualizó el borrador. El guardado automático está pausado.'}
              <Stack direction="row" wrap gap={2} data-slot="protocol-draft-conflict-actions" className="ex-wizard-page__notice-actions">
                <Button data-slot="button" type="button" tone="plain" disabled={registrationBusy || createProtocol.isSuccess} onClick={onRestart}>
                  Cargar la otra versión
                </Button>
                <Button data-slot="button" type="button" tone="plain" disabled={registrationBusy || createProtocol.isSuccess}
                  onClick={() => { if (saveNow()) notify.success('Borrador guardado.') }}>
                  Conservar esta versión
                </Button>
                {externalChange === 'removed' && (
                  <Button data-slot="button" type="button" tone="plain" disabled={registrationBusy || createProtocol.isSuccess}
                    onClick={() => { if (discard()) onRestart() }}>
                    Empezar de cero
                  </Button>
                )}
              </Stack>
            </div>
          </Stack>
        )}

        {!createProtocol.isPending && !createProtocol.isSuccess && <ProtocolWizardExpedientNotice
          registeredProtocolId={registeredProtocolId}
          onChangeNumber={changeExpedientNumber}
          onViewProtocol={() => { if (registeredProtocolId) navigate(`/protocolos/${registeredProtocolId}`) }}
          onDiscard={() => { setExitError(null); setDiscardOpen(true) }}
        />}

        <FormProvider {...methods}>
          <form
            data-slot="protocol-wizard-form"
            onSubmit={(event) => event.preventDefault()}
            onKeyDown={handleStepEnter}
            noValidate
            className="ex-wizard-page__form"
          >
            <Stack as="section" gap={4} data-slot="protocol-wizard-panel" className="ex-wizard-page__panel" aria-labelledby="protocol-step-title">
              <header className="ex-wizard-page__step-header">
                <h2 data-slot="protocol-step-title" ref={headingRef} tabIndex={-1} id="protocol-step-title"
                  className="ex-wizard-page__step-title">{currentStep.label}</h2>
                <p className="ex-wizard-page__step-description">{currentStep.description}</p>
              </header>
              {formError && <FormAlert>{formError}</FormAlert>}
              <div data-slot="protocol-wizard-step-body" ref={panelRef}>{currentStep.key === 'documentos'
                ? <ProtocoloDocumentosStep wizardFiles={wizardFiles} />
                : currentStep.key === 'resumen'
                  ? <ResumenStep files={wizardFiles.files} loadDraftFile={wizardFiles.loadFile} onEditStep={(key) => goToStep(STEPS.findIndex((step) => step.key === key), true)} />
                  : STEP_RENDERERS[currentStep.key]()}</div>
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
          if (saveNow()) {
            notify.success('Borrador guardado.')
            navigate('/protocolos?vista=borradores')
          } else setExitError('No se pudo guardar el borrador. Intenta nuevamente antes de salir.')
        }}
      />}

      {discardOpen && <ConfirmDialog
        open={discardOpen}
        onClose={() => setDiscardOpen(false)}
        onConfirm={discardAndExit}
        title="Descartar borrador"
        confirmLabel="Descartar y salir"
        cancelTone="ghost"
        description={<Stack gap={3} data-slot="protocol-discard-description">
          Se eliminará el borrador y volverás a la lista de protocolos. Esta acción no se puede deshacer.
          {externalChange && (
            // hrl-nativo: Alert no reenvía role; conservar alert sin anidar regiones status.
            <Stack role="alert" data-slot="alert" gap={2} className="ex-wizard-notice">
              <div data-slot="alert-description">El borrador cambió en otra pestaña. También se eliminará esa versión.</div>
            </Stack>
          )}
          {exitError && <FormAlert>{exitError}</FormAlert>}
        </Stack>}
      />}

      {confirmOpen && (registrationBusy || (!registeredProtocolId && !externalChange
        && !reviewingReferences)) && <ConfirmDialog
        open={confirmOpen}
        onClose={() => { if (!registrationBusy && !registrationLock.current) setConfirmOpen(false) }}
        onConfirm={() => { void confirmRegistration() }}
        loading={registrationBusy || registeredExpedient.isFetching}
        confirmLabel={uploadingFiles ? 'Subiendo archivos…' : 'Registrar'}
        cancelTone="ghost"
        tone="brand"
        title="Confirmar registro"
        description={uploadingFiles ? 'El protocolo se registró. Subiendo archivos, espera a que termine la operación.' :
          isAmendment ? (
            <>
              ¿Confirmas registrar la enmienda del protocolo original{' '}
              <strong data-slot="protocol-confirm-original" className="ex-wizard-code">N° {originalProtocol?.expedientNumber ?? 'seleccionado'}</strong>? Revisa los datos del resumen antes
              de continuar. El personal puede editar los datos mientras el protocolo no esté finalizado.
            </>
          ) : (
            <>
              ¿Confirmas registrar el protocolo{' '}
              <strong data-slot="protocol-confirm-expedient" className="ex-wizard-code">
                {expedientNumber || 'sin número de expediente'}
              </strong>
              ? Revisa los
              datos del resumen antes de continuar. El personal puede editar los datos mientras el protocolo no esté finalizado.
            </>
          )
        }
      />}
    </FocusLayout>
  )
}
