import { canRespondToObservation } from '../components/protocol-observation-state.ts'
import { useAuth } from '@/hooks/useAuth'
import { useAllProtocolReviews } from './useProtocolReviews'
import { useMyProtocol, useProtocol } from './useProtocols'
import { useProtocolFiles, useProtocolSubmissions } from './useProtocolFiles'
import type { ProtocolFilesScope } from '@/api/protocol-files'
import { ApiError } from '@/types/common'
import type { CorrectionSubmission, ProtocolFile, ProtocolStatus } from '@/types/entities'
import { canMarkCorrected, canRegisterCorrection, registrationObservations } from '../components/protocol-correction-submissions'
import { observationStatus } from '../components/observation-status'
import { pendingReviews } from '../components/pending-reviews'
import { resolveCurrentTarget } from '../components/correction-submission-files'
import { wizardObservationsFromReviews, type WizardObservation } from '../components/correction-wizard-tasks'
import {
  editableValuesFromProtocol,
  editableValuesFromResearcher,
  type EditableValues,
} from '../components/protocol-editable-fields'

export type WizardCurrentFile = ProtocolFile

export type WizardSource = {
  protocolId: string
  expedientNumber: string
  status: ProtocolStatus
  observations: WizardObservation[]
  dischargeObservations?: WizardObservation[]
  values: EditableValues
  currentFiles: ProtocolFile[]
  attachedDocuments: string[]
  submissions: CorrectionSubmission[]
  canAccept: boolean
  detailPath: string
}

export type WizardSourceResult =
  | { status: 'loading' | 'error' | 'not-found' | 'not-available' }
  | { status: 'ready'; source: WizardSource }

function withCurrentTargets(observations: WizardObservation[], files: readonly ProtocolFile[]): WizardObservation[] {
  return observations.map((observation) => {
    const document = observation.document
    if (!document) return observation
    const target = resolveCurrentTarget(document.documentId, files)
    if (!target) return observation
    return {
      ...observation,
      document: {
        ...document,
        fileId: target.id,
        documentName: target.documentName,
        version: target.version,
        superseded: false,
      },
    }
  })
}

export function useCorrectionWizardSource(
  scope: ProtocolFilesScope,
  id: string | null | undefined,
  committee = false,
): WizardSourceResult {
  const { user } = useAuth()
  const mineQuery = useMyProtocol(scope === 'mine' ? id ?? null : null)
  const staffQuery = useProtocol(scope === 'staff' ? id ?? null : null)
  const reviewsQuery = useAllProtocolReviews(scope === 'staff' ? id ?? null : null)
  const filesQuery = useProtocolFiles(id ?? null, scope)
  const submissionsQuery = useProtocolSubmissions(id ?? null, scope)

  if (!id) return { status: 'not-found' }

  const principalQuery = scope === 'mine' ? mineQuery : staffQuery
  if (principalQuery.error) {
    if (principalQuery.error instanceof ApiError) {
      if (principalQuery.error.status === 404) return { status: 'not-found' }
      if (principalQuery.error.body?.code === 'RESEARCHER_ACCOUNT_NOT_LINKED') return { status: 'not-available' }
    }
    return { status: 'error' }
  }

  const queries = scope === 'mine'
    ? [principalQuery, filesQuery, submissionsQuery]
    : [principalQuery, reviewsQuery, filesQuery, submissionsQuery]

  if (queries.some((query) => query.error)) return { status: 'error' }
  if (queries.some((query) => query.isPending)) return { status: 'loading' }

  const currentFiles: ProtocolFile[] = filesQuery.data ?? []
  const submissions: CorrectionSubmission[] = submissionsQuery.data ?? []
  const attachedDocuments = currentFiles.flatMap((file) =>
    file.current && file.kind === 'ATTACHMENT' && file.documentName !== null ? [file.documentName] : [],
  )

  if (scope === 'mine') {
    const protocol = mineQuery.data
    if (!protocol) return { status: 'loading' }
    if (user?.profileId !== protocol.principalInvestigator.id) return { status: 'not-available' }

    const pending = pendingReviews(protocol.status, protocol.reviews)
    const correctableIds = new Set<string>()
    for (const review of pending) {
      for (const observation of review.observations) {
        if (observation.id !== null && canRespondToObservation(observation) && observationStatus(observation.id, observation.resolvedAt, submissions) !== 'IN_REVIEW') {
          correctableIds.add(observation.id)
        }
      }
    }

    return {
      status: 'ready',
      source: {
        protocolId: protocol.id,
        expedientNumber: protocol.expedientNumber,
        status: protocol.status,
        observations: withCurrentTargets(wizardObservationsFromReviews(pending, correctableIds), currentFiles),
        values: editableValuesFromResearcher(protocol.editableValues),
        currentFiles,
        attachedDocuments,
        submissions,
        canAccept: false,
        detailPath: `/mis-protocolos/${protocol.id}`,
      },
    }
  }

  const protocol = staffQuery.data
  if (!protocol) return { status: 'loading' }
  const roles = Array.from(new Set([...(user?.roles ?? []), ...(user?.role ? [user.role] : [])]))
  if (!canRegisterCorrection(protocol.status, roles)) return { status: 'not-available' }

  const reviews = reviewsQuery.data?.data
  if (!reviews) return { status: 'loading' }

  const { registrable, pending } = registrationObservations(protocol.status, reviews, submissions)

  return {
    status: 'ready',
    source: {
      protocolId: protocol.id,
      expedientNumber: protocol.expedientNumber,
      status: protocol.status,
      observations: withCurrentTargets(wizardObservationsFromReviews(reviews, new Set(registrable.map((observation) => observation.id))), currentFiles),
      dischargeObservations: withCurrentTargets(wizardObservationsFromReviews(reviews, new Set(pending.flatMap((o) => o.id ? [o.id] : []))), currentFiles),
      values: editableValuesFromProtocol(protocol),
      currentFiles,
      attachedDocuments,
      submissions,
      canAccept: canMarkCorrected(protocol.status, roles),
      detailPath: committee ? `/comite/${protocol.id}` : `/protocolos/${protocol.id}`,
    },
  }
}
