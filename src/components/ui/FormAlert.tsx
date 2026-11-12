import type { ReactNode } from 'react'
import { WarningCircleIcon } from '@phosphor-icons/react'
import { Alert } from '@/components/shadcn/alert'

/** Error a nivel de formulario (fallo del servidor). Los errores de campo van en FormField. */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <Alert variant="destructive">
      <WarningCircleIcon size={18} weight="fill" className="mt-px shrink-0 text-red-600" aria-hidden />
      <span>{children}</span>
    </Alert>
  )
}
