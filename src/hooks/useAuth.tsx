import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { getOwnProfile, login as loginRequest } from '@/api/auth'
import { tokenStorage } from '@/api/token-storage'
import { ApiError } from '@/types/common'
import type { AuthenticatedSession, SessionUser, UserRole } from '@/types/auth'
import { useQueryClient } from '@tanstack/react-query'

const SESSION_USER_KEY = 'hrl.sessionUser'

function normalizeRole(role: unknown): UserRole | null {
  return role === 'SUPERADMIN' || role === 'ADMIN' || role === 'CIC' || role === 'CIEI' || role === 'INVESTIGADOR' ? role : null
}

function primarySessionRole(role: unknown, roles?: UserRole[]): UserRole | null {
  const staff: UserRole[] = ['SUPERADMIN', 'ADMIN', 'CIC', 'CIEI']
  return staff.find((candidate) => roles?.includes(candidate)) ?? (normalizeRole(role) === 'INVESTIGADOR' ? null : normalizeRole(role))
}

function readStoredUser(): SessionUser | null {
  const raw = localStorage.getItem(SESSION_USER_KEY)
  if (!raw) return null
  try {
    const storedUser = JSON.parse(raw) as SessionUser
    return { ...storedUser, role: primarySessionRole(storedUser.role, storedUser.roles) }
  } catch {
    return null
  }
}

function storeUser(user: SessionUser) {
  localStorage.setItem(SESSION_USER_KEY, JSON.stringify(user))
}

interface AuthContextValue {
  user: SessionUser | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<SessionUser>
  /** Relee la cuenta desde `GET /auth/profile` y actualiza la sesión local. */
  refreshSession: () => Promise<SessionUser | null>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<SessionUser | null>(() => readStoredUser())

  const login = useCallback(async (email: string, password: string) => {
    let session: AuthenticatedSession
    try {
      session = await loginRequest(email, password)
    } catch (error) {
      if (error instanceof ApiError) throw error
      throw new ApiError(0, { message: 'No se pudo conectar con el servidor.', statusCode: 0 })
    }

    queryClient.clear()
    tokenStorage.setTokens(session.accessToken, session.refreshToken)
    const sessionUser: SessionUser = { ...session.user, role: primarySessionRole(session.user.role, session.user.roles) }
    storeUser(sessionUser)
    setUser(sessionUser)
    return sessionUser
  }, [queryClient])

  const refreshSession = useCallback(async (): Promise<SessionUser | null> => {
    try {
      const profile = await getOwnProfile()
      const sessionUser: SessionUser = {
        id: profile.id,
        username: profile.username,
        fullName: profile.fullName,
        firstName: profile.firstName,
        email: profile.email,
        role: primarySessionRole(profile.role, profile.roles),
        roles: profile.roles,
        profileId: profile.profileId,
        mustChangePassword: profile.mustChangePassword,
      }
      storeUser(sessionUser)
      setUser(sessionUser)
      return sessionUser
    } catch {
      // apiFetch ya limpia los tokens si el refresh falla; acá solo se conserva la sesión local.
      return readStoredUser()
    }
  }, [])

  const logout = useCallback(() => {
    queryClient.clear()
    tokenStorage.clear()
    localStorage.removeItem(SESSION_USER_KEY)
    setUser(null)
  }, [queryClient])

  // Sesiones guardadas antes de que existiera `mustChangePassword`: se sincronizan una sola vez.
  const syncedRef = useRef(false)
  useEffect(() => {
    if (syncedRef.current) return
    if (!readStoredUser() || !tokenStorage.getAccessToken()) return
    syncedRef.current = true
    void refreshSession()
  }, [refreshSession])

  const value = useMemo(
    () => ({ user, isAuthenticated: user !== null, login, refreshSession, logout }),
    [user, login, refreshSession, logout],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth() {
  const ctx = use(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
