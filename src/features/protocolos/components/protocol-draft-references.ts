import { getAgreementById } from '@/api/agreements'
import { getDestinationById } from '@/api/destinations'
import { getInstitutionById, listInstitutionFaculties } from '@/api/institutions'
import { getModalityById } from '@/api/modalities'
import { getProtocolById } from '@/api/protocols'
import { getResearchLineById } from '@/api/research-lines'
import { getResearcherById } from '@/api/researchers'
import { isEthicsCertificateExpired } from '@/lib/certificate-validity'
import type { ProtocolFormValues } from '@/features/protocolos/schemas/protocol.schema'
import { ApiError } from '@/types/common'

export type DraftReferenceField = 'originalProtocolId' | 'destinationIds' | 'principalInvestigatorId'
  | 'coinvestigatorIds' | 'advisorIds' | 'hrlResearchLineId' | 'meta2030ResearchLineId'
  | 'institutionId' | 'facultyId' | 'modalityId' | 'agreementId'

export interface DraftReferenceReview {
  invalid: Partial<Record<DraftReferenceField, string[]>>
  modalityFee: { modalityId: string; fee: number } | null
  unverified: boolean
}

type ReferenceStep = 'tipo' | 'expediente' | 'equipoInstitucion' | 'pagoTecnicas'

export interface DraftReferenceCorrection {
  patch: Partial<ProtocolFormValues>
  labels: string[]
  firstStep: ReferenceStep | null
}

/** Solo los errores definitivos permiten quitar una referencia del borrador. */
export async function reviewDraftReferences(values: ProtocolFormValues): Promise<DraftReferenceReview> {
  const review: DraftReferenceReview = { invalid: {}, modalityFee: null, unverified: false }
  const invalidate = (field: DraftReferenceField, id: string) => {
    review.invalid[field] = [...(review.invalid[field] ?? []), id]
  }
  const check = async (field: DraftReferenceField, id: string, verify: () => Promise<boolean>) => {
    if (!id) return
    try {
      if (!await verify()) invalidate(field, id)
    } catch (error) {
      if (error instanceof ApiError && (error.status === 400 || error.status === 404)) invalidate(field, id)
      else review.unverified = true
    }
  }
  // Una misma persona puede aparecer en varios campos; consultar su ID una sola vez.
  const researchers = new Map<string, ReturnType<typeof getResearcherById>>()
  const checkResearcher = (field: DraftReferenceField, id: string) => check(field, id, async () => {
    let request = researchers.get(id)
    if (!request) {
      request = getResearcherById(id)
      researchers.set(id, request)
    }
    await request
    return true
  })

  await Promise.all([
    checkResearcher('principalInvestigatorId', values.principalInvestigatorId),
    ...values.coinvestigatorIds.map((id) => checkResearcher('coinvestigatorIds', id)),
    ...values.advisorIds.map((id) => checkResearcher('advisorIds', id)),
    ...values.destinationIds.map((id) => check('destinationIds', id, async () => {
      await getDestinationById(id)
      return true
    })),
    check('hrlResearchLineId', values.hrlResearchLineId, async () =>
      (await getResearchLineById(values.hrlResearchLineId)).type === 'HRL'),
    check('meta2030ResearchLineId', values.meta2030ResearchLineId, async () =>
      (await getResearchLineById(values.meta2030ResearchLineId)).type === 'META_2030'),
    check('institutionId', values.institutionId, async () => {
      const institution = await getInstitutionById(values.institutionId)
      if (values.facultyId) {
        if (institution.type !== 'UNIVERSITY') invalidate('facultyId', values.facultyId)
        else await check('facultyId', values.facultyId, async () => {
          const faculties = await listInstitutionFaculties(values.institutionId)
          return faculties.some((faculty) => faculty.id === values.facultyId && faculty.institutionId === values.institutionId)
        })
      }
      return true
    }),
    check('modalityId', values.modalityId, async () => {
      const modality = await getModalityById(values.modalityId)
      review.modalityFee = { modalityId: values.modalityId, fee: modality.fee }
      return true
    }),
    values.isAgreement ? check('agreementId', values.agreementId, async () => {
      await getAgreementById(values.agreementId)
      return true
    }) : Promise.resolve(),
    values.isAmendment ? check('originalProtocolId', values.originalProtocolId, async () => {
      const original = await getProtocolById(values.originalProtocolId)
      return original.status === 'FINALIZED' && !isEthicsCertificateExpired(original.ethicsCertificate)
    }) : Promise.resolve(),
  ])
  if (values.facultyId && !values.institutionId) invalidate('facultyId', values.facultyId)
  return review
}

const REFERENCES: { field: DraftReferenceField; label: string; step: ReferenceStep }[] = [
  { field: 'originalProtocolId', label: 'Protocolo original', step: 'tipo' },
  { field: 'destinationIds', label: 'Destinos (memos)', step: 'expediente' },
  { field: 'hrlResearchLineId', label: 'Línea de investigación HRL', step: 'expediente' },
  { field: 'meta2030ResearchLineId', label: 'Línea de investigación Meta 2030', step: 'expediente' },
  { field: 'principalInvestigatorId', label: 'Investigador principal', step: 'equipoInstitucion' },
  { field: 'coinvestigatorIds', label: 'Coinvestigadores', step: 'equipoInstitucion' },
  { field: 'advisorIds', label: 'Asesores', step: 'equipoInstitucion' },
  { field: 'institutionId', label: 'Institución', step: 'equipoInstitucion' },
  { field: 'facultyId', label: 'Facultad', step: 'equipoInstitucion' },
  { field: 'modalityId', label: 'Modalidad', step: 'pagoTecnicas' },
  { field: 'agreementId', label: 'Convenio', step: 'pagoTecnicas' },
]

/** Compara con los valores actuales para conservar lo que se editó durante la consulta. */
export function getDraftReferenceCorrection(current: ProtocolFormValues, review: DraftReferenceReview): DraftReferenceCorrection {
  const correction: DraftReferenceCorrection = { patch: {}, labels: [], firstStep: null }
  const { patch, labels } = correction
  for (const { field, label, step } of REFERENCES) {
    const invalid = review.invalid[field]
    if (!invalid?.length) continue
    if (field === 'originalProtocolId' && !current.isAmendment) continue
    if (field === 'agreementId' && !current.isAgreement) continue
    const value = current[field]
    if (field === 'destinationIds' || field === 'coinvestigatorIds' || field === 'advisorIds') {
      const remaining = current[field].filter((id) => !invalid.includes(id))
      if (remaining.length === current[field].length) continue
      patch[field] = remaining
    } else {
      if (typeof value !== 'string' || !value || !invalid.includes(value)) continue
      patch[field] = ''
    }
    labels.push(label)
    correction.firstStep ??= step
  }
  if (patch.institutionId === '' && current.facultyId) {
    patch.facultyId = ''
    if (!labels.includes('Facultad')) labels.push('Facultad')
  }
  if (patch.modalityId === '') {
    patch.reviewPayment = current.isAmendment || current.isAgreement ? 0 : undefined
  } else if (!current.isAmendment && !current.isAgreement && review.modalityFee
    && current.modalityId === review.modalityFee.modalityId
    && current.reviewPayment !== review.modalityFee.fee) {
    patch.reviewPayment = review.modalityFee.fee
    correction.firstStep ??= 'pagoTecnicas'
  }
  return correction
}
