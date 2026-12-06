import { CIEI_CONTACT_EMAIL } from '../../../lib/contact.ts'
import type { ObservationDocuments } from './observation-change-labels.ts'

/** Estructura informativa del correo; el investigador redacta su corrección. */
export function observationCorrectionEmail(expedientNumber: string | undefined, documents: ObservationDocuments) {
  const attachments = [
    ...documents.replaceDocuments.map((document) => `${document.name} (corrección de v${document.version})`),
    ...documents.addDocuments,
  ]
  const subject = expedientNumber?.trim() || 'El número de expediente de tu protocolo'
  return {
    to: CIEI_CONTACT_EMAIL,
    subject,
    body: 'La descripción de la corrección.',
    attachments: attachments.length ? `Los documentos de corrección solicitados: ${attachments.join('; ')}.` : 'No se solicitaron documentos; responde con una descripción de la corrección.',
    help: `Envía el correo a ${CIEI_CONTACT_EMAIL}. Usa como asunto el número de expediente de tu protocolo (${subject}). En el cuerpo, describe cómo corregiste la observación. Adjunta los documentos que se piden reemplazar o agregar, si corresponde. El personal registrará la subsanación en el sistema. También puedes hacerlo en línea con el botón «Subsanar».`,
  }
}
