import type { DestinationType } from '@/types/entities'

export const DESTINATION_TYPE_LABELS: Record<DestinationType, string> = {
  DEPARTAMENTO: 'Departamento',
  SERVICIO: 'Servicio',
  OFICINA: 'Oficina',
  OTRAS_DEPENDENCIAS_Y_PROGRAMAS: 'Otras dependencias y programas',
}

export const DESTINATION_TYPES = Object.keys(DESTINATION_TYPE_LABELS) as DestinationType[]
