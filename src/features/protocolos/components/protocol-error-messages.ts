import { ApiError } from '@/types/common'
import { PROTOCOL_FILE_TOO_LARGE_MESSAGE } from '@/features/protocolos/components/protocol-file-rules'
import { correctionErrorMessage } from './correction-submission-files'

export const PROTOCOL_FILE_DOCUMENT_TYPE_REQUIRED_MESSAGE = 'El tipo de documento es obligatorio para los adjuntos.'

/** `true` cuando el backend rechazó la operación por falta de tipo de documento en un adjunto. */
export function isDocumentTypeRequiredError(error: unknown): boolean {
  return error instanceof ApiError && error.body?.code === 'PROTOCOL_FILE_DOCUMENT_TYPE_REQUIRED'
}

export function getProtocolErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 413 && !error.body?.code) return PROTOCOL_FILE_TOO_LARGE_MESSAGE
    switch (error.body?.code) {
      case 'REQUESTABLE_DOCUMENT_NOT_FOUND':
        return 'El documento solicitable ya no existe. Actualiza la lista e intenta nuevamente.'
      case 'REQUESTABLE_DOCUMENT_NAME_ALREADY_EXISTS':
        return 'Ya existe un documento solicitable registrado con ese nombre.'
      case 'REVIEW_DRAFT_FORBIDDEN':
        return 'Solo un miembro del comité correspondiente o un superadministrador puede gestionar este borrador de observación.'
      case 'REVIEW_DRAFT_REPORT_NOT_FOUND':
        return 'El borrador no tiene un informe adjunto. Vuelve a subirlo si deseas incluirlo.'
      case 'REVIEW_DRAFT_REPORT_MISSING':
        return 'El informe del borrador ya no está disponible. Vuelve a subirlo antes de enviar las observaciones.'
      case 'PROTOCOL_FILE_UPLOAD_FORBIDDEN':
        return 'Solo un administrador puede cargar documentos del protocolo.'
      case 'CORRECTION_ASSESSMENT_FORBIDDEN':
        return 'Solo un miembro del comité correspondiente o un superadministrador puede revisar subsanaciones.'
      case 'CORRECTION_REGISTRATION_FORBIDDEN':
        return 'Solo un administrador o un miembro del comité correspondiente puede registrar subsanaciones.'
      case 'CORRECTION_SUBMISSION_IN_REVIEW':
        return 'La observación tiene una subsanación en revisión.'
      case 'CORRECTION_ASSESSMENT_NOT_ALLOWED':
        return 'La etapa del comité no está observada.'
      case 'CORRECTION_SUBMISSION_ALREADY_REVIEWED':
        return 'Este intento ya fue revisado.'
      case 'CORRECTION_SUBMISSION_SUPERSEDED':
        return 'Debes revisar el último intento.'
      case 'STORAGE_UNAVAILABLE':
        return 'El almacenamiento de archivos no está disponible. Intenta nuevamente más tarde.'
      case 'PROTOCOL_FILE_NOT_FOUND':
        return 'No se encontró el archivo o el dictamen de este protocolo. Actualiza la página e intenta nuevamente.'
      case 'PROTOCOL_FILE_REQUIRED':
        return 'Selecciona un archivo para continuar.'
      case 'PROTOCOL_FILE_DOCUMENT_NAME_UNKNOWN':
        return 'El nombre del adjunto ya no está incluido en los documentos del protocolo. Actualiza la página.'
      case 'PROTOCOL_FILE_DOCUMENT_TYPE_REQUIRED':
        return PROTOCOL_FILE_DOCUMENT_TYPE_REQUIRED_MESSAGE
      case 'PROTOCOL_FILE_INVALID_TYPE':
        return 'El archivo debe ser JPG, PNG, WebP, PDF, DOCX o TXT UTF-8 y su contenido debe corresponder a su extensión.'
      case 'PROTOCOL_FILE_NAME_INVALID':
        return 'El nombre del archivo no es válido. Evita los caracteres / \\ < > : " | ? * y usa hasta 180 caracteres.'
      case 'PROTOCOL_FILE_IN_USE':
        return error.body.detail?.trim() || 'Este archivo forma parte del historial de revisión y no se puede eliminar.'
      case 'PROTOCOL_FILE_LIMIT_REACHED':
        return 'Se alcanzó el máximo de documentos adicionales del protocolo.'
      case 'PROTOCOL_FILE_LOCKED':
        return 'No se pueden reemplazar archivos de un protocolo finalizado.'
      case 'PROTOCOL_DRAFT_FILE_NOT_FOUND':
        return 'El archivo del borrador ya no existe. Vuelve a subirlo.'
      case 'PROTOCOL_DRAFT_QUOTA_EXCEEDED':
        return 'Superaste el espacio disponible para borradores. Quita archivos de borradores antiguos e intenta de nuevo.'
      case 'PROTOCOL_DRAFT_FILE_MISSING':
        return 'El archivo del borrador ya no estaba disponible. Súbelo de nuevo desde el detalle del protocolo.'
      case 'REVIEW_REPORT_NOT_ALLOWED':
        return 'Solo puedes adjuntar un informe a un dictamen observado con observaciones pendientes y sin subsanaciones relacionadas, antes de finalizar el protocolo.'
      case 'REVIEW_REPORT_FORBIDDEN':
        return 'Solo el autor del dictamen o un superadministrador puede adjuntar este informe.'
      case 'CORRECTION_SUBMISSION_NOT_ALLOWED':
        return 'Solo se pueden enviar o registrar subsanaciones cuando el protocolo está observado y se cuenta con los permisos correspondientes.'
      case 'CORRECTION_SUBMISSION_OBSERVATION_INVALID':
        return 'Selecciona observaciones pendientes de este protocolo y del comité actual, sin duplicados.'
      case 'CORRECTION_SUBMISSION_OBSERVATION_NOT_FOUND':
        return 'La observación no pertenece a esta subsanación.'
      case 'PROTOCOL_EXPEDIENT_NUMBER_ALREADY_EXISTS':
        return 'Ya existe un protocolo registrado con ese número de expediente.'
      case 'PROTOCOL_NOT_FOUND':
        return 'El protocolo ya no existe. Actualiza la lista e intenta nuevamente.'
      case 'PROTOCOL_NOT_OBSERVED':
        return 'Solo se puede corregir un protocolo que esté observado por el Comité de Investigación Científica (CIC) o el Comité de Ética en Investigación.'
      case 'PROTOCOL_NOT_EDITABLE':
        return 'No se puede editar un protocolo finalizado.'
      case 'PROTOCOL_ORIGINAL_NOT_AMENDABLE':
        return 'Solo se puede enmendar un protocolo finalizado.'
      case 'PROTOCOL_INVALID_REFERENCE':
        return 'Alguno de los datos seleccionados (investigador, institución, línea, modalidad o destino) ya no es válido. Vuelve a seleccionarlo.'
      case 'PROTOCOL_INVALID_RESEARCH_LINE':
        return 'La línea de investigación seleccionada no corresponde al tipo esperado.'
      case 'AGREEMENT_NOT_FOUND':
        return 'El convenio seleccionado no existe o fue dado de baja.'
      case 'REVIEW_TYPE_NOT_FOUND':
        return 'El tipo de revisión seleccionado no existe o fue dado de baja. Vuelve a seleccionarlo.'
      case 'PROTOCOL_RESEARCHER_DUPLICATE':
        return 'Un investigador no puede figurar en más de un rol dentro del mismo protocolo.'
      case 'PROTOCOL_CLINICAL_HISTORY_REVIEW_INCOMPLETE':
        return 'Completa el monto, tipo y número de comprobante de la revisión de historia clínica.'
      case 'PROTOCOL_EXECUTION_LOCATION_INCONSISTENT':
        return 'El lugar de ejecución no puede ser el Hospital Regional si el protocolo no es institucional.'
      case 'PROTOCOL_DESTINATIONS_NOT_APPLICABLE':
        return 'Los memos (destinos) no aplican si el protocolo no es institucional.'
      case 'PROTOCOL_FACULTY_REQUIRES_UNIVERSITY':
        return 'La facultad solo puede asociarse a una institución marcada como universidad.'
      case 'PROTOCOL_REVIEW_INVALID_REVIEWER':
        return 'El usuario revisor no existe o está inactivo. Vuelve a iniciar sesión e intenta nuevamente.'
      case 'PROTOCOL_REVIEW_PROTOCOL_ALREADY_FINALIZED':
        return 'El protocolo ya fue finalizado y no admite nuevos dictámenes.'
      case 'PROTOCOL_FACULTY_NOT_FROM_INSTITUTION':
        return 'La facultad seleccionada no pertenece a la universidad elegida. Vuelve a seleccionarla.'
      case 'PROTOCOL_RECEIPT_INVALID':
        return 'El comprobante no cumple el formato de SUNAT: boleta B001-00001234 o factura F001-00001234 (serie de 4 caracteres y correlativo de hasta 8 dígitos).'
      case 'PROTOCOL_ETHICS_CERTIFICATE_INCOMPLETE':
        return 'Si el protocolo cuenta con constancia ética, completa su N° o código y su fecha.'
      case 'PROTOCOL_REVIEW_OBSERVATIONS_REQUIRED':
        return 'Un dictamen observado necesita al menos una observación, y cada observación debe tener su tipo y su descripción.'
      case 'PROTOCOL_REVIEW_CIC_APPROVAL_REQUIRED':
        return 'El Comité de Ética (CIEI) solo puede dictaminar una vez que el Comité de Investigación Científica (CIC) haya emitido su aprobación.'
      case 'PROTOCOL_REVIEW_COMMITTEE_CLOSED':
        return 'El comité seleccionado ya ha emitido una aprobación definitiva para este protocolo.'
      case 'PROTOCOL_REVIEW_OBSERVATION_PENDING':
        return 'No se puede aprobar ni finalizar el protocolo mientras existan observaciones pendientes de corregir.'
      case 'PROTOCOL_REVIEW_FINALIZATION_INCOMPLETE':
        return 'Para registrar el dictamen, el CIEI debe establecer el nivel de riesgo y el tipo de revisión del protocolo.'
      case 'PROTOCOL_REVIEW_ETHICS_FIELDS_NOT_ALLOWED':
        return 'Guarda la evaluación ética antes de registrar el dictamen.'
      case 'PROTOCOL_REVIEW_CONCURRENT_UPDATE':
        return 'El estado del protocolo cambió recientemente. Actualiza la página e intenta nuevamente.'
      case 'PROTOCOL_REVIEW_INVALID_OUTCOME_FOR_COMMITTEE':
        return 'El resultado seleccionado no es válido para el comité seleccionado.'
      case 'RESEARCHER_ACCOUNT_NOT_LINKED':
        return 'Tu cuenta aún no está vinculada a un investigador. Comunícate con la oficina de investigación para que la vinculen.'
      case 'PROTOCOL_REVIEW_NOT_FOUND':
        return 'No se encontró el dictamen. Actualiza la página e intenta nuevamente.'
      case 'PROTOCOL_REVIEW_UPDATE_FORBIDDEN':
        return 'Solo un administrador o un miembro del comité autor del dictamen puede editarlo.'
      case 'PROTOCOL_REVIEW_NOT_EDITABLE':
        return 'El dictamen ya no se puede editar: solo se editan dictámenes observados con observaciones pendientes en protocolos no finalizados.'
      case 'PROTOCOL_REVIEW_UPDATE_EMPTY':
        return 'No hay cambios para guardar.'
      case 'PROTOCOL_REVIEW_OBSERVATION_INVALID':
        return 'Alguna observación ya no pertenece al dictamen. Actualiza la página e intenta nuevamente.'
      case 'PROTOCOL_REVIEW_OBSERVATION_EDITABLE_FIELDS_INVALID':
        return 'Alguno de los campos habilitados en las observaciones no es válido. Revisa la selección e intenta nuevamente.'
      case 'PROTOCOL_DIRECT_CORRECTION_FORBIDDEN':
        return 'Como investigador no puedes corregir los datos del protocolo directamente. Envía una subsanación con los campos que el comité habilitó.'
      case 'CORRECTION_SUBMISSION_INCOMPLETE':
        return correctionErrorMessage(error.body.code) as string
      case 'CORRECTION_SUBMISSION_ASSESSMENT_INCOMPLETE':
        return correctionErrorMessage(error.body.code) as string
      case 'CORRECTION_SUBMISSION_FILES_INVALID':
        return correctionErrorMessage(error.body.code) as string
      case 'CORRECTION_SUBMISSION_DOCUMENT_BUSY':
        return correctionErrorMessage(error.body.code) as string
      case 'CORRECTION_SUBMISSION_FILE_STALE':
        return correctionErrorMessage(error.body.code) as string
      case 'CORRECTION_SUBMISSION_FILES_PENDING':
        return correctionErrorMessage(error.body.code) as string
      case 'PROTOCOL_REVIEW_OBSERVATION_DOCUMENT_INVALID':
        return error.body.detail?.trim() || (correctionErrorMessage(error.body.code) as string)
      case 'CORRECTION_SUBMISSION_DATA_INVALID':
        return correctionErrorMessage(error.body.code) as string
      case 'CORRECTION_SUBMISSION_DATA_STALE':
        return correctionErrorMessage(error.body.code) as string
      case 'CORRECTION_DRAFT_FILE_NOT_FOUND':
        return correctionErrorMessage(error.body.code) as string
      case 'CORRECTION_DRAFT_FILE_MISSING':
        return correctionErrorMessage(error.body.code) as string
      default:
        return error.message || 'No se pudo completar la operación.'
    }
  }
  return 'No se pudo conectar con el servidor. Intenta nuevamente.'
}
