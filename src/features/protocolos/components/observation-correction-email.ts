import { CIEI_CONTACT_EMAIL } from '../../../lib/contact.ts'
import type { ObservationDocuments } from './observation-change-labels.ts'

/** Plantilla de correo lista para mostrar, copiar o abrir en el cliente. */
export interface EmailTemplate {
  title: string
  to: string
  subject: string
  bodyLines: string[]
  attachments: string
  plainText: string
  mailto: string
}

const EXPEDIENT_PLACEHOLDER = 'El número de expediente de tu protocolo'

function buildTemplate(title: string, subject: string, bodyLines: string[], attachments: string): EmailTemplate {
  const body = bodyLines.join('\n')
  return {
    title,
    to: CIEI_CONTACT_EMAIL,
    subject,
    bodyLines,
    attachments,
    plainText: `${subject}\n\n${body}`,
    mailto: `mailto:${CIEI_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
  }
}

/** Estructura informativa del correo; el investigador redacta su corrección. */
export function observationCorrectionEmail(expedientNumber: string | undefined, documents: ObservationDocuments) {
  const attachments = [
    ...documents.replaceDocuments.map((document) => `${document.name} (corrección de v${document.version})`),
    ...documents.addDocuments,
  ]
  const expedient = expedientNumber?.trim() || EXPEDIENT_PLACEHOLDER
  const hasDocuments = attachments.length > 0
  const templateAttachments = hasDocuments
    ? `Los documentos de corrección solicitados: ${attachments.join('; ')}.`
    : 'Ninguno: responde con una descripción'
  const commonLines = [`Expediente: ${expedient}`, 'Observación: la observación indicada']
  const signature = 'Nombre completo del investigador principal'
  return {
    to: CIEI_CONTACT_EMAIL,
    subject: expedient,
    body: 'La descripción de la corrección.',
    attachments: attachments.length ? `Los documentos de corrección solicitados: ${attachments.join('; ')}.` : 'No se solicitaron documentos; responde con una descripción de la corrección.',
    help: `Envía el correo a ${CIEI_CONTACT_EMAIL}. Usa como asunto el número de expediente de tu protocolo (${expedient}). En el cuerpo, describe cómo corregiste la observación. Adjunta los documentos que se piden reemplazar o agregar, si corresponde. El personal registrará la subsanación en el sistema. También puedes hacerlo en línea con el botón «Subsanar».`,
    templates: {
      correction: buildTemplate(
        'Subsanación con documentos',
        `${expedient} – Subsanación`,
        [...commonLines, 'Detalle de la corrección:', '[Describe aquí cómo corregiste la observación.]', signature],
        templateAttachments,
      ),
    },
  }
}
