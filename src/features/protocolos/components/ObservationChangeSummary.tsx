import { FilePenLine, FilePlus2, MessageSquare, CircleHelp } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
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
  const labels = observationChangeLabels(audience)
  const lines = observationChangeLines(merged, audience)
  const email = observationCorrectionEmail(expedientNumber, merged)

  return <div className={cn('grid min-w-0 gap-2', className)}>
    <p className="m-0 text-xs font-semibold text-muted-foreground">{labels.title}</p>
    <ul className="m-0 grid list-none gap-3 p-0 text-sm [overflow-wrap:anywhere]">
      {lines.map((line, index) => {
        const Icon = line.kind === 'replace' ? FilePenLine : line.kind === 'add' ? FilePlus2 : MessageSquare
        return <li key={index} className="flex min-w-0 items-start gap-2">
          <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{line.text}{line.superseded && <span className="ml-2 bg-muted px-1.5 text-xs font-medium">Reemplazado</span>}</span>
        </li>
      })}
    </ul>
    {audience === 'researcher' && showEmail && <div className="grid min-w-0 gap-2 pt-2 text-sm [overflow-wrap:anywhere]">
      <div className="flex items-center gap-2">
        <h5 className="font-semibold">También puedes subsanar por correo</h5>
        <Dialog>
          <DialogTrigger asChild><Button type="button" className="min-h-11 min-w-11 shrink-0" aria-label="Más información sobre subsanar por correo"><CircleHelp aria-hidden="true" /></Button></DialogTrigger>
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>Cómo subsanar por correo</DialogTitle>
              <DialogDescription className="text-sm leading-relaxed [overflow-wrap:anywhere]">{email.help}</DialogDescription>
            </DialogHeader>
            <DialogClose asChild><Button type="button" className="min-h-11 justify-self-end">Cerrar</Button></DialogClose>
          </DialogContent>
        </Dialog>
      </div>
      <p>Envía tu subsanación a <a className="inline-flex min-h-11 items-center font-medium underline focus-visible:outline-2 focus-visible:outline-ring" href={`mailto:${email.to}?subject=${encodeURIComponent(email.subject)}`}>{email.to}</a>.</p>
      <dl className="grid gap-2">
        <div><dt className="inline font-semibold">Asunto: </dt><dd className="inline">{email.subject}</dd></div>
        <div><dt className="inline font-semibold">Cuerpo: </dt><dd className="inline">{email.body}</dd></div>
        <div><dt className="inline font-semibold">Adjuntos: </dt><dd className="inline">{email.attachments}</dd></div>
      </dl>
    </div>}
  </div>
}
