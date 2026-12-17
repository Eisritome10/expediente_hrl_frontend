export interface StepProgressUnits {
  done: number
  total: number
}

export type StepProgressItem = {
  state: 'current' | 'complete' | 'incomplete' | 'pending' | 'review' | 'error'
  completed?: boolean
  isSummary?: boolean
  progress?: StepProgressUnits
}

export interface StepperProgressSummary {
  completedCount: number
  totalCount: number
  percent: number
}

/**
 * Calcula el porcentaje real de avance del wizard.
 * Si algún paso aporta progreso granular por campo (`progress`), acumula esas unidades
 * para que el % avance dinámicamente al completar cada campo; si no, calcula por pasos.
 * Si hay pasos marcados como `isSummary`, el 100% se alcanza al completar todos
 * los pasos de captura de datos (evitando quedarse atascado en 83% en el resumen).
 */
export function computeStepperProgress(steps: readonly StepProgressItem[]): StepperProgressSummary {
  const countable = steps.some((step) => step.isSummary)
    ? steps.filter((step) => !step.isSummary)
    : steps
  const totalCount = countable.length
  if (totalCount === 0) return { completedCount: 0, totalCount: 0, percent: 0 }

  const isStepDone = (step: StepProgressItem) =>
    step.state === 'complete' || (step.completed === true && step.state !== 'error')

  const completedCount = countable.filter(isStepDone).length

  if (countable.some((step) => step.progress !== undefined)) {
    let doneUnits = 0
    let totalUnits = 0
    for (const step of countable) {
      if (step.progress) {
        const total = Math.max(0, step.progress.total)
        const done = Math.max(0, Math.min(step.progress.done, total))
        doneUnits += done
        totalUnits += total
      } else {
        totalUnits += 1
        doneUnits += isStepDone(step) ? 1 : 0
      }
    }
    const rawPercent = totalUnits === 0 ? 0 : Math.round((doneUnits / totalUnits) * 100)
    const percent = completedCount < totalCount ? Math.min(99, rawPercent) : rawPercent
    return { completedCount, totalCount, percent }
  }

  const percent = Math.round((completedCount / totalCount) * 100)
  return { completedCount, totalCount, percent }
}
