const FILE_TOO_LARGE = 'El archivo supera el tamaño máximo permitido (20 MB).'

/**
 * Conserva mensajes desconocidos. Los prefijos de campo pasan a «campo: mensaje».
 * Sin detalle devuelve vacío para mantener el fallback del llamador, salvo 413.
 * Los códigos del catálogo de tipos tienen mensajes estables en español.
 */
export function translateApiDetail(status: number, detail: string | undefined, code?: string): string {
  switch (code) {
    case 'OBSERVATION_TYPE_COMMITTEE_FORBIDDEN':
      return 'Solo puedes gestionar tipos de observación si tienes acceso a todos sus comités.'
    case 'OBSERVATION_TYPE_NAME_ALREADY_EXISTS':
      return 'Ya existe un tipo de observación con ese nombre.'
    case 'OBSERVATION_TYPE_RESERVED_NAME':
      return 'El nombre «Otro» está reservado.'
    case 'OBSERVATION_TYPE_SHARED_IMMUTABLE':
      return 'El tipo «Otro» no se puede editar ni eliminar.'
    case 'OBSERVATION_TYPE_IN_USE':
      return 'No se puede eliminar el tipo porque está en uso.'
    case 'OBSERVATION_TYPE_NOT_FOUND':
      return 'El tipo de observación ya no existe. Actualiza la lista.'
  }
  const message = detail ?? ''
  const length = message.match(/^(?:(.*?)\s+)?must be (longer|shorter) than or equal to (\d+) characters\.?$/iu)
  if (length) {
    const translated = length[2].toLowerCase() === 'longer'
      ? `Debe tener al menos ${length[3]} caracteres.`
      : `Debe tener como máximo ${length[3]} caracteres.`
    if (status === 413) return FILE_TOO_LARGE
    return length[1] ? `${length[1]}: ${translated}` : translated
  }

  const rules: readonly [RegExp, string][] = [
    [/^(?:(.*?)\s+)?should not be empty\.?$/iu, 'Este campo es obligatorio.'],
    [/^(?:(.*?)\s+)?File too large\.?$/iu, FILE_TOO_LARGE],
    [/^(?:(.*?)\s+)?Too many files\.?$/iu, 'Se enviaron demasiados archivos.'],
    [/^(?:(.*?)\s+)?Unexpected field\.?$/iu, 'Archivo o campo no esperado.'],
  ]
  for (const [pattern, translated] of rules) {
    const match = message.match(pattern)
    if (match) {
      if (status === 413) return FILE_TOO_LARGE
      return match[1] ? `${match[1]}: ${translated}` : translated
    }
  }

  if (status === 413 && (!message.trim() || /^(?:Payload Too Large|Request Entity Too Large)\.?$/iu.test(message))) {
    return FILE_TOO_LARGE
  }
  return message
}
