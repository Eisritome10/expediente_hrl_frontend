export type UserRole = 'SUPERADMIN' | 'ADMIN' | 'CIC' | 'CIEI' | 'INVESTIGADOR'

export type UserStatus = 'ACTIVE' | 'INACTIVE'

export interface SessionUser {
  id: string
  username: string
  fullName?: string | null
  firstName?: string | null
  email?: string | null
  role: UserRole | null
  roles?: UserRole[]
  profileId?: string | null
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
  firstName?: string | null
  role: UserRole | null
  roles?: UserRole[]
  profileId: string | null
  mustChangePassword: boolean
}
