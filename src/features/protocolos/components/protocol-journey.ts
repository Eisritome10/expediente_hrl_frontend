import { PROTOCOL_STAGE_CONFIG } from './protocol-status.ts'
import { pendingCorrectionMessage } from './protocol-observation-state.ts'
import { addDaysUtc, formatDateOnly, formatInstant } from '../../../lib/date-format.ts'
import type { Committee, Protocol, ProtocolStatus, ResearcherProtocolDetail } from '../../../types/entities.ts'

export type JourneyAudience = 'researcher' | 'staff'
export type JourneyProtocol = Pick<ResearcherProtocolDetail, 'status' | 'stage' | 'receptionDate' | 'createdAt' | 'currentCommittee'> & {
  reviews: readonly { outcome: string; createdAt: string; committee?: Committee }[]
  hasPendingSubmission?: boolean
  /** Observaciones activas que aún no se respondieron; decide el aviso completo o parcial. */
  pendingCorrections?: number
}

/** El detalle de personal obtiene los dictámenes en una consulta independiente. */
export function staffJourneyProtocol(
  protocol: Pick<Protocol, 'status' | 'stage' | 'receptionDate' | 'createdAt' | 'currentCommittee' | 'reviews'>,
  reviews = protocol.reviews ?? [],
  hasPendingSubmission = false,
): JourneyProtocol {
  return { status: protocol.status, stage: protocol.stage, receptionDate: protocol.receptionDate,
    createdAt: protocol.createdAt, currentCommittee: protocol.currentCommittee, reviews, hasPendingSubmission }
}

export type JourneyStageId = 'registered' | 'clinical' | 'ethics' | 'concluded'
export type JourneyStageState = 'done' | 'current' | 'upcoming'

export interface JourneyStage {
  id: JourneyStageId
  title: string
  description: string
  state: JourneyStageState
  /** Fecha en que se completó la etapa (ISO), si ya ocurrió. */
  completedAt: string | null
  completedAtKind: 'instant' | 'date'
}

/** Respeta la naturaleza de la fecha, incluso cuando un instante cae a medianoche UTC. */
export function formatJourneyStageDate(stage: JourneyStage): string {
  return stage.completedAtKind === 'instant'
    ? formatInstant(stage.completedAt ?? '')
    : formatDateOnly(stage.completedAt ?? '')
}

export interface Journey {
  stages: JourneyStage[]
  /** Posición de la etapa en curso; en un proceso concluido es la última. */
  currentIndex: number
  /** El protocolo espera una corrección del investigador. */
  needsAction: boolean
  concluded: boolean
  headline: string
  detail: string
  /** Qué sigue después de la etapa actual; nulo al concluir. */
  nextStep: string | null
  goal: string
}

const GOAL = 'Aprobación ética del protocolo'

const STAGE_TEXT: Record<JourneyStageId, { title: string; description: string }> = {
  registered: { title: PROTOCOL_STAGE_CONFIG.CREATED.label, description: 'Tu expediente fue recibido.' },
  clinical: { title: 'Comité de Investigación Científica (CIC)', description: 'Evalúa tu protocolo.' },
  ethics: { title: 'Comité de Ética en Investigación', description: 'Evalúa los aspectos éticos y define el nivel de riesgo.' },
  concluded: { title: PROTOCOL_STAGE_CONFIG.FINALIZED.label, description: 'Tu protocolo cuenta con aprobación ética.' },
}

const CLINICAL = STAGE_TEXT.clinical.title
const ETHICS = STAGE_TEXT.ethics.title

const OBSERVED: ProtocolStatus[] = ['CIC_OBSERVED', 'CIEI_OBSERVED']
const CORRECTED: ProtocolStatus[] = ['CIC_CORRECTED', 'CIEI_CORRECTED']

function latestDate(reviews: JourneyProtocol['reviews'], outcome: 'APPROVED' | 'FINALIZED') {
  const committee = outcome === 'APPROVED' ? 'CIC' : 'CIEI'
  const dates = reviews.filter((review) => review.outcome === outcome && (!review.committee || review.committee === committee)).map((review) => review.createdAt)
  return dates.length > 0 ? dates.sort().at(-1)! : null
}

/** Traduce el estado y los dictámenes del protocolo a un recorrido en cuatro etapas: dónde está y dónde termina. */
export function buildJourney(protocol: JourneyProtocol, isPrincipal: boolean = true, audience: JourneyAudience = 'researcher'): Journey {
  const { status, reviews } = protocol
  const clinicalApprovedAt = latestDate(reviews, 'APPROVED')
  const finalizedAt = latestDate(reviews, 'FINALIZED')

  const concluded = status === 'FINALIZED' || protocol.stage === 'FINALIZED'
  const inEthics = concluded || protocol.currentCommittee === 'CIEI' || status === 'CIEI_OBSERVED' || status === 'CIEI_CORRECTED' || clinicalApprovedAt !== null
  const currentIndex = concluded ? 3 : inEthics ? 2 : 1
  const needsAction = OBSERVED.includes(status)
  const corrected = CORRECTED.includes(status)

  const completedAt: Record<JourneyStageId, string | null> = {
    registered: protocol.createdAt || addDaysUtc(protocol.receptionDate, 0),
    clinical: inEthics ? clinicalApprovedAt : null,
    ethics: concluded ? finalizedAt : null,
    concluded: concluded ? finalizedAt : null,
  }

  const order: JourneyStageId[] = ['registered', 'clinical', 'ethics', 'concluded']
  const stages = order.map((id, index): JourneyStage => ({
    id,
    ...STAGE_TEXT[id],
    state: concluded || index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'upcoming',
    completedAt: completedAt[id],
    completedAtKind: id === 'registered' && !protocol.createdAt ? 'date' : 'instant',
  }))

  const committee = inEthics ? ETHICS : CLINICAL
  const headline = PROTOCOL_STAGE_CONFIG[protocol.stage].label
  let detail: string

  if (concluded) {
    detail = 'Tu protocolo completó todas las etapas y cuenta con aprobación ética.'
  } else if (needsAction) {
    detail = audience === 'researcher' && protocol.hasPendingSubmission
      ? pendingCorrectionMessage(
          { unanswered: protocol.pendingCorrections ?? 0, inReview: 1, total: 1, complete: (protocol.pendingCorrections ?? 0) === 0 },
          committee,
        ) ?? `Tu subsanación fue enviada. El ${committee} la está verificando; no necesitas hacer nada por ahora.`
      : isPrincipal
        ? `El ${committee} pidió cambios. Corrige las observaciones y envía tu subsanación.`
        : `El ${committee} pidió cambios. Solo el investigador principal puede enviar la subsanación.`
  } else if (corrected) {
    detail = `Las observaciones ya fueron corregidas. El ${committee} volverá a evaluar tu protocolo.`
  } else {
    detail = `El ${committee} está evaluando tu protocolo. No necesitas hacer nada por ahora.`
  }

  if (audience === 'staff') {
    detail = concluded
      ? 'El protocolo completó todas las etapas y cuenta con aprobación ética.'
      : needsAction
        ? protocol.hasPendingSubmission
          ? `El investigador envió una subsanación pendiente de verificación del ${committee}.`
          : `El ${committee} pidió cambios. Las observaciones están pendientes de subsanación.`
        : corrected
          ? `Las observaciones ya fueron corregidas. El ${committee} volverá a evaluar el protocolo.`
          : `El ${committee} está evaluando el protocolo.`
  }

  const nextStep = concluded
    ? null
    : needsAction
      ? audience === 'staff'
        ? protocol.hasPendingSubmission
          ? `Evaluar la subsanación en «Observaciones» para continuar con el ${committee}`
          : `Corregir las observaciones y volver a la evaluación del ${committee}`
        : protocol.hasPendingSubmission
          ? `Evaluación de la subsanación por el ${committee}`
          : isPrincipal
            ? 'Enviar la subsanación para que el comité vuelva a evaluarla'
            : 'Esperar a que el investigador principal envíe la subsanación'
      : inEthics
        ? 'Conclusión del proceso con la aprobación ética'
        : `Evaluación del ${ETHICS}`

  return { stages, currentIndex, needsAction, concluded, headline, detail, nextStep, goal: GOAL }
}
