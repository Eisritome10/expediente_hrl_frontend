import { useMemo } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { Alert, Badge, Grid, Stack } from '@hrl/core-ui'
import { useAgreementsList } from '@/hooks/useAgreements'
import { useDestinationsList } from '@/hooks/useDestinations'
import { useInstitutionFaculties, useInstitutionsList } from '@/hooks/useInstitutions'
import { useModalitiesList } from '@/hooks/useModalities'
import { useResearchersList } from '@/hooks/useResearchers'
import { useResearchLinesByType } from '@/hooks/useResearchLines'
import type { CorrectionSubmission, Protocol, SubmissionObservation, UpdateProtocolInput } from '@/types/entities'
import type { ProtocolCorrectionFormValues } from '@/features/protocolos/schemas/protocol-correction.schema'
import { AppliedFieldChangesList } from '../SubmissionAppliedChanges'
import { SubmissionFilesReview } from '../SubmissionFilesReview'
import { SubmissionDataChanges } from '../SubmissionDataChanges'
import { REJECTION_VOCABULARY } from '../protocol-review-labels'
import { previewAppliedProtocolChanges, type ProtocolPatchCatalogNames } from './protocol-patch-preview'

const CATALOG_LIMIT = 100

export function AssessmentSummaryStep({
  protocol,
  submission,
  selectedObservations,
  decision,
  detail,
  reportFile,
  editStructure,
  initial,
  protocolPatch,
}: {
  protocol: Protocol
  submission: CorrectionSubmission
  selectedObservations: readonly SubmissionObservation[]
  decision: 'ACCEPTED' | 'REJECTED' | ''
  detail: string
  reportFile: File | null
  editStructure: boolean
  initial: ProtocolCorrectionFormValues
  protocolPatch: UpdateProtocolInput | undefined
}) {
  const { control } = useFormContext<ProtocolCorrectionFormValues>()
  const values = useWatch({ control }) as ProtocolCorrectionFormValues

  const hrlLines = useResearchLinesByType('HRL')
  const metaLines = useResearchLinesByType('META_2030')
  const modalities = useModalitiesList({ page: 1, limit: CATALOG_LIMIT })
  const institutions = useInstitutionsList({ page: 1, limit: CATALOG_LIMIT })
  const agreements = useAgreementsList({ limit: CATALOG_LIMIT })
  const destinations = useDestinationsList({ page: 1, limit: CATALOG_LIMIT })
  const researchers = useResearchersList({ page: 1, limit: CATALOG_LIMIT })
  const initialFaculties = useInstitutionFaculties(initial.institutionId || null)
  const nextFaculties = useInstitutionFaculties(values?.institutionId || null)

  const catalogs = useMemo<ProtocolPatchCatalogNames>(() => {
    const researchLines = new Map<string, string>([
      [protocol.hrlResearchLine.id, protocol.hrlResearchLine.name],
      [protocol.meta2030ResearchLine.id, protocol.meta2030ResearchLine.name],
    ])
    for (const item of hrlLines.data?.data ?? []) researchLines.set(item.id, item.name)
    for (const item of metaLines.data?.data ?? []) researchLines.set(item.id, item.name)

    const modMap = new Map<string, string>([[protocol.modality.id, protocol.modality.name]])
    for (const item of modalities.data?.data ?? []) modMap.set(item.id, item.name)

    const instMap = new Map<string, string>()
    if (protocol.institution) instMap.set(protocol.institution.id, protocol.institution.name)
    for (const item of institutions.data?.data ?? []) instMap.set(item.id, item.name)

    const facMap = new Map<string, string>()
    if (protocol.faculty) facMap.set(protocol.faculty.id, protocol.faculty.name)
    for (const item of initialFaculties.data ?? []) facMap.set(item.id, item.name)
    for (const item of nextFaculties.data ?? []) facMap.set(item.id, item.name)

    const agrMap = new Map<string, string>()
    if (protocol.agreement) agrMap.set(protocol.agreement.id, protocol.agreement.name)
    for (const item of agreements.data?.data ?? []) agrMap.set(item.id, item.name)

    const destMap = new Map<string, string>()
    for (const item of protocol.destinations) destMap.set(item.id, item.name)
    for (const item of destinations.data?.data ?? []) destMap.set(item.id, item.description)

    const resMap = new Map<string, string>([
      [protocol.principalInvestigator.id, `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`],
    ])
    for (const item of protocol.coinvestigators) resMap.set(item.id, `${item.firstName} ${item.lastName}`)
    for (const item of protocol.advisors) resMap.set(item.id, `${item.firstName} ${item.lastName}`)
    for (const item of researchers.data?.data ?? []) resMap.set(item.id, `${item.firstName} ${item.lastName}`)

    return {
      researchLines,
      modalities: modMap,
      institutions: instMap,
      faculties: facMap,
      agreements: agrMap,
      destinations: destMap,
      researchers: resMap,
    }
  }, [protocol, hrlLines.data, metaLines.data, modalities.data, institutions.data, initialFaculties.data, nextFaculties.data, agreements.data, destinations.data, researchers.data])

  const fieldChanges = useMemo(
    () => (decision === 'ACCEPTED' && editStructure ? previewAppliedProtocolChanges(protocolPatch, initial, values, catalogs) : []),
    [decision, editStructure, protocolPatch, initial, values, catalogs],
  )

  return (
    <Grid gap={5} columns={1} className="ex-correction-summary">
      <Stack gap={2} className="ex-correction-observation">
        <Stack direction="row" wrap align="center" justify="between" gap={2}>
          <span className="ex-correction-heading">Dictamen de evaluación</span>
          {decision === 'ACCEPTED' ? (
            <Badge tone="ok" label="Aceptar (subsanado)" />
          ) : decision === 'REJECTED' ? (
            <Badge tone="crit" label="Rechazar (nueva corrección)" />
          ) : (
            <Badge tone="warn" label="Sin seleccionar" />
          )}
        </Stack>
        <p className="ex-correction-message">
          Observaciones incluidas ({selectedObservations.length}):{' '}
          {selectedObservations.map((o) => `${o.committee} · ${o.text}`).join(' | ')}
        </p>
        {detail.trim() && (
          <p className="ex-correction-observation__text">
            <strong>Comentario de revisión: </strong>{detail.trim()}
          </p>
        )}
        {reportFile && (
          <p className="ex-correction-metadata">
            Informe adjunto: {reportFile.name}
          </p>
        )}
      </Stack>

      {decision === 'REJECTED' && (
        <Alert tone="warning">{REJECTION_VOCABULARY.notApplied}</Alert>
      )}

      {decision === 'ACCEPTED' && submission.kind !== 'DISCHARGE' && submission.files.length > 0 && (
        <Stack gap={3}>
          <h3 className="ex-correction-heading">Documentos que se promoverán</h3>
          <SubmissionFilesReview protocolId={protocol.id} scope="staff" files={submission.files} />
        </Stack>
      )}

      {decision === 'ACCEPTED' && submission.kind !== 'DISCHARGE' && submission.dataChanges.length > 0 && (
        <Stack gap={3}>
          <h3 className="ex-correction-heading">Datos propuestos en el envío</h3>
          <SubmissionDataChanges submission={submission} />
        </Stack>
      )}

      {decision === 'ACCEPTED' && editStructure && (
        <Stack gap={3}>
          <h3 className="ex-correction-heading">Cambios en la estructura del protocolo</h3>
          {fieldChanges.length > 0 ? (
            <>
              <Alert tone="info">
                Al confirmar, estos cambios se guardarán en el historial JSON del envío y se notificarán al investigador.
              </Alert>
              <AppliedFieldChangesList fields={fieldChanges} />
            </>
          ) : (
            <Alert tone="info">
              Activaste la edición de estructura, pero no realizaste cambios en los campos respecto al protocolo actual.
            </Alert>
          )}
        </Stack>
      )}
    </Grid>
  )
}
