import type { ReactNode } from 'react'
import { useFormContext } from 'react-hook-form'
import { Alert, Badge, Button, Card, Icon, Stack } from '@hrl/core-ui'
import { useAgreementsList } from '@/hooks/useAgreements'
import { useDestinationsList } from '@/hooks/useDestinations'
import { useInstitutionFaculties, useInstitutionsList } from '@/hooks/useInstitutions'
import { useModalitiesList } from '@/hooks/useModalities'
import { useProtocol } from '@/hooks/useProtocols'
import { useResearchersList } from '@/hooks/useResearchers'
import { useResearchLinesByType } from '@/hooks/useResearchLines'
import type { ProtocolFormValues } from '@/schemas/protocol.schema'
import { protocolStepValidity } from '@/pages/protocols/protocol-wizard-validation'
import { formatDisplayDate } from '@/lib/iso-date'

const CATALOG_LIMIT = 100

function SummaryRow({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <Stack gap={1} as="div" className={`ex-protocol-summary-row${wide ? ' ex-protocol-summary-row-wide' : ''}`}>
      {/* hrl-nativo: término y definición de la lista semántica del resumen. */}
      <dt className="ex-protocol-summary-label">{label}</dt>
      {/* hrl-nativo: valor asociado al término anterior. */}
      <dd className={`ex-protocol-summary-value${value.trim() ? '' : ' ex-protocol-summary-empty'}`}>{value.trim() || 'No registrado'}</dd>
    </Stack>
  )
}

function SummarySection({ title, onEdit, incomplete, wide = false, children }: {
  title: string; onEdit: () => void; incomplete: boolean; wide?: boolean; children: ReactNode
}) {
  return (
    <Stack gap={2} className={`ex-protocol-summary-section${wide ? ' ex-protocol-summary-section-wide' : ''}${incomplete ? ' ex-protocol-summary-section-incomplete' : ''}`}>
      <Card title={title} headingLevel={3} actions={
        <Button type="button" tone="ghost" onClick={onEdit} size="sm" aria-label={`Editar ${title}`}>
          <Icon name="sh-pencil" size={15} />
          Editar
        </Button>
      } meta={incomplete ? <Badge tone="warn" label="Falta completar" /> : undefined}>
        {/* hrl-nativo: lista de términos y valores, sin equivalente semántico en el kit. */}
        <dl className="ex-protocol-summary-list">{children}</dl>
      </Card>
    </Stack>
  )
}

export function ResumenStep({ onEditStep }: { onEditStep: (index: number) => void }) {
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
    <Stack gap={3} className="ex-protocol-step ex-protocol-summary">
      {/* hrl-nativo: texto introductorio sin primitivo tipográfico en el kit. */}
      <p className="ex-protocol-step-description">
        Revisa los datos antes de registrar el protocolo. Puedes usar "Editar" o la ruta de pasos para volver
        a cualquier sección y corregir algo.
      </p>

      <Stack gap={2} className="ex-protocol-summary-overview">
        <Card title="Datos clave" headingLevel={3}>
          {/* hrl-nativo: términos y valores destacados sin equivalente semántico en el kit. */}
          <dl className="ex-protocol-summary-list ex-protocol-summary-highlights">
            <SummaryRow label="N° de expediente" value={values.expedientNumber} />
            <SummaryRow label="Investigador principal" value={researcherLabel(values.principalInvestigatorId)} />
            <SummaryRow label="Monto de revisión" value={amount} />
            <SummaryRow label="Título del proyecto" value={values.title} wide />
          </dl>
          <Stack gap={2} className={`ex-protocol-summary-type${validity.tipo ? '' : ' ex-protocol-summary-section-incomplete'}`}>
            <Stack direction="row" gap={2} align="center" justify="between" wrap>
              {/* hrl-nativo: subtítulo del grupo integrado en Datos clave. */}
              <h4 className="ex-protocol-summary-type-title">Tipo de registro</h4>
              {!validity.tipo && <Badge tone="warn" label="Falta completar" />}
              <Button type="button" tone="ghost" onClick={() => onEditStep(0)} size="sm" aria-label="Editar Tipo de registro">
                <Icon name="sh-pencil" size={15} />
                Editar
              </Button>
            </Stack>
            {/* hrl-nativo: términos y valores del tipo de registro. */}
            <dl className="ex-protocol-summary-list">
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
            </dl>
          </Stack>
        </Card>
      </Stack>

      <Stack gap={3} className="ex-protocol-summary-sections">
        <SummarySection wide title="Expediente" incomplete={!validity.expediente} onEdit={() => onEditStep(1)}>
          <SummaryRow
            label="N° de expediente"
            value={values.expedientNumber}
          />
          <SummaryRow label="Fecha de recepción" value={formatDisplayDate(values.receptionDate.slice(0, 10))} />
          <SummaryRow label="Título" value={values.title} wide />
          <SummaryRow label="Diseño del estudio" value={values.studyDesign} wide />
          <SummaryRow label="Lugar de ejecución" value={values.executionLocation} />
          <SummaryRow label="Institucional" value={values.isInstitutional ? 'Sí' : 'No'} />
          <SummaryRow label="Destinos (memos)" value={destinationLabels} />
        </SummarySection>

        <SummarySection title="Equipo y líneas" incomplete={!validity.equipo} onEdit={() => onEditStep(2)}>
          <SummaryRow label="Investigador principal" value={researcherLabel(values.principalInvestigatorId)} />
          <SummaryRow label="Coinvestigadores" value={researcherList(values.coinvestigatorIds)} />
          <SummaryRow label="Asesores" value={researcherList(values.advisorIds)} />
          <SummaryRow label="Línea HRL" value={hrlResearchLineLabel} />
          <SummaryRow label="Línea Meta 2030" value={meta2030ResearchLineLabel} />
        </SummarySection>

        <SummarySection title="Institución" incomplete={!validity.institucion} onEdit={() => onEditStep(3)}>
          <SummaryRow label="Institución" value={institutionLabel} />
          <SummaryRow label="Facultad" value={facultyLabel} />
        </SummarySection>

        <SummarySection title="Pago" incomplete={!validity.pago} onEdit={() => onEditStep(4)}>
          <SummaryRow label="Modalidad" value={modalityLabel} />
          <SummaryRow label="Propósito de revisión" value={values.reviewPurpose} />
          <SummaryRow label="Convenio" value={values.isAgreement ? agreementLabel : 'No'} />
          <SummaryRow label="Pago de revisión" value={amount} />
          {!exonerado && <>
            <SummaryRow label="Tipo de comprobante" value={values.receiptType} />
            <SummaryRow label="N° de comprobante" value={values.reviewReceipt} />
          </>}
        </SummarySection>

        <SummarySection title="Técnicas e Instrumentos" incomplete={!validity.historiaClinica} onEdit={() => onEditStep(5)}>
          <SummaryRow label="Consentimiento informado" value={values.informedConsent ? 'Sí' : 'No'} />
          <SummaryRow label="Uso de historias clínicas" value={values.usesClinicalHistory ? 'Sí' : 'No'} />
          {values.usesClinicalHistory && (
            <SummaryRow label="Requiere revisión de HC de estadística" value={values.requiresClinicalHistoryReview ? 'Sí' : 'No'} />
          )}
          {values.usesClinicalHistory && values.requiresClinicalHistoryReview && (
            <>
              <SummaryRow label="Monto de estadística" value={Number.isFinite(values.clinicalHistoryReviewAmount) ? `S/ ${Number(values.clinicalHistoryReviewAmount).toFixed(2)}` : ''} />
              <SummaryRow label="Tipo de comprobante de estadística" value={values.clinicalHistoryReceiptType} />
              <SummaryRow label="N° de comprobante de estadística" value={values.clinicalHistoryReceiptNumber} />
            </>
          )}
          {values.usesClinicalHistory && (
            <SummaryRow label="Certificado de buenas prácticas" value={values.goodPracticesCertificate ? 'Sí' : 'No'} />
          )}
        </SummarySection>

        <SummarySection wide title="Documentos adjuntados" incomplete={!validity.documentos} onEdit={() => onEditStep(6)}>
          {attachedDocuments.length ? attachedDocuments.map((document, index) => (
            <SummaryRow key={index} label={`Documento ${index + 1}`} value={document} />
          )) : <SummaryRow label="Documentos" value="" />}
        </SummarySection>
      </Stack>

      <Alert tone="warning">Revisa todos los datos. Una vez registrado el protocolo, no podrás editarlo.</Alert>
    </Stack>
  )
}
