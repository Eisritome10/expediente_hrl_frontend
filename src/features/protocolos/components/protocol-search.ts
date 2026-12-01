export function matchesReportSearch(
  protocol: { expedientNumber: string; title: string; principalInvestigator: string },
  search: string,
): boolean {
  const terms = search.trim().toLowerCase().split(/\s+/)
  const fields = [protocol.expedientNumber, protocol.title, protocol.principalInvestigator]
    .map((value) => value.toLowerCase())
  return terms.every((term) => fields.some((field) => field.includes(term)))
}
