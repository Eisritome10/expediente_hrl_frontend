import type { ReactNode } from 'react'
import { useFormContext } from 'react-hook-form'
import { Button, Card, Icon, Stack } from '@hrl/core-ui'
import { useAgreementsList } from '@/hooks/useAgreements'
import { useDestinationsList } from '@/hooks/useDestinations'
import { useInstitutionFaculties, useInstitutionsList } from '@/hooks/useInstitutions'
import { useModalitiesList } from '@/hooks/useModalities'
import { useProtocol } from '@/hooks/useProtocols'
import { useResearchersList } from '@/hooks/useResearchers'
import { useResearchLinesByType } from '@/hooks/useResearchLines'
import type { ProtocolFormValues } from '@/schemas/protocol.schema'

const CATALOG_LIMIT = 100

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <Stack gap={1} as="div" className="ex-protocol-summary-row">
      {/* hrl-nativo: término y definición de la lista semántica del resumen. */}
      <dt className="ex-protocol-summary-label">{label}</dt>
      {/* hrl-nativo: valor asociado al término anterior. */}
      <dd className="ex-protocol-summary-value">{value || '—'}</dd>
    </Stack>
  )
}

function SummarySection({ title, onEdit, children }: { title: string; onEdit: () => void; children: ReactNode }) {
  return (
    <Card title={title} headingLevel={3} actions={
      <Button type="button" tone="ghost" onClick={onEdit} size="sm">
        <Icon name="sh-pencil" size={15} />
        Editar
      </Button>
    }>
      {/* hrl-nativo: lista de términos y valores, sin equivalente semántico en el kit. */}
      <dl className="ex-protocol-summary-list">{children}</dl>
    </Card>
  )
}

export function ResumenStep({ onEditStep }: { onEditStep: (index: number) => void }) {
  const { watch } = useFormContext<ProtocolFormValues>()
  const values = watch()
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
    <Stack gap={4} className="ex-protocol-step ex-protocol-summary">
      {/* hrl-nativo: texto introductorio sin primitivo tipográfico en el kit. */}
      <p className="ex-protocol-step-description">
        Revisa los datos antes de registrar el protocolo. Puedes usar "Editar" o la ruta de pasos para volver
        a cualquier sección y corregir algo.
      </p>

      <SummarySection title="Tipo de registro" onEdit={() => onEditStep(0)}>
        <SummaryRow
          label="Tipo"
          value={values.isAmendment ? 'Enmienda de un protocolo finalizado' : 'Nuevo protocolo'}
        />
        {values.isAmendment && (
          <SummaryRow
            label="Protocolo original"
            value={originalProtocol ? `N° ${originalProtocol.expedientNumber}` : values.originalProtocolId}
          />
        )}
      </SummarySection>

      <SummarySection title="Expediente" onEdit={() => onEditStep(1)}>
        <SummaryRow
          label="N° de expediente"
          value={values.expedientNumber}
        />
        <SummaryRow label="Fecha de recepción" value={values.receptionDate} />
        <SummaryRow label="Título" value={values.title} />
        <SummaryRow label="Diseño del estudio" value={values.studyDesign} />
        <SummaryRow label="Lugar de ejecución" value={values.executionLocation} />
        <SummaryRow label="Institucional" value={values.isInstitutional ? 'Sí' : 'No'} />
        <SummaryRow label="Destinos (memos)" value={destinationLabels} />
      </SummarySection>

      <SummarySection title="Equipo y líneas" onEdit={() => onEditStep(2)}>
        <SummaryRow label="Investigador principal" value={researcherLabel(values.principalInvestigatorId)} />
        <SummaryRow label="Coinvestigadores" value={researcherList(values.coinvestigatorIds)} />
        <SummaryRow label="Asesores" value={researcherList(values.advisorIds)} />
        <SummaryRow label="Línea HRL" value={hrlResearchLineLabel} />
        <SummaryRow label="Línea Meta 2030" value={meta2030ResearchLineLabel} />
      </SummarySection>

      <SummarySection title="Institución y modalidad" onEdit={() => onEditStep(3)}>
        <SummaryRow label="Institución" value={institutionLabel} />
        <SummaryRow label="Facultad" value={facultyLabel} />
        <SummaryRow label="Modalidad" value={modalityLabel} />
        <SummaryRow label="Propósito de revisión" value={values.reviewPurpose} />
      </SummarySection>

      <SummarySection title="Pago" onEdit={() => onEditStep(4)}>
        <SummaryRow label="Convenio" value={agreementLabel ? `Sí: ${agreementLabel}` : 'No'} />
        <SummaryRow
          label="Pago de revisión"
          value={
            exonerado
              ? 'Exonerado (S/ 0.00)'
              : values.reviewPayment !== undefined && !Number.isNaN(values.reviewPayment)
                ? `S/ ${Number(values.reviewPayment).toFixed(2)} (${values.receiptType} ${values.reviewReceipt})`
                : ''
          }
        />
      </SummarySection>

      <SummarySection title="Historia clínica" onEdit={() => onEditStep(5)}>
        <SummaryRow label="Consentimiento informado" value={values.informedConsent ? 'Sí' : 'No'} />
        <SummaryRow label="Uso de historias clínicas" value={values.usesClinicalHistory ? 'Sí' : 'No'} />
        {values.usesClinicalHistory && (
          <SummaryRow label="Requiere revisión de HC de estadística" value={values.requiresClinicalHistoryReview ? 'Sí' : 'No'} />
        )}
        {values.usesClinicalHistory && values.requiresClinicalHistoryReview && (
          <SummaryRow
            label="Comprobante de estadística"
            value={`S/ ${Number(values.clinicalHistoryReviewAmount ?? 0).toFixed(2)} (${values.clinicalHistoryReceiptType} ${values.clinicalHistoryReceiptNumber ?? ''})`}
          />
        )}
        {values.usesClinicalHistory && (
          <SummaryRow label="Certificado de buenas prácticas" value={values.goodPracticesCertificate ? 'Sí' : 'No'} />
        )}
      </SummarySection>

      <SummarySection title="Documentos adjuntados" onEdit={() => onEditStep(6)}>
        {attachedDocuments.length ? attachedDocuments.map((document, index) => (
          <SummaryRow key={index} label={`Documento ${index + 1}`} value={document} />
        )) : <SummaryRow label="Documentos" value="Sin documentos" />}
      </SummarySection>

    </Stack>
  )
}
