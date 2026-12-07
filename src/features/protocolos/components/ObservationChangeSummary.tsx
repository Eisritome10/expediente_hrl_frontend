import { Button, Icon, IconButton, Stack, cx } from '@hrl/core-ui'
import { useState } from 'react'
import { FormDialog } from '@/components/shared/FormDialog'
import type { MergeableObservation, MergedObservation } from './observation-merge'
import { observationChangeLabels, observationChangeLines, type ObservationAudience } from './observation-change-labels.ts'
import { observationCorrectionEmail } from './observation-correction-email.ts'

export function ObservationChangeSummary({ merged, className, showEmail = true, audience = 'researcher', expedientNumber }: {
  merged: Pick<MergedObservation<MergeableObservation>, 'mergedEditableFields' | 'replaceDocuments' | 'addDocuments'>
  audience?: ObservationAudience
  expedientNumber?: string
  showEmail?: boolean
  className?: string
}) {
  const [emailHelpOpen, setEmailHelpOpen] = useState(false)
  const labels = observationChangeLabels(audience)
  const lines = observationChangeLines(merged, audience)
  const email = observationCorrectionEmail(expedientNumber, merged)

  return <Stack gap={2} className={cx('ex-protocolo-observations__change-summary', className)}>
    <p className="ex-protocolo-observations__field-label">{labels.title}</p>
    <ul className="ex-protocolo-observations__change-list">
      {lines.map((line, index) => {
        const icon = line.kind === 'replace' ? 'sh-pencil' : line.kind === 'add' ? 'sh-plus' : 'sh-inbox'
        return <li key={index} className="ex-protocolo-observations__change-line">
          <Icon name={icon} className="ex-protocolo-observations__change-icon" />
          <span>{line.text}{line.superseded && <span className="ex-protocolo-observations__superseded">Reemplazado</span>}</span>
        </li>
      })}
    </ul>
    {audience === 'researcher' && showEmail && <Stack className="ex-protocolo-observations__email">
      <Stack className="ex-protocolo-observations__email-heading">
        <h5 className="ex-protocolo-observations__title">También puedes subsanar por correo</h5>
        <IconButton icon="sh-info" className="ex-protocolo-observations__icon-action" aria-label="Más información sobre subsanar por correo" onClick={() => setEmailHelpOpen(true)} />
        {emailHelpOpen && <FormDialog title="Cómo subsanar por correo" description={email.help} onClose={() => setEmailHelpOpen(false)}>
          <Button type="button" className="ex-protocolo-observations__close" onClick={() => setEmailHelpOpen(false)}>Cerrar</Button>
        </FormDialog>}
      </Stack>
      {/* hrl-nativo: enlace mailto con asunto que conserva el destino de correo. */}
      <p className="ex-protocolo-observations__email-instructions">Envía tu subsanación a <a className="ex-protocolo-observations__email-link" href={`mailto:${email.to}?subject=${encodeURIComponent(email.subject)}`}>{email.to}</a>.</p>
      <dl className="ex-protocolo-observations__fields">
        <div><dt className="ex-protocolo-observations__email-term">Asunto: </dt><dd className="ex-protocolo-observations__email-value">{email.subject}</dd></div>
        <div><dt className="ex-protocolo-observations__email-term">Cuerpo: </dt><dd className="ex-protocolo-observations__email-value">{email.body}</dd></div>
        <div><dt className="ex-protocolo-observations__email-term">Adjuntos: </dt><dd className="ex-protocolo-observations__email-value">{email.attachments}</dd></div>
      </dl>
    </Stack>}
  </Stack>
}
