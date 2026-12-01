export interface ProtocolDraftProgressSource {
  version: 1 | 2 | 3
  stepIndex: number
  maxStepReached: number
  missingResearchLine: boolean
}

const V2_TO_V3_STEPS = [0, 1, 2, 2, 3, 3, 4, 5]

export function migrateProtocolDraftProgress(source: ProtocolDraftProgressSource): { stepIndex: number; maxStepReached: number } {
  if (source.version === 3) {
    return { stepIndex: source.stepIndex, maxStepReached: source.maxStepReached }
  }

  const toV2Index = (index: number) => Math.min(7, Math.max(0,
    source.version === 1 && index >= 4 ? index + 1 : index,
  ))
  const stepIndexV2 = toV2Index(source.stepIndex)

  return {
    stepIndex: stepIndexV2 === 2 && source.missingResearchLine ? 1 : V2_TO_V3_STEPS[stepIndexV2],
    maxStepReached: V2_TO_V3_STEPS[toV2Index(source.maxStepReached)],
  }
}
