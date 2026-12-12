import { Button, Stack } from '@hrl/core-ui'
import { FormDialog } from '@/components/shared/FormDialog'
import { notify } from '@/lib/notify'
import type { EmailTemplate } from './observation-correction-email.ts'

async function copyTemplate(template: EmailTemplate) {
  try {
    await navigator.clipboard.writeText(template.plainText)
    notify.success('Plantilla copiada')
  } catch {
    notify.error('No se pudo copiar la plantilla. Selecciona el texto y cópialo manualmente.')
  }
}

function EmailTemplateSection({ template }: { template: EmailTemplate }) {
  return <section className="ex-protocolo-observations__email-template">
    <h4 className="ex-protocolo-observations__email-template-title">{template.title}</h4>
    <dl className="ex-protocolo-observations__email-template-fields">
      <div className="ex-protocolo-observations__email-template-row">
        <dt className="ex-protocolo-observations__email-term">Para</dt>
        <dd className="ex-protocolo-observations__email-value">{template.to}</dd>
      </div>
      <div className="ex-protocolo-observations__email-template-row">
        <dt className="ex-protocolo-observations__email-term">Asunto</dt>
        <dd className="ex-protocolo-observations__email-value">{template.subject}</dd>
      </div>
      <div className="ex-protocolo-observations__email-template-row">
        <dt className="ex-protocolo-observations__email-term">Cuerpo</dt>
        <dd className="ex-protocolo-observations__email-value">
          {template.bodyLines.map((line, index) => <span key={index} className="ex-protocolo-observations__email-line">{line}</span>)}
        </dd>
      </div>
      <div className="ex-protocolo-observations__email-template-row">
        <dt className="ex-protocolo-observations__email-term">Adjuntos</dt>
        <dd className="ex-protocolo-observations__email-value">{template.attachments}</dd>
      </div>
    </dl>
    <div className="ex-protocolo-observations__email-template-actions">
      <Button type="button" tone="ghost" className="ex-protocolo-observations__email-action" aria-label={`Copiar plantilla de ${template.title}`} onClick={() => void copyTemplate(template)}>Copiar plantilla</Button>
      {/* hrl-nativo: enlace mailto; el kit no tiene link */}
      <a className="ex-protocolo-observations__email-link" href={template.mailto}>Abrir en mi correo</a>
    </div>
  </section>
}

export function ObservationEmailHelpDialog({ templates, onClose }: {
  templates: { correction: EmailTemplate }
  onClose(): void
}) {
  return <FormDialog title="Cómo subsanar por correo" size="md" onClose={onClose}
    footer={<Stack direction="row" wrap align="center" justify="between" gap={2} className="ex-protocolo-observations__email-dialog-footer">
      <p className="ex-protocolo-observations__email-footer-note">También puedes hacerlo en línea con el botón «Subsanar»</p>
      <Button type="button" className="ex-protocolo-observations__close" onClick={onClose}>Cerrar</Button>
    </Stack>}>
    <Stack gap={3} className="ex-protocolo-observations__email-dialog">
      <p className="ex-protocolo-observations__email-intro">Envía un solo correo por observación. El personal lo registrará en el sistema por ti.</p>
      <EmailTemplateSection template={templates.correction} />
    </Stack>
  </FormDialog>
}
