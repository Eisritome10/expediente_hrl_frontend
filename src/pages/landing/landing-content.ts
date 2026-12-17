// Contenido estático de la pantalla pública. Los equipos se cargan desde la API.
// Fuente: "HRL Ventanilla Virtual - Contenido Institucional Integrado" (periodo 2026–2027).

export const SYSTEM_NAME = 'Ventanilla de expedientes de investigación'

export const HOSPITAL_NAME = 'Hospital Regional de Loreto “Felipe Santiago Arriola Iglesias”'

export interface LandingNavLink {
  href: string
  label: string
}

export const HERO = {
  eyebrow: 'Hospital Regional de Loreto · OADI',
  title: 'Tu protocolo, de la recepción a la constancia',
  description:
    'Registra tu protocolo de investigación y sigue su avance en un solo lugar: desde la recepción del expediente hasta la constancia de aprobación ética.',
}

export const HERO_ROUTE_CAPTION = 'Así avanza tu protocolo'

export interface AboutEntry {
  /** Sigla corta para el distintivo de la tarjeta. */
  badge: string
  title: string
  paragraphs: string[]
}

export const ABOUT_TITLE = '¿Quiénes somos?'
export const ABOUT_DESCRIPTION =
  'Las instancias del Hospital Regional de Loreto que acompañan tu investigación, cada una con su propia función.'

export const ABOUT: AboutEntry[] = [
  {
    badge: 'OADI',
    title: 'Oficina de Apoyo a la Docencia e Investigación',
    paragraphs: [
      'Órgano de apoyo de la Dirección General del Hospital Regional de Loreto que promueve la formación de profesionales de la salud y el desarrollo de la investigación científica. Articula las actividades docentes, la gestión de campos clínicos y la cooperación con instituciones académicas, contribuyendo a la calidad de la atención y a la generación de conocimiento pertinente para la Amazonía peruana.',
    ],
  },
  {
    badge: 'UI',
    title: 'Unidad de Investigación',
    paragraphs: [
      'Dependencia de la OADI encargada de promover, coordinar y acompañar la investigación en salud. Orienta a investigadores y tesistas en la presentación de sus proyectos, organiza el trámite y seguimiento documentario, impulsa la capacitación y la difusión científica, y brinda soporte técnico-administrativo al CIC-HRL y al CIEI-HRL, respetando sus respectivas competencias.',
    ],
  },
  {
    badge: 'CIC-HRL',
    title: 'Comité de Investigación Científica',
    paragraphs: [
      'Órgano técnico-consultivo, colegiado y especializado, adscrito a la Unidad de Investigación de la OADI. Su finalidad es fortalecer la calidad científica, el rigor metodológico y la pertinencia de los proyectos de investigación, contribuyendo a la generación de evidencia para las necesidades sanitarias de la Amazonía peruana.',
      'Evalúa la coherencia del diseño, los objetivos, la población, los instrumentos y el plan de análisis; verifica la factibilidad de los estudios y emite dictámenes técnicos. Su evaluación no sustituye la aprobación ética del CIEI-HRL cuando corresponda.',
    ],
  },
  {
    badge: 'CIEI-HRL',
    title: 'Comité Institucional de Ética en Investigación',
    paragraphs: [
      'Instancia multidisciplinaria, autónoma e independiente encargada de proteger los derechos, la dignidad, la seguridad y el bienestar de las personas que participan en investigaciones.',
      'Evalúa los aspectos éticos, científicos y legales de los proyectos, el consentimiento informado y el balance riesgo-beneficio, y realiza el seguimiento de los estudios aprobados hasta su culminación.',
    ],
  },
]

export interface ProcessStep {
  title: string
  description: string
}

export const PROCESS_TITLE = 'Cómo funciona'
export const PROCESS_DESCRIPTION =
  'Registra tu protocolo y consulta su avance durante las etapas de evaluación.'

export const PROCESS_STEPS: ProcessStep[] = [
  {
    title: 'Registro del expediente',
    description:
      'OADI, a través de la Unidad de Investigación, recibe y registra el protocolo y verifica la documentación y los requisitos aplicables.',
  },
  {
    title: 'Revisión del CIC',
    description:
      'El CIC-HRL evalúa los aspectos técnico-científicos y metodológicos y comunica las observaciones o el dictamen correspondiente.',
  },
  {
    title: 'Evaluación ética',
    description:
      'El CIEI-HRL evalúa los aspectos éticos del estudio y la protección de los participantes, cuando corresponda.',
  },
  {
    title: 'Constancia de ética',
    description:
      'Cuando se obtiene la aprobación ética, se emite la constancia correspondiente para su consulta y descarga.',
  },
]

export interface TeamMember {
  name: string
  role: string
  /** Función y reseña profesional; se muestran al abrir la tarjeta. */
  detail?: string
  /** URL pública de la foto. Si no está disponible, se muestran las iniciales. */
  photo?: string
}

export const STAFF_TITLE = 'Equipo responsable'
export const STAFF_DESCRIPTION = 'Profesionales a cargo de los procesos de investigación del Hospital Regional de Loreto.'

export type StaffProfile = 'OADI' | 'CIC' | 'CIEI'

export interface StaffGroup {
  profile: StaffProfile
  id: string
  title: string
  description: string
}

export const STAFF_GROUPS: StaffGroup[] = [
  {
    profile: 'OADI',
    id: 'equipo-oadi',
    title: 'OADI y Unidad de Investigación',
    description: 'Jefaturas que conducen la docencia y la investigación en el hospital.',
  },
  {
    profile: 'CIC',
    id: 'equipo-cic',
    title: 'Comité de Investigación Científica (CIC-HRL)',
    description: 'Evalúa la calidad científica y metodológica de los protocolos.',
  },
  {
    profile: 'CIEI',
    id: 'equipo-ciei',
    title: 'Comité Institucional de Ética en Investigación (CIEI-HRL)',
    description: 'Integrantes del periodo 2026–2027. Protegen los derechos y el bienestar de quienes participan en las investigaciones.',
  },
]

export const DEVELOPERS_TITLE = 'Equipo de desarrollo'
export const DEVELOPERS_DESCRIPTION =
  'Plataforma desarrollada por el grupo «Thunders», practicantes del Hospital Regional de Loreto.'

export interface PublicDocument {
  title: string
  /** Número de resolución, versión o registro, con su fecha. */
  reference: string
  /** Ruta pública del PDF (carpeta `public/documentos`). */
  file: string
}

export interface DocumentGroup {
  title: string
  documents: PublicDocument[]
}

export const DOCUMENTS_TITLE = 'Documentos y constancias'
export const DOCUMENTS_DESCRIPTION =
  'Consulta los documentos normativos, las resoluciones directorales y las constancias institucionales que respaldan los procesos de investigación del HRL.'

export const DOCUMENT_GROUPS: DocumentGroup[] = [
  {
    title: 'Comité de Investigación Científica (CIC-HRL)',
    documents: [
      {
        title: 'Resolución de conformación CIC 2026–2027',
        reference: 'R.D. N.º 142-2026-GRL-DRS-L/30.50 · 22/05/2026',
        file: '/documentos/cic-resolucion-conformacion-2026-2027.pdf',
      },
      {
        title: 'Resolución de aprobación del Reglamento CIC',
        reference: 'R.D. N.º 149-2026-GRL-DRS-L/30.50 · 29/05/2026',
        file: '/documentos/cic-resolucion-aprobacion-reglamento.pdf',
      },
      {
        title: 'Reglamento del CIC',
        reference: 'Versión 03.2026',
        file: '/documentos/cic-reglamento.pdf',
      },
    ],
  },
  {
    title: 'Comité Institucional de Ética en Investigación (CIEI-HRL)',
    documents: [
      {
        title: 'Resolución de conformación CIEI 2026–2027',
        reference: 'R.D. N.º 050-2026-GRL-DRS-L/30.50 · 13/02/2026',
        file: '/documentos/ciei-resolucion-conformacion-2026-2027.pdf',
      },
      {
        title: 'Resolución de aprobación del Reglamento CIEI',
        reference: 'R.D. N.º 128-2026-GRL-DRS-L/30.50 · 16/04/2026',
        file: '/documentos/ciei-resolucion-aprobacion-reglamento.pdf',
      },
      {
        title: 'Reglamento del CIEI',
        reference: 'Versión 01.2026',
        file: '/documentos/ciei-reglamento.pdf',
      },
      {
        title: 'Resolución de aprobación del MAPRO CIEI',
        reference: 'R.D. N.º 126-2026-GRL-DRS-L/30.50 · 14/04/2026',
        file: '/documentos/ciei-resolucion-aprobacion-mapro.pdf',
      },
      {
        title: 'Manual de Procedimientos (MAPRO) CIEI',
        reference: 'Versión 01.2026',
        file: '/documentos/ciei-mapro.pdf',
      },
      {
        title: 'Constancia de registro CIEI ante el INS',
        reference: 'Registro N.º 026-2026 · 08/09/2026',
        file: '/documentos/ciei-constancia-registro-ins.pdf',
      },
      {
        title: 'Constancia de adhesión a RENACEI',
        reference: 'RENACEI-040-2026 · 18/09/2026 · Red Nacional de Comités de Ética en Investigación',
        file: '/documentos/ciei-constancia-renacei.pdf',
      },
      {
        title: 'Constancia de adhesión a RENIDIS',
        reference: 'RENIDIS-001-2026 · 23/01/2026 · Red Nacional de Investigación, Desarrollo e Innovación en Salud',
        file: '/documentos/constancia-renidis.pdf',
      },
    ],
  },
]

export const STATS_ARIA_LABEL = 'El proceso en cifras'

export interface LandingStat {
  id: 'stages' | 'committees' | 'documents'
  value: number
  label: string
}

export function getLandingStats(): LandingStat[] {
  return [
    { id: 'stages', value: PROCESS_STEPS.length, label: 'etapas de evaluación' },
    {
      id: 'committees',
      value: STAFF_GROUPS.filter((group) => group.profile !== 'OADI').length,
      label: 'comités evaluadores: CIC y CIEI',
    },
    {
      id: 'documents',
      value: DOCUMENT_GROUPS.reduce((total, group) => total + group.documents.length, 0),
      label: 'documentos institucionales para descargar',
    },
  ]
}

export const CONTACT_EMAIL = 'ciei@hrloreto.gob.pe'

export const CLOSING_TITLE = 'Tu próximo paso es registrar tu protocolo'
export const CLOSING_DESCRIPTION =
  'Ingresa con tu cuenta para registrar tu expediente y seguir cada etapa hasta la constancia de aprobación ética.'
export const CONTACT_CAPTION = 'Contacto institucional · CIEI-HRL'
export const COPYRIGHT_TEXT =
  'Hospital Regional de Loreto · OADI · Unidad de Investigación · Desarrollado por el grupo Thunders, practicantes del hospital'
