export type UserRole = 'OADI_ADMIN' | 'OADI_USER'

export type UserStatus = 'ACTIVE' | 'INACTIVE'

export interface SessionUser {
  id: string
  username: string
  fullName?: string | null
  email?: string | null
  role: UserRole | null
  personId?: string | null
  mustChangePassword?: boolean
}

export interface AuthenticatedSession {
  accessToken: string
  refreshToken: string
  user: SessionUser
}

/** Respuesta de `GET /auth/profile`: la cuenta propia, tal como la ve su dueño. */
export interface OwnProfile {
  id: string
  username: string
  email: string
  fullName: string
  role: UserRole | null
  personId: string | null
  mustChangePassword: boolean
}
