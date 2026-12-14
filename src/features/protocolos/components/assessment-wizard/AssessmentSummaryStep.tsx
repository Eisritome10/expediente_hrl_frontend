import { useMemo } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { Grid, Stack } from '@hrl/core-ui'
import { useAgreementsList } from '@/hooks/useAgreements'
import { useDestinationsList } from '@/hooks/useDestinations'
import { useInstitutionFaculties, useInstitutionsList } from '@/hooks/useInstitutions'
import { useModalitiesList } from '@/hooks/useModalities'
import { useResearchersList } from '@/hooks/useResearchers'
import { useResearchLinesByType } from '@/hooks/useResearchLines'
import type { Protocol, UpdateProtocolInput } from '@/types/entities'
import type { ProtocolCorrectionFormValues } from '@/features/protocolos/schemas/protocol-correction.schema'
import { AppliedFieldChangesList } from '../SubmissionAppliedChanges'
import { previewAppliedProtocolChanges, type ProtocolPatchCatalogNames } from './protocol-patch-preview'

const CATALOG_LIMIT = 100

/**
 * Resumen final de la estructura del protocolo, solo visible con el interruptor
 * de estructura activo: los cambios de campos y, para confirmar, la decisión, el
 * comentario escrito y el informe. Las observaciones, los archivos y los datos
 * del envío ya se revisaron antes y no se repiten aquí.
 */
export function AssessmentSummaryStep({
  protocol,
  decision,
  detail,
  reportFileName,
  initial,
  protocolPatch,
}: {
  protocol: Protocol
  decision: 'ACCEPTED' | 'REJECTED'
  detail: string
  reportFileName: string | null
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
    () => previewAppliedProtocolChanges(protocolPatch, initial, values, catalogs),
    [protocolPatch, initial, values, catalogs],
  )

  const structureNotice = fieldChanges.length > 0
    ? 'Los cambios de estructura se guardarán en el historial del envío.'
    : 'Activaste la edición de estructura, pero no realizaste cambios en los campos respecto al protocolo actual.'

  return (
    <Grid gap={5} columns={1} className="ex-correction-summary">
      <Stack gap={3}>
        <h3 className="ex-correction-heading">Cambios en la estructura del protocolo</h3>
        {fieldChanges.length > 0 ? (
          <AppliedFieldChangesList fields={fieldChanges} />
        ) : (
          <p className="ex-correction-muted">{structureNotice}</p>
        )}
      </Stack>

      <Stack gap={1}>
        <p className="ex-correction-muted">
          Evaluación: {decision === 'ACCEPTED' ? 'Aceptar' : 'Rechazar'}
        </p>
        {detail.trim() && <p className="ex-correction-observation__text">Comentario: {detail.trim()}</p>}
        {reportFileName && <p className="ex-correction-metadata">Informe adjunto: {reportFileName}</p>}
      </Stack>
    </Grid>
  )
}
