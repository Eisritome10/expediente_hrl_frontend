// Contenido estático de la pantalla pública. Los equipos se cargan desde la API.

export const SYSTEM_NAME = 'Ventanilla de expedientes de investigación'

export const HERO = {
  eyebrow: 'Hospital Regional de Loreto · OADI',
  title: SYSTEM_NAME,
  description:
    'Registra tu protocolo de investigación y sigue su avance en un solo lugar: desde la recepción del expediente hasta la constancia de aprobación ética.',
}

export interface ProcessStep {
  icon: 'sh-doc' | 'sh-stethoscope' | 'sh-shield' | 'sh-stamp'
  title: string
  description: string
}

export const PROCESS_STEPS: ProcessStep[] = [
  {
    icon: 'sh-doc',
    title: 'Registro del expediente',
    description: 'OADI recibe y registra tu protocolo con su equipo de investigación, pago y documentación.',
  },
  {
    icon: 'sh-stethoscope',
    title: 'Revisión del CIC',
    description: 'El Comité de Investigación Científica (CIC) evalúa el protocolo y, si hace falta, deja observaciones.',
  },
  {
    icon: 'sh-shield',
    title: 'Evaluación ética',
    description: 'El Comité de Ética en Investigación (CIEI) revisa los aspectos éticos y define el nivel de riesgo.',
  },
  {
    icon: 'sh-stamp',
    title: 'Constancia de ética',
    description: 'Con la aprobación ética recibes tu constancia en PDF, lista para descargar.',
  },
]

export interface TeamMember {
  name: string
  role: string
  /** Línea opcional bajo el nombre (colegiatura, especialidad, etc.). */
  detail?: string
  /** URL pública de la foto. Si no está disponible, se muestran las iniciales. */
  photo?: string
}

export const STAFF_TITLE = 'Equipo responsable'
export const STAFF_DESCRIPTION = 'Profesionales a cargo de los procesos de investigación del Hospital Regional de Loreto.'

export const DEVELOPERS_TITLE = 'Equipo de desarrollo'
export const DEVELOPERS_DESCRIPTION = 'Las personas que construyeron y mantienen esta plataforma.'

export const CONTACT_EMAIL = 'ciei@hrloreto.gob.pe'
