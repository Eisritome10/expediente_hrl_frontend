import type { ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'

/** Error a nivel de formulario (fallo del servidor). Los errores de campo van en FormField. */
export function FormAlert({ children }: { children: ReactNode }) {
  return <Alert variant="destructive"><CircleAlert aria-hidden="true" /><AlertDescription>{children}</AlertDescription></Alert>
}
