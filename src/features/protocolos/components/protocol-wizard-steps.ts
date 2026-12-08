import type { ProtocolStepKey } from '@/features/protocolos/schemas/protocol.schema'

export const PROTOCOL_WIZARD_STEPS = [
  { id: 'tipo', key: 'tipo', label: 'Tipo de registro', description: 'Define si es un protocolo nuevo o la enmienda de uno finalizado.' },
  { id: 'expediente', key: 'expediente', label: 'Expediente y líneas', description: 'Identificación del expediente, diseño del estudio y líneas de investigación.' },
  { id: 'equipoInstitucion', key: 'equipoInstitucion', label: 'Equipo e institución', description: 'Investigador principal, colaboradores y entidad de procedencia.' },
  { id: 'pagoTecnicas', key: 'pagoTecnicas', label: 'Pago y técnicas e instrumentos', description: 'Modalidad de revisión, comprobante o exoneración y requisitos éticos.' },
  { id: 'documentos', key: 'documentos', label: 'Protocolo y documentos', description: 'Adjunta el archivo principal del protocolo y sus documentos complementarios.' },
  { id: 'resumen', key: 'resumen', label: 'Revisión final', description: 'Verifica toda la información antes de registrar el expediente definitivamente.' },
] satisfies { id: string; key: ProtocolStepKey; label: string; description: string }[]
