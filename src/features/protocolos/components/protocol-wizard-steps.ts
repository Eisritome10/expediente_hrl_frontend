import type { ProtocolStepKey } from '@/features/protocolos/schemas/protocol.schema'

export const PROTOCOL_WIZARD_STEPS = [
  { id: 'tipo', key: 'tipo', label: 'Tipo de registro' },
  { id: 'expediente', key: 'expediente', label: 'Expediente y líneas' },
  { id: 'equipoInstitucion', key: 'equipoInstitucion', label: 'Equipo e institución' },
  { id: 'pagoTecnicas', key: 'pagoTecnicas', label: 'Pago y Técnicas e Instrumentos' },
  { id: 'documentos', key: 'documentos', label: 'Protocolo y documentos' },
  { id: 'resumen', key: 'resumen', label: 'Revisión final' },
] satisfies { id: string; key: ProtocolStepKey; label: string }[]
