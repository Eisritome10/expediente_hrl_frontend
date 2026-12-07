import { FileVisual } from '@/components/shared/FileVisual'
import { DraftFileActions } from '../DraftFileActions'
import { RECEIPT_TYPE_LABELS } from '@/lib/comprobante'
import type { ReactNode } from 'react'
import { useFormContext } from 'react-hook-form'
import { Alert, Badge, Button, Stack, cx } from '@hrl/core-ui'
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
    <Stack data-slot="summary-row" gap={1} className={cx('ex-wizard-summary__row', wide && 'ex-wizard-summary__row--wide')}>
      <dt data-slot="summary-label" className="ex-wizard-summary__label">{label}</dt>
      <dd data-slot="summary-value" data-empty={!value.trim()} className={cx(
        'ex-wizard-summary__value',
        mono && 'ex-wizard-code',
        !value.trim() && 'ex-wizard-summary__value--empty',
      )}>{draftFile ? <><Stack as="span" direction="row" align="center" gap={3} className="ex-wizard-summary__file"><FileVisual name={draftFile.originalName} /><span className="ex-wizard-summary__filename">{value.trim()}</span></Stack>{load && <DraftFileActions file={draftFile} load={load} />}</> : value.trim() || 'No registrado'}</dd>
    </Stack>
  )
}

function SummarySection({ title, onEdit, incomplete, wide = false, children }: {
  title: string; onEdit: () => void; incomplete: boolean; wide?: boolean; children: ReactNode
}) {
  return (
    <Stack as="section" gap={3} className={cx('ex-surface ex-wizard-summary__section', wide && 'ex-wizard-summary__section--wide', incomplete && 'ex-wizard-summary__section--incomplete')}>
      <Stack direction="row" wrap align="center" gap={2} data-slot="summary-section-header">
        <h3 data-slot="summary-section-title" className={cx('ex-wizard-summary__heading', incomplete && 'ex-wizard-summary__heading--incomplete')}>{title}</h3>
        {incomplete && <Badge tone="warn" label="Falta completar" />}
        <Button data-slot="button" className="ex-wizard-action" type="button" tone="plain" icon="sh-pencil" onClick={onEdit} size="sm" aria-label={`Editar ${title}`}>
          Editar
        </Button>
      </Stack>
      <hr className="ex-separator" />
      <dl data-slot="summary-list" className={cx(
        'ex-wizard-summary__list',
        wide && 'ex-wizard-summary__list--wide',
      )}>{children}</dl>
    </Stack>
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
    <Stack gap={3} data-slot="protocol-summary" className="ex-wizard-summary">
      <Stack as="section" gap={3} className="ex-surface ex-wizard-summary__section">
        <h3 data-slot="summary-overview-title" className="ex-wizard-summary__heading ex-wizard-summary__heading--incomplete">Datos clave</h3>
        <hr className="ex-separator" />
        <dl data-slot="summary-highlights" className="ex-wizard-summary__highlights">
          <SummaryRow label="N° de expediente" value={values.expedientNumber} mono />
          <SummaryRow label="Investigador principal" value={researcherLabel(values.principalInvestigatorId)} />
          <SummaryRow label="Monto de revisión" value={amount} mono />
          <SummaryRow label="Título del proyecto" value={values.title} wide />
        </dl>
        <Stack gap={2} data-slot="summary-type" className={cx('ex-wizard-summary__type', !validity.tipo && 'ex-wizard-summary__type--incomplete')}>
          <hr className="ex-separator" />
          <Stack direction="row" wrap align="center" gap={2} data-slot="summary-type-header">
            <h4 data-slot="summary-type-title" className="ex-wizard-summary__heading">Tipo de registro</h4>
            {!validity.tipo && <Badge tone="warn" label="Falta completar" />}
            <Button data-slot="button" className="ex-wizard-action" type="button" tone="plain" icon="sh-pencil" onClick={() => onEditStep('tipo')} size="sm" aria-label="Editar Tipo de registro">
              Editar
            </Button>
          </Stack>
          <dl data-slot="summary-type-list" className="ex-wizard-summary__type-list">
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
        </Stack>
      </Stack>

      <div data-slot="summary-sections" className="ex-wizard-summary__sections">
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

      <Alert tone="warning">
        Revisa todos los datos. Una vez registrado el protocolo, no podrás editarlo.
      </Alert>
    </Stack>
  )
}
