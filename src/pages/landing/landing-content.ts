// Contenido de la pantalla pública de inicio. Todo lo editable está acá: la página solo lo dibuja.
//
// PENDIENTE: los nombres y cargos del equipo OADI y las 3 personas colaboradoras son
// marcadores de posición; reemplazar con los datos reales. Para mostrar una foto, dejar el archivo
// en `public/equipo/` y poner su ruta en `photo` (p. ej. '/equipo/emanuel-rios.jpg'). Sin foto se
// muestran las iniciales.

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
  /** Ruta pública de la foto, p. ej. '/equipo/nombre.jpg'. Sin ella se muestran las iniciales. */
  photo?: string
}

export const STAFF_TITLE = 'Equipo responsable'
export const STAFF_DESCRIPTION = 'Profesionales a cargo de los procesos de investigación del Hospital Regional de Loreto.'

export const STAFF: TeamMember[] = [
  { name: 'Dr(a). Nombre Apellido', role: 'Responsable de OADI', detail: 'CMP · por definir' },
  { name: 'Dr(a). Nombre Apellido', role: 'Presidencia del CIEI', detail: 'CMP · por definir' },
  { name: 'Dr(a). Nombre Apellido', role: 'Presidencia del CIEI', detail: 'CMP · por definir' },
  { name: 'Dr(a). Nombre Apellido', role: 'Secretaría técnica del CIEI', detail: 'CMP · por definir' },
  ...Array.from({ length: 11 }, () => ({
    name: '',
    role: 'Equipo responsable OADI',
    detail: 'Nombre, cargo y fotografía pendientes de confirmar',
  })),
]
export const DEVELOPERS_TITLE = 'Equipo de desarrollo'
export const DEVELOPERS_DESCRIPTION = 'Las personas que construyeron y mantienen esta plataforma.'

export const DEVELOPERS: TeamMember[] = [
  { name: 'Emanuel Israel Ríos Torres', role: 'Desarrollo de software' },
  { name: 'Joan Piero Solignac Lovera', role: 'Desarrollo de software' },
  { name: 'Fidel Troncos', role: 'Desarrollo de software' },
  { name: 'Colaborador(a) por definir', role: 'Colaboración en el desarrollo' },
  { name: 'Colaborador(a) por definir', role: 'Colaboración en el desarrollo' },
  { name: 'Colaborador(a) por definir', role: 'Colaboración en el desarrollo' },
]

export const CONTACT_EMAIL = 'ciei@hrloreto.gob.pe'







