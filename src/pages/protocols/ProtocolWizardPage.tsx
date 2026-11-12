import { useEffect, useRef, useState, type ReactElement } from 'react'
import { useNavigate } from 'react-router-dom'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { Progress } from '@/components/shadcn/progress'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Stepper, type StepDefinition } from '@/components/ui/Stepper'
import { useCreateProtocol, useProtocol } from '@/hooks/useProtocols'
import { getProtocolErrorMessage } from '@/pages/protocols/protocol-error-messages'
import { TipoRegistroStep } from '@/pages/protocols/steps/TipoRegistroStep'
import { ExpedienteStep } from '@/pages/protocols/steps/ExpedienteStep'
import { EquipoStep } from '@/pages/protocols/steps/EquipoStep'
import { InstitucionPagoStep } from '@/pages/protocols/steps/InstitucionPagoStep'
import { HistoriaClinicaStep } from '@/pages/protocols/steps/HistoriaClinicaStep'
import { ResumenStep } from '@/pages/protocols/steps/ResumenStep'
import { HC_REVIEW_FEE, protocolFormDefaultValues, protocolFormSchema, protocolStepFields, type ProtocolFormValues } from '@/schemas/protocol.schema'
import type { CreateProtocolInput } from '@/types/entities'
import { FormAlert } from '@/components/ui/FormAlert'

const STEPS: (StepDefinition & {
  key: keyof typeof protocolStepFields
  render: (goToStep: (index: number) => void) => ReactElement
})[] = [
  { id: 'tipo', label: 'Tipo de registro', key: 'tipo', render: () => <TipoRegistroStep /> },
  { id: 'expediente', label: 'Expediente', key: 'expediente', render: () => <ExpedienteStep /> },
  { id: 'equipo', label: 'Equipo y líneas', key: 'equipo', render: () => <EquipoStep /> },
  { id: 'institucionPago', label: 'Institución y pago', key: 'institucionPago', render: () => <InstitucionPagoStep /> },
  { id: 'historiaClinica', label: 'Historia clínica', key: 'historiaClinica', render: () => <HistoriaClinicaStep /> },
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
  }
}

export function ProtocolWizardPage() {
  const navigate = useNavigate()
  const [stepIndex, setStepIndex] = useState(0)
  const [maxStepReached, setMaxStepReached] = useState(0)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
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
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold text-text">Nuevo protocolo</h1>
        <p className="text-sm text-text-muted">Completa los pasos para registrar un nuevo protocolo de investigación.</p>
      </div>

      <Card className="flex flex-col gap-4 p-5">
        <Stepper steps={STEPS} currentIndex={stepIndex} maxReachedIndex={maxStepReached} onStepClick={goToStep} />
        <Progress
          value={((stepIndex + 1) / STEPS.length) * 100}
          aria-label="Avance del registro"
          getValueLabel={() => `Paso ${stepIndex + 1} de ${STEPS.length}`}
          className="h-1.5"
        />
      </Card>

      <FormProvider {...methods}>
        <form
          onSubmit={(event) => event.preventDefault()}
          noValidate
          className="flex flex-col gap-6"
        >
          <Card className="p-6">
            <div ref={panelRef}>{currentStep.render(goToStep)}</div>
          </Card>

          {formError && (
            <FormAlert>{formError}</FormAlert>
          )}

          <div className="flex items-center justify-between gap-3">
            <Button type="button" variant="secondary" onClick={goBack} disabled={stepIndex === 0}>
              <CaretLeftIcon size={16} />
              Anterior
            </Button>

            {isLastStep ? (
              <Button type="button" onClick={() => setConfirmOpen(true)}>
                Registrar protocolo
              </Button>
            ) : (
              <Button type="button" onClick={goNext}>
                Siguiente
                <CaretRightIcon size={16} />
              </Button>
            )}
          </div>
        </form>
      </FormProvider>

      <ConfirmDialog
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
              <strong>N° {originalProtocol?.expedientNumber ?? 'seleccionado'}</strong>? Revisa los datos del resumen antes
              de continuar. Una vez registrada no se puede editar.
            </>
          ) : (
            <>
              ¿Confirmas registrar el protocolo{' '}
              <strong>
                {expedientNumber || 'sin número de expediente'}
              </strong>
              ? Revisa los
              datos del resumen antes de continuar. Una vez registrado no se puede editar.
            </>
          )
        }
      />
    </div>
  )
}
