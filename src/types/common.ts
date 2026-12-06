import { translateApiDetail } from '../lib/api-error-text.ts'

export interface PaginationMeta {
  page: number
  limit: number
  total: number
}

export interface Paginated<T> {
  data: T[]
  meta: PaginationMeta
}

export interface ApiFieldError {
  field: string
  messages: string[]
}

/** Problem Details (RFC 9457, application/problem+json) que devuelve la API. */
export interface ApiErrorBody {
  type?: string
  title?: string
  status?: number
  detail?: string
  /** Código de dominio estable (p. ej. USER_NOT_FOUND). Ausente en errores HTTP genéricos. */
  code?: string
  /** Errores de validación por campo (VALIDATION_ERROR). */
  errors?: ApiFieldError[]
}

export class ApiError extends Error {
  status: number
  body: ApiErrorBody | undefined

  constructor(status: number, body: ApiErrorBody | undefined) {
    const fields = body?.errors?.flatMap((e) => e.messages.map((message) => translateApiDetail(status, message, body?.code))).join('. ')
    const detail = body?.detail && translateApiDetail(status, body.detail, body.code)
    const title = body?.title && translateApiDetail(status, body.title, body.code)
    super(fields || detail || title || translateApiDetail(status, undefined, body?.code) || `Error ${status}`)
    this.status = status
    this.body = body
  }
}
