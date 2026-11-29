import type { protocolStepFields } from '@/schemas/protocol.schema'

export const PROTOCOL_WIZARD_STEPS = [
  { id: 'tipo', key: 'tipo', label: 'Tipo de registro' },
  { id: 'expediente', key: 'expediente', label: 'Expediente' },
  { id: 'equipo', key: 'equipo', label: 'Equipo y líneas' },
  { id: 'institucion', key: 'institucion', label: 'Institución' },
  { id: 'pago', key: 'pago', label: 'Pago' },
  { id: 'historiaClinica', key: 'historiaClinica', label: 'Técnicas e Instrumentos' },
  { id: 'documentos', key: 'documentos', label: 'Documentos adjuntados' },
  { id: 'resumen', key: 'resumen', label: 'Resumen' },
] satisfies { id: string; key: keyof typeof protocolStepFields; label: string }[]
