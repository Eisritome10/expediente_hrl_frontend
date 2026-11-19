import { useEffect, useLayoutEffect, useRef, useState, type ReactElement } from 'react'
import { useNavigate } from 'react-router-dom'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { Alert, Button, Card, Icon, Stack, Steps } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { useCreateProtocol, useProtocol } from '@/hooks/useProtocols'
import { getProtocolErrorMessage } from '@/pages/protocols/protocol-error-messages'
import { TipoRegistroStep } from '@/pages/protocols/steps/TipoRegistroStep'
import { ExpedienteStep } from '@/pages/protocols/steps/ExpedienteStep'
import { EquipoStep } from '@/pages/protocols/steps/EquipoStep'
import { InstitucionPagoStep } from '@/pages/protocols/steps/InstitucionPagoStep'
import { HistoriaClinicaStep } from '@/pages/protocols/steps/HistoriaClinicaStep'
import { DocumentosAdjuntadosStep } from '@/pages/protocols/steps/DocumentosAdjuntadosStep'
import { ResumenStep } from '@/pages/protocols/steps/ResumenStep'
import { HC_REVIEW_FEE, protocolFormDefaultValues, protocolFormSchema, protocolStepFields, type ProtocolFormValues } from '@/schemas/protocol.schema'
import type { CreateProtocolInput } from '@/types/entities'

const STEPS: {
  id: string
  label: string
  key: keyof typeof protocolStepFields
  render: (goToStep: (index: number) => void) => ReactElement
}[] = [
  { id: 'tipo', label: 'Tipo de registro', key: 'tipo', render: () => <TipoRegistroStep /> },
  { id: 'expediente', label: 'Expediente', key: 'expediente', render: () => <ExpedienteStep /> },
  { id: 'equipo', label: 'Equipo y líneas', key: 'equipo', render: () => <EquipoStep /> },
  { id: 'institucionPago', label: 'Institución y pago', key: 'institucionPago', render: () => <InstitucionPagoStep /> },
  { id: 'historiaClinica', label: 'Historia clínica', key: 'historiaClinica', render: () => <HistoriaClinicaStep /> },
  { id: 'documentos', label: 'Documentos adjuntados', key: 'documentos', render: () => <DocumentosAdjuntadosStep /> },
  { id: 'resumen', label: 'Resumen', key: 'resumen', render: (goToStep) => <ResumenStep onEditStep={goToStep} /> },
]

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
  const navigate = useNavigate()
  const [stepIndex, setStepIndex] = useState(0)
  const [maxStepReached, setMaxStepReached] = useState(0)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const stepsRef = useRef<HTMLDivElement>(null)
  const createProtocol = useCreateProtocol()

  const methods = useForm<ProtocolFormValues>({
    resolver: zodResolver(protocolFormSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: protocolFormDefaultValues,
  })

  useGSAP(
    () => {
      if (!panelRef.current) return
      gsap.fromTo(panelRef.current, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' })
    },
    { dependencies: [stepIndex], scope: panelRef },
  )

  useEffect(() => {
    setMaxStepReached((current) => Math.max(current, stepIndex))
  }, [stepIndex])

  // Steps no expone disabled: conservar también el bloqueo de foco y clic del Stepper.
  useLayoutEffect(() => {
    stepsRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]').forEach((button, index) => {
      button.disabled = index > maxStepReached || index === stepIndex
    })
  }, [maxStepReached, stepIndex])

  const currentStep = STEPS[stepIndex]
  const isLastStep = stepIndex === STEPS.length - 1
  const expedientNumber = methods.watch('expedientNumber')
  const isAmendment = methods.watch('isAmendment')
  const originalProtocolId = methods.watch('originalProtocolId')
  const { data: originalProtocol } = useProtocol(isAmendment && originalProtocolId ? originalProtocolId : null)

  const goToStep = (index: number) => setStepIndex(Math.max(0, Math.min(index, STEPS.length - 1)))

  const goNext = async () => {
    const fields = protocolStepFields[currentStep.key]
    const isValid = fields.length === 0 || (await methods.trigger(fields))
    if (isValid) setStepIndex((index) => Math.min(index + 1, STEPS.length - 1))
  }

  const goBack = () => setStepIndex((index) => Math.max(index - 1, 0))

  const onSubmit = async (values: ProtocolFormValues) => {
    setFormError(null)
    try {
      const protocol = await createProtocol.mutateAsync(toCreateProtocolInput(values))
      setConfirmOpen(false)
      navigate(`/protocolos/${protocol.id}`)
    } catch (error) {
      setConfirmOpen(false)
      setFormError(getProtocolErrorMessage(error))
    }
  }

  return (
    <Stack gap={5}>
      <section className="ex-protocol-wizard-navigation" aria-label="Avance del registro">
        <Stack gap={3}>
          <div className="ex-protocol-wizard-navigation-header">
            <span>Registro de protocolo</span>
            <strong>Paso {stepIndex + 1} de {STEPS.length}</strong>
          </div>
          {/* hrl-nativo: referencia para suplir disabled, ausente en la API de Steps. */}
          <div ref={stepsRef} className="ex-protocol-wizard-steps">
            <Steps
              label="Pasos del registro"
              steps={STEPS.map((step, index) => ({
                key: step.id,
                title: step.label,
                status: index === stepIndex ? 'partial' : index <= maxStepReached ? 'ok' : 'empty',
              }))}
              active={currentStep.id}
              onChange={(id) => {
                const index = STEPS.findIndex((step) => step.id === id)
                if (index >= 0 && index <= maxStepReached && index !== stepIndex) goToStep(index)
              }}
            />
          </div>
          {/* hrl-nativo: el kit no tiene barra de progreso; progress conserva su semántica accesible. */}
          <progress value={stepIndex + 1} max={STEPS.length} aria-label="Avance del registro"
            aria-valuetext={`Paso ${stepIndex + 1} de ${STEPS.length}`} className="ex-protocol-wizard-progress" />
        </Stack>
      </section>

      <FormProvider {...methods}>
        {/* hrl-nativo: formulario de react-hook-form, con validación por paso. */}
        <form
          onSubmit={(event) => event.preventDefault()}
          noValidate
          className="ex-protocol-wizard-form"
        >
          <Card title={currentStep.label}>
            {/* hrl-nativo: referencia del panel para conservar la animación GSAP entre pasos. */}
            <div ref={panelRef}>{currentStep.render(goToStep)}</div>
          </Card>

          {formError && (
            <Alert tone="error">{formError}</Alert>
          )}

          <Stack direction="row" align="center" justify="between" gap={3} wrap>
            <Button type="button" tone="ghost" onClick={goBack} disabled={stepIndex === 0}>
              {/* GAP-ICON: CaretLeftIcon -> sh-chevron */}
              <Icon name="sh-chevron" size={16} className="ex-protocol-chevron-back" />
              Anterior
            </Button>

            {isLastStep ? (
              <Button type="button" onClick={() => setConfirmOpen(true)}>
                Registrar protocolo
              </Button>
            ) : (
              <Button type="button" onClick={goNext}>
                Siguiente
                <Icon name="sh-chevron" size={16} />
              </Button>
            )}
          </Stack>
        </form>
      </FormProvider>

      {confirmOpen && <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={methods.handleSubmit(onSubmit)}
        loading={createProtocol.isPending}
        confirmLabel="Registrar"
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
    </Stack>
  )
}
