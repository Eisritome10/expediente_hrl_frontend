import { Badge, Stack } from '@hrl/core-ui'
import { observationTypeLabel } from '@/pages/protocols/protocol-review-labels'
import type { ObservationType, ProtocolReviewObservation } from '@/types/entities'

interface ObservationGroup {
  type: ObservationType | null
  texts: string[]
}

/** Agrupa observaciones consecutivas del mismo tipo (el backend las entrega ordenadas por tipo). */
function groupByType(observations: ProtocolReviewObservation[]): ObservationGroup[] {
  const groups: ObservationGroup[] = []
  for (const observation of observations) {
    const last = groups[groups.length - 1]
    if (last && last.type === observation.type) {
      last.texts.push(observation.text)
    } else {
      groups.push({ type: observation.type, texts: [observation.text] })
    }
  }
  return groups
}

/** Observaciones de un dictamen, agrupadas por tipo, con el texto completo y legible. */
export function ObservationList({ observations }: { observations: ProtocolReviewObservation[] }) {
  if (observations.length === 0) return null

  return (
    <Stack as="ul" gap={3} className="ex-observation-list">
      {groupByType(observations).map((group, index) => (
        <Stack as="li" key={`${group.type ?? 'general'}-${index}`} gap={2} align="start">
          <Badge tone="none" label={observationTypeLabel(group.type)} />
          <Stack as="ul" gap={2} className="ex-observation-list ex-protocol-prose">
            {group.texts.map((text, textIndex) => (
              // hrl-nativo: texto de cada observación con semántica de elemento de lista.
              <li key={textIndex} className="ex-protocol-text ex-protocol-preserve">
                {text}
              </li>
            ))}
          </Stack>
        </Stack>
      ))}
    </Stack>
  )
}
