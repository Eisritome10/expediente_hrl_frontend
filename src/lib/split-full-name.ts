export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const normalized = fullName.trim().replace(/\s+/g, ' ')
  if (!normalized) return { firstName: '', lastName: '' }

  const parts = normalized.split(' ')
  const surnameCount = parts.length >= 3 ? 2 : parts.length - 1
  const firstNameCount = parts.length - surnameCount
  return {
    firstName: parts.slice(0, firstNameCount).join(' '),
    lastName: parts.slice(firstNameCount).join(' '),
  }
}
