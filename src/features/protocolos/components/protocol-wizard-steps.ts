import type { protocolStepFields } from '@/features/protocolos/schemas/protocol.schema'

export const PROTOCOL_WIZARD_STEPS = [
  { id: 'tipo', key: 'tipo', label: 'Tipo de registro', group: 'Datos del expediente' },
  { id: 'expediente', key: 'expediente', label: 'Expediente', group: 'Datos del expediente' },
  { id: 'equipo', key: 'equipo', label: 'Equipo y líneas', group: 'Investigadores e institución' },
  { id: 'institucion', key: 'institucion', label: 'Institución', group: 'Investigadores e institución' },
  { id: 'pago', key: 'pago', label: 'Pago', group: 'Requisitos y documentos' },
  { id: 'historiaClinica', key: 'historiaClinica', label: 'Técnicas e Instrumentos', group: 'Requisitos y documentos' },
  { id: 'documentos', key: 'documentos', label: 'Documentos adjuntados', group: 'Requisitos y documentos' },
  { id: 'resumen', key: 'resumen', label: 'Resumen', group: 'Revisión final' },
] satisfies { id: string; key: keyof typeof protocolStepFields; label: string; group: string }[]
