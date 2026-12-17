import { ApiError, type ApiErrorBody } from '@/types/common'
import { confirmOperation } from '@/lib/operation-confirmation'
import { tokenStorage } from '@/api/token-storage'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1'

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  auth?: boolean
  /** La pantalla ya muestra su propia confirmación (p. ej. ConfirmDialog de eliminar): evita duplicarla. */
  skipConfirm?: boolean
}

let refreshPromise: Promise<boolean> | null = null

async function refreshSession(): Promise<boolean> {
  const refreshToken = tokenStorage.getRefreshToken()
  if (!refreshToken) return false

  const response = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${refreshToken}` },
  })
  if (!response.ok) return false

  const session = (await response.json()) as { accessToken: string; refreshToken: string }
  tokenStorage.setTokens(session.accessToken, session.refreshToken)
  return true
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, auth = true, headers, skipConfirm, ...rest } = options
  if (!skipConfirm) await confirmOperation(path, rest.method ?? 'GET', body)

  const doFetch = () => {
    const finalHeaders = new Headers(headers)
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
    if (!isFormData) finalHeaders.set('Content-Type', 'application/json')
    if (auth) {
      const accessToken = tokenStorage.getAccessToken()
      if (accessToken) finalHeaders.set('Authorization', `Bearer ${accessToken}`)
    }
    return fetch(`${API_URL}${path}`, {
      ...rest,
      headers: finalHeaders,
      body: body === undefined ? undefined : isFormData ? (body as FormData) : JSON.stringify(body),
    })
  }

  let response = await doFetch()

  if (response.status === 401 && auth) {
    refreshPromise ??= refreshSession().finally(() => {
      refreshPromise = null
    })
    const refreshed = await refreshPromise
    if (refreshed) {
      response = await doFetch()
    } else {
      tokenStorage.clear()
    }
  }

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => undefined)) as ApiErrorBody | undefined
    throw new ApiError(response.status, errorBody)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export function apiAssetUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  const origin = API_URL.replace(/\/api\/v1\/?$/, '')
  return `${origin}${path.startsWith('/') ? path : `/${path}`}`
}

export async function apiFetchBlob(path: string): Promise<Blob> {
  const doFetch = () => {
    const headers = new Headers()
    const accessToken = tokenStorage.getAccessToken()
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
    return fetch(`${API_URL}${path}`, { headers })
  }

  let response = await doFetch()
  if (response.status === 401) {
    refreshPromise ??= refreshSession().finally(() => {
      refreshPromise = null
    })
    if (await refreshPromise) response = await doFetch()
    else tokenStorage.clear()
  }

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => undefined)) as ApiErrorBody | undefined
    throw new ApiError(response.status, errorBody)
  }

  return response.blob()
}
