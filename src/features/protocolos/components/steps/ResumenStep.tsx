import { FileVisual } from '@/components/shared/FileVisual'
import { DraftFileActions } from '../DraftFileActions'
import { shouldShowDocumentTypeBadge } from '../document-type-field'
import { formatFileSize } from '../protocol-file-rules'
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
import { sortAlphabetical } from '@/lib/sort'
import { incompleteWizardRows, type WizardDraftFiles } from '@/features/protocolos/components/protocol-draft-files'
import type { ProtocolDraftFile } from '@/types/entities'

const CATALOG_LIMIT = 100

function SummaryRow({ label, value, wide = false, strong = false, tabular = false }: {
  label: string; value: string; wide?: boolean; strong?: boolean; tabular?: boolean
}) {
  const empty = !value.trim()
  return (
    <div data-slot="summary-row" className={cx('ex-wizard-summary__row', wide && 'ex-wizard-summary__row--wide')}>
      <dt data-slot="summary-label" className="ex-wizard-summary__label">{label}</dt>
      <dd data-slot="summary-value" data-empty={empty} className={cx(
        'ex-wizard-summary__value',
        strong && !empty && 'ex-wizard-summary__value--strong',
        tabular && 'ex-wizard-code',
        empty && 'ex-wizard-summary__value--empty',
      )}>{value.trim() || 'No registrado'}</dd>
    </div>
  )
}

/** Documento del resumen; cubre tanto archivos del borrador como del servidor. */
export type SummaryDocument = {
  id?: string
  originalName: string
  sizeBytes: number
  updatedAt?: string
  kind?: ProtocolDraftFile['kind']
  documentType?: string | null
}

/** Fila compartida de documento en los resúmenes de los asistentes. */
export function SummaryDocumentRow({ title, draftFile, load, meta, note, optional = false }: {
  title: string
  draftFile?: SummaryDocument | null
  load?: () => Promise<Blob>
  meta?: string
  note?: string
  optional?: boolean
}) {
  if (!draftFile) {
    return (
      <div className={optional
        ? 'ex-wizard-summary__doc-row ex-wizard-summary__doc-row--optional'
        : 'ex-wizard-summary__doc-row ex-wizard-summary__doc-row--missing'}>
        <div className="ex-wizard-summary__doc-info">
          <p className="ex-wizard-summary__doc-title">{title}</p>
          <p className="ex-wizard-summary__doc-meta">Sin archivo adjunto</p>
        </div>
      </div>
    )
  }

  const showType = draftFile.kind === 'ATTACHMENT' && shouldShowDocumentTypeBadge(title, draftFile.documentType ?? null)

  return (
    <div className="ex-wizard-summary__doc-row">
      <div className="ex-wizard-summary__doc-lead">
        <FileVisual name={draftFile.originalName} />
        <div className="ex-wizard-summary__doc-info">
          <p className="ex-wizard-summary__doc-title">{title}</p>
          <div className="ex-wizard-summary__doc-meta-row">
            {showType && draftFile.documentType && (
              <span className="ex-protocolo-files__type">
                <span className="ex-protocolo-files__type-text">{draftFile.documentType}</span>
              </span>
            )}
            <span className="ex-wizard-summary__doc-meta">
              {meta ? `${meta} · ${formatFileSize(draftFile.sizeBytes)}` : formatFileSize(draftFile.sizeBytes)}
            </span>
          </div>
          {note && <p className="ex-wizard-summary__doc-note">{note}</p>}
        </div>
      </div>
      {load && (
        <div className="ex-wizard-summary__doc-actions">
          <DraftFileActions
            file={{
              id: draftFile.id ?? draftFile.originalName,
              originalName: draftFile.originalName,
              ...(draftFile.updatedAt ? { updatedAt: draftFile.updatedAt } : {}),
            }}
            load={load}
          />
        </div>
      )}
    </div>
  )
}

function SummarySection({ title, onEdit, incomplete, badgeText, children }: {
  title: string
  onEdit: () => void
  incomplete: boolean
  badgeText?: string
  children?: ReactNode
}) {
  return (
    <Stack as="section" gap={3} className={cx('ex-surface ex-wizard-summary__section', incomplete && 'ex-wizard-summary__section--incomplete')}>
      <div className="ex-wizard-summary__header" data-slot="summary-section-header">
        <div className="ex-wizard-summary__header-title">
          <h3 data-slot="summary-section-title" className={cx('ex-wizard-summary__heading', incomplete && 'ex-wizard-summary__heading--incomplete')}>{title}</h3>
          {incomplete && <Badge tone="warn" label="Falta completar" />}
          {!incomplete && badgeText && <Badge tone="none" label={badgeText} />}
        </div>
        <Button data-slot="button" className="ex-wizard-action ex-wizard-summary__edit" type="button" tone="ghost" icon="sh-pencil" onClick={onEdit} size="sm" aria-label={`Editar ${title}`}>
          Editar
        </Button>
      </div>
      {children && <>
        <hr className="ex-separator" />
        {children}
      </>}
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
  const researcherList = (ids: string[]) => sortAlphabetical(ids.map(researcherLabel).filter(Boolean)).join(', ')

  const institutionLabel = institutions.data?.data.find((item) => item.id === values.institutionId)?.name ?? ''
  const facultyLabel = faculties.data?.find((item) => item.id === values.facultyId)?.name ?? ''
  const destinationLabels = sortAlphabetical(
    values.destinationIds
      .map((id) => destinations.data?.data.find((item) => item.id === id)?.description ?? '')
      .filter(Boolean),
  ).join(', ')
  const modalityLabel = modalities.data?.data.find((item) => item.id === values.modalityId)?.name ?? ''
  const agreementLabel = agreements.data?.data.find((item) => item.id === values.agreementId)?.name ?? ''
  const hrlResearchLineLabel = lineasHrl.data?.data.find((item) => item.id === values.hrlResearchLineId)?.name ?? ''
  const meta2030ResearchLineLabel = lineasMeta2030.data?.data.find((item) => item.id === values.meta2030ResearchLineId)?.name ?? ''

  const documentsIncomplete = !validity.documentos || Boolean(files && incompleteWizardRows(files, values.attachedDocuments).length)
  const attachmentEntries = files
    ? values.attachedDocuments
      .map(({ value }, index) => ({
        index,
        title: value.trim().toUpperCase() || files.attachments[index]?.originalName || `Documento ${index + 1}: falta el nombre`,
        file: files.attachments[index] ?? null,
      }))
      .filter((entry) => entry.title || entry.file)
    : attachedDocuments.map((document, index) => ({ index, title: document, file: null as ProtocolDraftFile | null }))

  return (
    <Stack gap={4} data-slot="protocol-summary" className="ex-wizard-summary">
      <Alert tone="warning">
        Una vez registrado el protocolo, no podrás editar sus datos desde este asistente.
      </Alert>

      <div data-slot="summary-sections" className="ex-wizard-summary__sections">
        <SummarySection
          title="Tipo de registro"
          incomplete={!validity.tipo}
          badgeText={!values.isAmendment ? 'Nuevo protocolo' : undefined}
          onEdit={() => onEditStep('tipo')}
        >
          {values.isAmendment ? (
            <dl data-slot="summary-list" className="ex-wizard-summary__list">
              <SummaryRow label="Tipo" value="Enmienda de un protocolo finalizado" strong />
              <SummaryRow
                label="Protocolo original"
                tabular
                strong
                value={originalProtocol ? `N° ${originalProtocol.expedientNumber}` : values.originalProtocolId}
              />
            </dl>
          ) : undefined}
        </SummarySection>

        <SummarySection title="Expediente y líneas" incomplete={!validity.expediente} onEdit={() => onEditStep('expediente')}>
          <dl data-slot="summary-list" className="ex-wizard-summary__list">
            <SummaryRow label="N° de expediente" tabular strong value={values.expedientNumber} />
            <SummaryRow label="Fecha de recepción" tabular value={formatDisplayDate(values.receptionDate.slice(0, 10))} />
            <SummaryRow label="Título del proyecto" strong value={values.title} />
            <SummaryRow label="Diseño del estudio" value={values.studyDesign} />
            <SummaryRow label="Lugar de ejecución" value={values.executionLocation} />
            <SummaryRow label="Proyecto institucional" value={values.isInstitutional ? 'Sí' : 'No'} />
            {values.isInstitutional && (
              <SummaryRow label="Destinos (memos)" value={destinationLabels} wide />
            )}
            <SummaryRow label="Línea HRL" value={hrlResearchLineLabel} />
            <SummaryRow label="Línea Meta 2030" value={meta2030ResearchLineLabel} />
          </dl>
        </SummarySection>

        <SummarySection title="Equipo e institución" incomplete={!validity.equipoInstitucion} onEdit={() => onEditStep('equipoInstitucion')}>
          <dl data-slot="summary-list" className="ex-wizard-summary__list">
            <SummaryRow label="Investigador principal" strong value={researcherLabel(values.principalInvestigatorId)} />
            <SummaryRow label="Institución de procedencia" value={institutionLabel} />
            {facultyLabel && <SummaryRow label="Facultad" value={facultyLabel} wide />}
            <SummaryRow label="Coinvestigadores" value={researcherList(values.coinvestigatorIds)} />
            <SummaryRow label="Asesores" value={researcherList(values.advisorIds)} />
          </dl>
        </SummarySection>

        <SummarySection title="Pago y técnicas e instrumentos" incomplete={!validity.pagoTecnicas} onEdit={() => onEditStep('pagoTecnicas')}>
          <Stack gap={4}>
            <div className="ex-wizard-summary__subgroup">
              <h4 className="ex-wizard-summary__subheading">Pago de revisión</h4>
              <dl data-slot="summary-list" className="ex-wizard-summary__list">
                <SummaryRow label="Propósito de revisión" value={values.reviewPurpose} />
                <SummaryRow label="Modalidad" value={modalityLabel} />
                <SummaryRow label="Convenio" value={values.isAgreement ? agreementLabel : 'No'} />
                <SummaryRow label="Monto de revisión" tabular strong value={amount} />
                {!exonerado && <>
                  <SummaryRow label="Tipo de comprobante" value={RECEIPT_TYPE_LABELS[values.receiptType] ?? ''} />
                  <SummaryRow label="N° de comprobante" tabular value={values.reviewReceipt} />
                </>}
              </dl>
            </div>

            <hr className="ex-separator" />

            <div className="ex-wizard-summary__subgroup">
              <h4 className="ex-wizard-summary__subheading">Técnicas e instrumentos</h4>
              <dl data-slot="summary-list" className="ex-wizard-summary__list">
                <SummaryRow label="Consentimiento informado" value={values.informedConsent ? 'Sí' : 'No'} />
                <SummaryRow label="Uso de historias clínicas" value={values.usesClinicalHistory ? 'Sí' : 'No'} />
                {values.usesClinicalHistory && (
                  <>
                    <SummaryRow label="Revisión de HC por estadística" value={values.requiresClinicalHistoryReview ? 'Sí' : 'No'} />
                    <SummaryRow label="Certificado de buenas prácticas" value={values.goodPracticesCertificate ? 'Sí' : 'No'} />
                  </>
                )}
                {values.usesClinicalHistory && values.requiresClinicalHistoryReview && (
                  <>
                    <SummaryRow label="Monto de estadística" tabular strong value={exonerado ? 'Exonerado (S/ 0.00)' : `S/ ${HC_REVIEW_FEE.toFixed(2)}`} />
                    {!exonerado && <>
                      <SummaryRow label="Comprobante de estadística" value={RECEIPT_TYPE_LABELS[values.clinicalHistoryReceiptType] ?? ''} />
                      <SummaryRow label="N° de comprobante de estadística" tabular value={values.clinicalHistoryReceiptNumber} />
                    </>}
                  </>
                )}
              </dl>
            </div>
          </Stack>
        </SummarySection>

        <SummarySection title="Protocolo y documentos" incomplete={documentsIncomplete} onEdit={() => onEditStep('documentos')}>
          <Stack gap={4}>
            <div className="ex-wizard-summary__subgroup">
              <h4 className="ex-wizard-summary__subheading">Protocolo</h4>
              <SummaryDocumentRow
                title={files?.protocol ? files.protocol.originalName : 'Protocolo'}
                draftFile={files?.protocol ?? null}
                load={files?.protocol && loadDraftFile ? loadDraftFile(files.protocol) : undefined}
                optional
              />
            </div>

            <hr className="ex-separator" />

            <div className="ex-wizard-summary__subgroup">
              <h4 className="ex-wizard-summary__subheading">
                Documentos adjuntos{attachmentEntries.length > 0 ? ` (${attachmentEntries.length})` : ''}
              </h4>
              {attachmentEntries.length > 0 ? (
                <div className="ex-wizard-summary__doc-list">
                  {attachmentEntries.map((entry) => (
                    <SummaryDocumentRow
                      key={entry.file?.id ?? entry.index}
                      title={entry.title}
                      draftFile={entry.file}
                      load={entry.file && loadDraftFile ? loadDraftFile(entry.file) : undefined}
                    />
                  ))}
                </div>
              ) : (
                <p className="ex-wizard-summary__empty-note">Sin documentos adjuntos</p>
              )}
            </div>
          </Stack>
        </SummarySection>
      </div>
    </Stack>
  )
}
