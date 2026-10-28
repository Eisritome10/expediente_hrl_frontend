import type { Protocol } from '@/types/entities'

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

export function matchesProtocolSearch(protocol: Protocol, term: string): boolean {
  const query = normalize(term)
  if (!query) return true

  const principalInvestigator = `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`

  return (
    normalize(protocol.expedientNumber).includes(query) ||
    normalize(protocol.title).includes(query) ||
    normalize(principalInvestigator).includes(query)
  )
}
