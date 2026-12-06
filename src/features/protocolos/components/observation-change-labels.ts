export type ObservationAudience = 'researcher' | 'staff'

/** Rótulos de la tarjeta según quien lee la observación. */
export function observationChangeLabels(audience: ObservationAudience = 'researcher') {
  return audience === 'staff' ? {
    title: 'Cambios solicitados al investigador',
    fields: 'Campos habilitados:',
    replaceDocuments: 'Archivo a corregir:',
    addDocuments: 'Archivo nuevo solicitado:',
    general: 'Observación general: el investigador describe cómo la corrigió',
  } : {
    title: 'Qué debes cambiar',
    fields: 'Campos a completar:',
    replaceDocuments: 'Archivos a corregir:',
    addDocuments: 'Archivos a agregar:',
    general: 'Observación general: responde con el detalle de la corrección',
  }
}
