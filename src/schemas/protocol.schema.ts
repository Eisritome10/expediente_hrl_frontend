import { z } from 'zod'
import { NUMERO_EXPEDIENTE_PATTERN, comprobanteError } from '@/lib/comprobante'
import type { Protocol } from '@/types/entities'

/** Monto fijo (S/) de la revisión de historia clínica: no se edita. */
export const HC_REVIEW_FEE = 50

/** Opciones sugeridas para el propósito de revisión (el campo es de texto libre). */
export const PROPOSITO_REVISION_OPTIONS = [
  'TITULO PROFESIONAL DE MEDICO CIRUJANO',
  'TITULO DE LICENCIADO EN BROMATOLOGIA Y NUTRICION HUMANA',
  'TITULO DE LICENCIADA EN ENFERMERIA',
  'FINES DE INVESTIGACION',
] as const

export function normalizeAlnum(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}

export const protocolFormSchema = z
  .object({
    numeroExpediente: z
      .string()
      .trim()
      .min(1, 'Ingresa el número de expediente.')
      .regex(NUMERO_EXPEDIENTE_PATTERN, 'Usa el formato número/año, p. ej. 542/2026 (año de 4 dígitos que empieza en 20).'),
    fechaRecepcion: z.string().min(1, 'Selecciona la fecha de recepción.'),
    titulo: z
      .string()
      .trim()
      .min(1, 'Ingresa el título del proyecto.')
      .max(500, 'Máximo 500 caracteres.'),
    lugarEjecucion: z
      .string()
      .trim()
      .min(1, 'Ingresa el lugar de ejecución.')
      .max(255, 'Máximo 255 caracteres.'),
    esInstitucional: z.boolean(),

    investigadorPrincipalId: z.string().min(1, 'Selecciona un investigador principal.'),
    coinvestigadorIds: z.array(z.string()),
    asesorIds: z.array(z.string()),
    lineaHrlId: z.string().min(1, 'Selecciona una línea de investigación HRL.'),
    lineaMeta2030Id: z.string().min(1, 'Selecciona una línea Meta 2030.'),

    institucionId: z.string(),
    facultadId: z.string(),
    destinoIds: z.array(z.string()),
    disenoEstudio: z
      .string()
      .trim()
      .min(1, 'El diseño de estudio es requerido')
      .max(500, 'Máximo 500 caracteres'),
    modalidadId: z.string().min(1, 'Selecciona una modalidad.'),
    propositoRevision: z
      .string()
      .trim()
      .min(1, 'Ingresa el propósito de revisión.')
      .max(255, 'Máximo 255 caracteres.'),

    esEnmienda: z.boolean(),
    protocoloOriginalId: z.string(),
    esConvenio: z.boolean(),
    convenioId: z.string(),
    pagoRevision: z.number().optional(),
    tipoComprobante: z.string(),
    comprobanteRevision: z.string(),

    usaHistoriaClinica: z.boolean(),
    requiereRevisionHc: z.boolean(),
    montoHc: z.number().optional(),
    tipoComprobanteHc: z.string(),
    nroComprobanteHc: z.string(),

    certificadoBuenasPracticas: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (values.esEnmienda && !values.protocoloOriginalId) {
      ctx.addIssue({
        code: 'custom',
        path: ['protocoloOriginalId'],
        message: 'Selecciona el protocolo original.',
      })
    }

    if (!values.esInstitucional && normalizeAlnum(values.lugarEjecucion).includes('hospitalregional')) {
      ctx.addIssue({
        code: 'custom',
        path: ['lugarEjecucion'],
        message: 'No puede ser el Hospital Regional (ni variantes) si el protocolo no es institucional.',
      })
    }

    if (!values.esInstitucional && values.destinoIds.length > 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['destinoIds'],
        message: 'Los memorandos/destinos solo aplican a protocolos institucionales.',
      })
    }

    if (values.coinvestigadorIds.includes(values.investigadorPrincipalId)) {
      ctx.addIssue({
        code: 'custom',
        path: ['coinvestigadorIds'],
        message: 'Ya es el investigador principal, no puede repetirse como coinvestigador.',
      })
    }

    if (values.asesorIds.includes(values.investigadorPrincipalId)) {
      ctx.addIssue({
        code: 'custom',
        path: ['asesorIds'],
        message: 'Ya es el investigador principal, no puede repetirse como asesor.',
      })
    }

    const overlap = values.coinvestigadorIds.filter((id) => values.asesorIds.includes(id))
    if (overlap.length > 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['asesorIds'],
        message: 'Un coinvestigador no puede figurar simultáneamente como asesor.',
      })
    }

    if (values.esConvenio && !values.convenioId) {
      ctx.addIssue({ code: 'custom', path: ['convenioId'], message: 'Selecciona el convenio.' })
    }

    // Sin enmienda ni convenio hay pago de revisión: el monto lo fija la modalidad y el comprobante es obligatorio.
    if (!values.esEnmienda && !values.esConvenio) {
      if (values.pagoRevision === undefined || Number.isNaN(values.pagoRevision)) {
        ctx.addIssue({ code: 'custom', path: ['pagoRevision'], message: 'Selecciona la modalidad para establecer el pago.' })
      }
      if (!values.tipoComprobante) {
        ctx.addIssue({ code: 'custom', path: ['tipoComprobante'], message: 'Selecciona boleta o factura.' })
      }
      if (!values.comprobanteRevision.trim()) {
        ctx.addIssue({ code: 'custom', path: ['comprobanteRevision'], message: 'Ingresa el N° de comprobante.' })
      } else if (values.tipoComprobante) {
        const message = comprobanteError(values.tipoComprobante, values.comprobanteRevision)
        if (message) ctx.addIssue({ code: 'custom', path: ['comprobanteRevision'], message })
      }
    }

    if (values.usaHistoriaClinica && values.requiereRevisionHc) {
      if (values.montoHc === undefined || Number.isNaN(values.montoHc) || values.montoHc <= 0) {
        ctx.addIssue({ code: 'custom', path: ['montoHc'], message: 'Ingresa el monto de revisión de HC.' })
      }
      if (!values.tipoComprobanteHc || values.tipoComprobanteHc.trim() === '') {
        ctx.addIssue({ code: 'custom', path: ['tipoComprobanteHc'], message: 'Selecciona el tipo de comprobante.' })
      }
      if (!values.nroComprobanteHc || values.nroComprobanteHc.trim() === '') {
        ctx.addIssue({ code: 'custom', path: ['nroComprobanteHc'], message: 'Ingresa el N° de comprobante.' })
      } else if (values.tipoComprobanteHc) {
        const message = comprobanteError(values.tipoComprobanteHc, values.nroComprobanteHc)
        if (message) ctx.addIssue({ code: 'custom', path: ['nroComprobanteHc'], message })
      }
    }
  })

export type ProtocolFormValues = z.infer<typeof protocolFormSchema>

export const protocolStepFields: Record<string, (keyof ProtocolFormValues)[]> = {
  tipo: ['esEnmienda', 'protocoloOriginalId'],
  expediente: [
    'numeroExpediente',
    'fechaRecepcion',
    'titulo',
    'lugarEjecucion',
    'esInstitucional',
    'destinoIds',
    'disenoEstudio',
  ],
  equipo: ['investigadorPrincipalId', 'coinvestigadorIds', 'asesorIds', 'lineaHrlId', 'lineaMeta2030Id'],
  institucionPago: [
    'institucionId',
    'facultadId',
    'modalidadId',
    'propositoRevision',
    'esConvenio',
    'convenioId',
    'pagoRevision',
    'tipoComprobante',
    'comprobanteRevision',
  ],
  historiaClinica: ['usaHistoriaClinica', 'requiereRevisionHc', 'montoHc', 'tipoComprobanteHc', 'nroComprobanteHc', 'certificadoBuenasPracticas'],
  resumen: [],
}

export const protocolFormDefaultValues: ProtocolFormValues = {
  numeroExpediente: '',
  fechaRecepcion: new Date().toISOString().slice(0, 10),
  titulo: '',
  lugarEjecucion: 'HOSPITAL REGIONAL DE LORETO',
  esInstitucional: true,

  investigadorPrincipalId: '',
  coinvestigadorIds: [],
  asesorIds: [],
  lineaHrlId: '',
  lineaMeta2030Id: '',

  institucionId: '',
  facultadId: '',
  destinoIds: [],
  disenoEstudio: '',
  modalidadId: '',

  propositoRevision: '',

  esEnmienda: false,
  protocoloOriginalId: '',
  esConvenio: false,
  convenioId: '',
  pagoRevision: undefined,
  tipoComprobante: '',
  comprobanteRevision: '',

  usaHistoriaClinica: false,
  requiereRevisionHc: false,
  montoHc: HC_REVIEW_FEE,
  tipoComprobanteHc: '',
  nroComprobanteHc: '',

  certificadoBuenasPracticas: false,
}

/**
 * Precarga el formulario con los datos de un protocolo FINALIZED para registrar una enmienda.
 * El N° de expediente queda vacío (lo asigna la OADI al recibir la enmienda) y las fechas son de hoy.
 */
export function protocolToAmendmentFormValues(protocol: Protocol): ProtocolFormValues {
  const today = new Date().toISOString().slice(0, 10)
  return {
    numeroExpediente: '',
    fechaRecepcion: today,
    titulo: protocol.titulo,
    lugarEjecucion: protocol.lugarEjecucion,
    esInstitucional: protocol.esInstitucional,

    investigadorPrincipalId: protocol.investigadorPrincipal.id,
    coinvestigadorIds: protocol.coinvestigadores.map((researcher) => researcher.id),
    asesorIds: protocol.asesores.map((researcher) => researcher.id),
    lineaHrlId: protocol.lineaHrl.id,
    lineaMeta2030Id: protocol.lineaMeta2030.id,

    institucionId: protocol.institucion?.id ?? '',
    facultadId: protocol.facultad?.id ?? '',
    destinoIds: protocol.destinos.map((destination) => destination.id),
    disenoEstudio: protocol.disenoEstudio,
    modalidadId: protocol.modalidad.id,

    propositoRevision: protocol.propositoRevision ?? '',

    esEnmienda: true,
    protocoloOriginalId: protocol.id,
    esConvenio: Boolean(protocol.convenio),
    convenioId: protocol.convenio?.id ?? '',
    // La enmienda está exonerada del pago de revisión: no se arrastra el pago del original.
    pagoRevision: undefined,
    tipoComprobante: '',
    comprobanteRevision: '',

    usaHistoriaClinica: protocol.usaHistoriaClinica,
    requiereRevisionHc: protocol.requiereRevisionHc,
    montoHc: HC_REVIEW_FEE,
    tipoComprobanteHc: protocol.tipoComprobanteHc ?? '',
    nroComprobanteHc: protocol.nroComprobanteHc ?? '',

    certificadoBuenasPracticas: protocol.certificadoBuenasPracticas,
  }
}
