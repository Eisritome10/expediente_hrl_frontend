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
    replaceDocuments: 'Debes reemplazar:',
    addDocuments: 'Debes agregar:',
    general: 'Responde a la observación con una descripción',
  }
}

export interface ObservationDocuments {
  replaceDocuments: readonly { name: string; version: number; superseded?: boolean }[]
  addDocuments: readonly string[]
}

/** Una instrucción por documento, sin exponer los campos editables internos. */
export function observationChangeLines(documents: ObservationDocuments, audience: ObservationAudience = 'researcher') {
  const labels = observationChangeLabels(audience)
  const lines = [
    ...documents.replaceDocuments.map((document) => ({
      kind: 'replace' as const,
      text: `${labels.replaceDocuments} ${document.name} (v${document.version})`,
      superseded: document.superseded ?? false,
    })),
    ...documents.addDocuments.map((name) => ({ kind: 'add' as const, text: `${labels.addDocuments} ${name}`, superseded: false })),
  ]
  return lines.length ? lines : [{ kind: 'general' as const, text: labels.general, superseded: false }]
}
