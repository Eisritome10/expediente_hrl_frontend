import { FileVisual } from '@/components/shared/FileVisual'
import { DraftFileActions } from '../DraftFileActions'
import { RECEIPT_TYPE_LABELS } from '@/lib/comprobante'
import type { ReactNode } from 'react'
import { useFormContext } from 'react-hook-form'
import { Pencil } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { useAgreementsList } from '@/hooks/useAgreements'
import { useDestinationsList } from '@/hooks/useDestinations'
import { useInstitutionFaculties, useInstitutionsList } from '@/hooks/useInstitutions'
import { useModalitiesList } from '@/hooks/useModalities'
import { useProtocol } from '@/features/protocolos/hooks/useProtocols'
import { useResearchersList } from '@/hooks/useResearchers'
import { useResearchLinesByType } from '@/hooks/useResearchLines'
import { HC_REVIEW_FEE, type ProtocolFormValues, type ProtocolStepKey } from '@/features/protocolos/schemas/protocol.schema'
import { protocolStepValidity } from '@/features/protocolos/components/protocol-wizard-validation'
import { formatDisplayDate } from '@/lib/iso-date'
import { incompleteWizardRows, type WizardDraftFiles } from '@/features/protocolos/components/protocol-draft-files'
import type { ProtocolDraftFile } from '@/types/entities'

const CATALOG_LIMIT = 100

function SummaryRow({ label, value, wide = false, mono = false, draftFile, load }: {
  label: string; value: string; wide?: boolean; mono?: boolean; draftFile?: ProtocolDraftFile | null
  load?: () => Promise<Blob>
}) {
  return (
    <div data-slot="summary-row" className={cn('grid min-w-0 gap-1', wide && 'col-span-full')}>
      <dt data-slot="summary-label" className="min-w-0 font-mono text-2xs font-medium tracking-wide text-muted-foreground uppercase [overflow-wrap:anywhere]">{label}</dt>
      <dd data-slot="summary-value" data-empty={!value.trim()} className={cn(
        'm-0 break-words text-sm [overflow-wrap:anywhere]',
        mono && 'font-mono tabular-nums',
        !value.trim() && 'font-normal text-muted-foreground',
      )}>{draftFile ? <><span className="flex min-w-0 items-center gap-3"><FileVisual name={draftFile.originalName} /><span className="min-w-0 [overflow-wrap:anywhere]">{value.trim()}</span></span>{load && <DraftFileActions file={draftFile} load={load} />}</> : value.trim() || 'No registrado'}</dd>
    </div>
  )
}

function SummarySection({ title, onEdit, incomplete, wide = false, children }: {
  title: string; onEdit: () => void; incomplete: boolean; wide?: boolean; children: ReactNode
}) {
  return (
    <Card className={cn('min-w-0 gap-3 p-4', wide && 'col-span-full', incomplete && 'bg-warning-soft')}>
      <div data-slot="summary-section-header" className="flex flex-wrap items-center gap-2">
        <h3 data-slot="summary-section-title" className={cn("section-heading mr-auto text-section font-semibold", incomplete && "before:bg-warning")}>{title}</h3>
        {incomplete && <Badge className="bg-warning-soft text-warning-foreground">Falta completar</Badge>}
        <Button type="button" variant="ghost" onClick={onEdit} size="sm" aria-label={`Editar ${title}`}>
          <Pencil aria-hidden="true" className="size-3.5" />
          Editar
        </Button>
      </div>
      <Separator />
      <dl data-slot="summary-list" className={cn(
        'm-0 grid gap-x-4 gap-y-2 @min-[680px]/summary:grid-cols-2',
        wide && '@min-[680px]/summary:grid-cols-3',
      )}>{children}</dl>
    </Card>
  )
}

export function ResumenStep({ onEditStep, files, loadDraftFile }: {
  onEditStep: (key: ProtocolStepKey) => void
  files?: WizardDraftFiles
  loadDraftFile?: (file: ProtocolDraftFile) => () => Promise<Blob>
}) {
  const { watch } = useFormContext<ProtocolFormValues>()
  const values = watch()
  const validity = protocolStepValidity(values)
  const attachedDocuments = (values.attachedDocuments ?? [])
    .map(({ value }) => value.trim().toUpperCase())
    .filter(Boolean)

  const researchers = useResearchersList({ page: 1, limit: CATALOG_LIMIT })
  const institutions = useInstitutionsList({ page: 1, limit: CATALOG_LIMIT })
  const faculties = useInstitutionFaculties(values.institutionId || null, { enabled: Boolean(values.facultyId) })
  const destinations = useDestinationsList({ page: 1, limit: CATALOG_LIMIT })
  const modalities = useModalitiesList({ page: 1, limit: CATALOG_LIMIT })
  const agreements = useAgreementsList({ limit: CATALOG_LIMIT })
  const lineasHrl = useResearchLinesByType('HRL')
  const lineasMeta2030 = useResearchLinesByType('META_2030')
  const { data: originalProtocol } = useProtocol(
    values.isAmendment && values.originalProtocolId ? values.originalProtocolId : null,
  )

  const exonerado = values.isAmendment || values.isAgreement
  const amount = exonerado ? 'Exonerado (S/ 0.00)'
    : Number.isFinite(values.reviewPayment) ? `S/ ${Number(values.reviewPayment).toFixed(2)}` : ''

  const researcherLabel = (id: string) => {
    const researcher = researchers.data?.data.find((item) => item.id === id)
    return researcher ? `${researcher.firstName} ${researcher.lastName}` : ''
  }
  const researcherList = (ids: string[]) => ids.map(researcherLabel).filter(Boolean).join(', ')

  const institutionLabel = institutions.data?.data.find((item) => item.id === values.institutionId)?.name ?? ''
  const facultyLabel = faculties.data?.find((item) => item.id === values.facultyId)?.name ?? ''
  const destinationLabels = values.destinationIds
    .map((id) => destinations.data?.data.find((item) => item.id === id)?.description)
    .filter(Boolean)
    .join(', ')
  const modalityLabel = modalities.data?.data.find((item) => item.id === values.modalityId)?.name ?? ''
  const agreementLabel = agreements.data?.data.find((item) => item.id === values.agreementId)?.name ?? ''
  const hrlResearchLineLabel = lineasHrl.data?.data.find((item) => item.id === values.hrlResearchLineId)?.name ?? ''
  const meta2030ResearchLineLabel = lineasMeta2030.data?.data.find((item) => item.id === values.meta2030ResearchLineId)?.name ?? ''

  return (
    <div data-slot="protocol-summary" className="@container/summary min-w-0 space-y-3">
      <Card className="gap-3 p-4">
        <h3 data-slot="summary-overview-title" className="section-heading text-section font-semibold before:bg-warning">Datos clave</h3>
        <Separator />
        <dl data-slot="summary-highlights" className="m-0 grid gap-x-4 gap-y-2 @min-[560px]/summary:grid-cols-2 @min-[680px]/summary:grid-cols-3 [&_[data-slot=summary-value]:not([data-empty=true])]:font-semibold">
          <SummaryRow label="N° de expediente" value={values.expedientNumber} mono />
          <SummaryRow label="Investigador principal" value={researcherLabel(values.principalInvestigatorId)} />
          <SummaryRow label="Monto de revisión" value={amount} mono />
          <SummaryRow label="Título del proyecto" value={values.title} wide />
        </dl>
        <div data-slot="summary-type" className={cn('mt-3 space-y-2 pt-2', !validity.tipo && 'bg-warning-soft p-2')}>
          <Separator className="mb-2" />
          <div data-slot="summary-type-header" className="flex flex-wrap items-center gap-2">
            <h4 data-slot="summary-type-title" className="section-heading mr-auto text-section font-semibold">Tipo de registro</h4>
            {!validity.tipo && <Badge className="bg-warning-soft text-warning-foreground">Falta completar</Badge>}
            <Button type="button" variant="ghost" onClick={() => onEditStep('tipo')} size="sm" aria-label="Editar Tipo de registro">
              <Pencil aria-hidden="true" className="size-3.5" />
              Editar
            </Button>
          </div>
          <dl data-slot="summary-type-list" className="m-0 grid gap-x-4 gap-y-2 @min-[560px]/summary:grid-cols-2">
              <SummaryRow
                label="Tipo"
                value={values.isAmendment ? 'Enmienda de un protocolo finalizado' : 'Nuevo protocolo'}
              />
              {values.isAmendment && (
                <SummaryRow
                  label="Protocolo original"
                  mono
                  value={originalProtocol ? `N° ${originalProtocol.expedientNumber}` : values.originalProtocolId}
                />
              )}
            </dl>
        </div>
      </Card>

      <div data-slot="summary-sections" className="grid min-w-0 grid-cols-1 items-start gap-3 @min-[680px]/summary:grid-cols-2">
        <SummarySection wide title="Expediente y líneas" incomplete={!validity.expediente} onEdit={() => onEditStep('expediente')}>
          <SummaryRow
            label="N° de expediente"
            mono
            value={values.expedientNumber}
          />
          <SummaryRow label="Fecha de recepción" mono value={formatDisplayDate(values.receptionDate.slice(0, 10))} />
          <SummaryRow label="Título" value={values.title} wide />
          <SummaryRow label="Diseño del estudio" value={values.studyDesign} wide />
          <SummaryRow label="Lugar de ejecución" value={values.executionLocation} />
          <SummaryRow label="Institucional" value={values.isInstitutional ? 'Sí' : 'No'} />
          <SummaryRow label="Destinos (memos)" value={destinationLabels} />
          <SummaryRow label="Línea HRL" value={hrlResearchLineLabel} />
          <SummaryRow label="Línea Meta 2030" value={meta2030ResearchLineLabel} />
        </SummarySection>

        <SummarySection title="Equipo e institución" incomplete={!validity.equipoInstitucion} onEdit={() => onEditStep('equipoInstitucion')}>
          <SummaryRow label="Investigador principal" value={researcherLabel(values.principalInvestigatorId)} />
          <SummaryRow label="Coinvestigadores" value={researcherList(values.coinvestigatorIds)} />
          <SummaryRow label="Asesores" value={researcherList(values.advisorIds)} />
          <SummaryRow label="Institución" value={institutionLabel} />
          <SummaryRow label="Facultad" value={facultyLabel} />
        </SummarySection>

        <SummarySection title="Pago y Técnicas e Instrumentos" incomplete={!validity.pagoTecnicas} onEdit={() => onEditStep('pagoTecnicas')}>
          <SummaryRow label="Propósito de revisión" value={values.reviewPurpose} />
          <SummaryRow label="Modalidad" value={modalityLabel} />
          <SummaryRow label="Convenio" value={values.isAgreement ? agreementLabel : 'No'} />
          <SummaryRow label="Pago de revisión" mono value={amount} />
          {!exonerado && <>
            <SummaryRow label="Tipo de comprobante" value={RECEIPT_TYPE_LABELS[values.receiptType] ?? ''} />
            <SummaryRow label="N° de comprobante" mono value={values.reviewReceipt} />
          </>}
          <SummaryRow label="Consentimiento informado" value={values.informedConsent ? 'Sí' : 'No'} />
          <SummaryRow label="Uso de historias clínicas" value={values.usesClinicalHistory ? 'Sí' : 'No'} />
          {values.usesClinicalHistory && (
            <SummaryRow label="Requiere revisión de HC de estadística" value={values.requiresClinicalHistoryReview ? 'Sí' : 'No'} />
          )}
          {values.usesClinicalHistory && values.requiresClinicalHistoryReview && (
            <>
              <SummaryRow label="Monto de estadística" mono value={exonerado ? 'Exonerado (S/ 0.00)' : `S/ ${HC_REVIEW_FEE.toFixed(2)}`} />
              {!exonerado && <>
              <SummaryRow label="Tipo de comprobante de estadística" value={RECEIPT_TYPE_LABELS[values.clinicalHistoryReceiptType] ?? ''} />
              <SummaryRow label="N° de comprobante de estadística" mono value={values.clinicalHistoryReceiptNumber} />
              </>}
            </>
          )}
          {values.usesClinicalHistory && (
            <SummaryRow label="Certificado de buenas prácticas" value={values.goodPracticesCertificate ? 'Sí' : 'No'} />
          )}
        </SummarySection>

        <SummarySection wide title="Protocolo" incomplete={false} onEdit={() => onEditStep('documentos')}>
          <SummaryRow label="Archivo del protocolo" draftFile={files?.protocol}
            load={files?.protocol && loadDraftFile ? loadDraftFile(files.protocol) : undefined}
            value={files?.protocol?.originalName ?? 'Sin archivo'} />
        </SummarySection>
        <SummarySection wide title="Adjuntos" incomplete={!validity.documentos || Boolean(files && incompleteWizardRows(files, values.attachedDocuments).length)} onEdit={() => onEditStep('documentos')}>
          {files ? <>
            {values.attachedDocuments.map(({ value }, index) => {
              const attachment = files.attachments[index] ?? null
              return value.trim() || attachment ? (
                <SummaryRow key={index} label={value.trim().toUpperCase() || `Documento ${index + 1}: falta el nombre`}
                  draftFile={attachment} value={attachment?.originalName ?? 'Sin archivo'}
                  load={attachment && loadDraftFile ? loadDraftFile(attachment) : undefined} />
              ) : null
            })}
            {!values.attachedDocuments.length && <SummaryRow label="Documentos" value="Sin documentos adjuntos" />}
          </> : attachedDocuments.length ? attachedDocuments.map((document, index) => (
            <SummaryRow key={index} label={document} value="Sin archivo" />
          )) : <SummaryRow label="Documentos" value="Sin documentos adjuntos" />}
        </SummarySection>
      </div>

      <Alert role="status" className="bg-warning-soft text-warning-foreground">
        <AlertDescription className="text-inherit">Revisa todos los datos. Una vez registrado el protocolo, no podrás editarlo.</AlertDescription>
      </Alert>
    </div>
  )
}
