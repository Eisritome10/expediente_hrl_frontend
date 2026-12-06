import type { EthicsCertificate, EthicsCertificateSummary } from '@/types/entities'
import { formatDateOnly } from './date-format.ts'

/** Una constancia vencida o inexistente impide registrar enmiendas. */
export function isEthicsCertificateExpired(certificate?: EthicsCertificate | null): boolean {
  if (!certificate) return true
  if (certificate.status === 'EXPIRADO') return true
  return new Date(certificate.expiresAt) < new Date()
}

const MS_PER_DAY = 86_400_000

/** Aviso temprano: a partir de esta cantidad de días se marca "por vencer". */
export const CERTIFICATE_EXPIRY_WARNING_DAYS = 30

export interface CertificateValidity {
  expired: boolean
  /** Negativo si ya venció. */
  daysRemaining: number
  expiresAt: Date
}

export function getCertificateValidity(certificate: EthicsCertificateSummary): CertificateValidity {
  const expiresAt = new Date(certificate.expiresAt)
  const daysRemaining = Math.ceil((expiresAt.getTime() - Date.now()) / MS_PER_DAY)
  return { expired: daysRemaining < 0, daysRemaining, expiresAt }
}

export function formatCertificateExpiry(validity: CertificateValidity, expiresAt?: string): string {
  const date = formatDateOnly(expiresAt ?? (Number.isFinite(validity.expiresAt.getTime()) ? validity.expiresAt.toISOString() : ''))
  if (validity.expired) {
    const days = Math.abs(validity.daysRemaining)
    return `Venció el ${date} (hace ${days === 1 ? '1 día' : `${days} días`})`
  }
  if (validity.daysRemaining === 0) return `Vence hoy (${date})`
  return `Vigente hasta el ${date} (${validity.daysRemaining === 1 ? '1 día' : `${validity.daysRemaining} días`})`
}
