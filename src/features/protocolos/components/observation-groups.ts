import { editableFieldsLabel } from './protocol-editable-fields.ts'

/** Forma mínima de una observación para agruparla por dictamen. */
export interface GroupableObservation {
  id: string | null
  text: string
  resolvedAt: string | null
  type?: { name: string } | null
  editableFields?: readonly string[] | null
}

/** Forma mínima de un dictamen cuyas observaciones se agrupan. */
export interface GroupableReview<O extends GroupableObservation = GroupableObservation> {
  id: string
  committee: string
  createdAt: string
  observations: O[]
}

export interface ObservationGroupData<R, O> {
  review: R
  observations: { observation: O; index: number }[]
  resolved: boolean
}

/**
 * Agrupa por dictamen las observaciones visibles, conservando el orden de los
 * dictámenes recibidos y el índice original dentro de `review.observations`.
 * Los dictámenes sin observaciones visibles se omiten.
 */
export function groupObservationsByReview<R extends GroupableReview>(
  reviews: readonly R[],
  filter: 'pending' | 'resolved',
): ObservationGroupData<R, R['observations'][number]>[] {
  const resolved = filter === 'resolved'
  const groups: ObservationGroupData<R, R['observations'][number]>[] = []
  for (const review of reviews) {
    const observations: { observation: R['observations'][number]; index: number }[] = []
    review.observations.forEach((observation, index) => {
      if ((observation.resolvedAt !== null) === resolved) observations.push({ observation, index })
    })
    if (observations.length > 0) groups.push({ review, observations, resolved })
  }
  return groups
}

/** Nombres de tipo únicos en orden, con «General» cuando falta el tipo. */
export function summarizeObservationTypes<O extends GroupableObservation>(
  group: { observations: { observation: O }[] },
): string[] {
  const names = group.observations.map(({ observation }) => observation.type?.name ?? 'General')
  return [...new Set(names)]
}

/** Etiqueta del contador de observaciones de un grupo. */
export function observationCountLabel(count: number): string {
  return count === 1 ? '1 observación' : `${count} observaciones`
}

/** Etiquetas de los campos habilitados de una observación, o null si no hay ninguno válido. */
export function observationEditableFieldsLabel(
  observation: { editableFields?: readonly string[] | null },
): string | null {
  const label = editableFieldsLabel(observation.editableFields ?? [])
  return label.length > 0 ? label : null
}
