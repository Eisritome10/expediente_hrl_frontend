export function getInitials(name: string | null | undefined): string {
  const parts = (name ?? '').split(/[\s._-]+/).filter(Boolean)

  if (parts.length === 0) return '?'

  return (parts.length >= 2 ? parts[0][0] + parts[1][0] : parts[0].slice(0, 2)).toUpperCase()
}
