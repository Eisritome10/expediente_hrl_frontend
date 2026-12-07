import type { ReactNode } from 'react'
import { Alert } from '@hrl/core-ui'

/** Error a nivel de formulario (fallo del servidor). Los errores de campo van en FormField. */
export function FormAlert({ children }: { children: ReactNode }) {
  return <Alert tone="error">{children}</Alert>
}
