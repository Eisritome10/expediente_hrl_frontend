export function canSubmitCorrection({ role, committee, submissions }: {
  role: string | null | undefined
  committee: boolean
  submissions?: readonly { status: string }[]
}): { canSubmit: boolean; reason?: string } {
  const awaiting = submissions?.some((submission) => submission.status === 'IN_REVIEW')
  const isAdmin = role === 'ADMIN' && !committee
  return awaiting && isAdmin
    ? { canSubmit: false, reason: 'Hay una subsanación en revisión' }
    : { canSubmit: true }
}
