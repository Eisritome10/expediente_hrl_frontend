import { useId } from 'react'
import { FilePlus, MessageSquare, Pencil, RefreshCw } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { CorrectionDraftFile } from '@/types/entities'
import { COMMITTEE_COLOR_CLASSES } from '../committee-colors'
import { draftFileTitle, type DataChangeRow, type UncoveredTask } from '../correction-wizard-payload'
import { groupWizardObservations, wizardChangeSections, type ChangeSection, type WizardObservation } from '../correction-wizard-tasks'
import type { CorrectionKind } from '../correction-wizard-steps'
import { formatFileSize } from '../protocol-file-rules'

const TASK_ICONS: Record<ChangeSection['kind'], typeof Pencil> = {
  FIELDS: Pencil,
  REPLACE: RefreshCw,
  ADD: FilePlus,
  GENERAL: MessageSquare,
}

export function CorrectionSummaryStep({
  kind = 'CORRECTION',
  observations,
  detail,
  onDetailChange,
  detailMaxLength = 2000,
  dataRows,
  files,
  currentFiles,
  uncovered,
  staleFileIds = [],
  scope,
  canAccept,
  resolution,
  onResolutionChange,
  disabled = false,
}: {
  kind?: CorrectionKind
  observations: readonly WizardObservation[]
  detail: string
  onDetailChange: (value: string) => void
  detailMaxLength?: number
  dataRows: readonly DataChangeRow[]
  files: readonly CorrectionDraftFile[]
  currentFiles: readonly { id: string; documentName: string | null; version: number }[]
  uncovered: readonly UncoveredTask[]
  staleFileIds?: readonly string[]
  scope: 'staff' | 'researcher'
  canAccept: boolean
  resolution: 'IN_REVIEW' | 'ACCEPTED' | null
  onResolutionChange: (value: 'IN_REVIEW' | 'ACCEPTED') => void
  disabled?: boolean
}) {
  const baseId = useId()
  const detailId = `${baseId}-detail`
  const counterId = `${baseId}-counter`
  const inReviewId = `${baseId}-resolution-in-review`
  const acceptedId = `${baseId}-resolution-accepted`
  const tooLong = detail.trim().length > detailMaxLength
  const staleIds = new Set(staleFileIds)
  const orderedFiles = [...files].sort((a, b) => a.order - b.order)

  return <section aria-label="Resumen de la subsanación" className="grid min-w-0 gap-5">
    <div className="grid min-w-0 gap-2">
      <h2 className="m-0 font-semibold">1 observación</h2>
      <ul className="m-0 grid min-w-0 list-none gap-2 p-0">
        {groupWizardObservations(observations).map((observation) => <li key={observation.id} className="grid min-w-0 gap-2 border border-border bg-muted p-3">
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            <span className={cn(COMMITTEE_COLOR_CLASSES[observation.committee as keyof typeof COMMITTEE_COLOR_CLASSES] ?? '', 'px-2 py-1 font-mono text-xs')}>
              {observation.committee}
            </span>
            <span className="bg-background px-2 py-1 text-xs font-semibold">{observation.typeName ?? 'General'}</span>
          </span>
          <p className="m-0 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{observation.text}</p>
          {kind !== 'DISCHARGE' && <div className="grid min-w-0 gap-2">
            <p className="m-0 text-xs font-semibold">Qué vas a corregir</p>
            {wizardChangeSections(observation).map((section) => {
              const Icon = TASK_ICONS[section.kind]
              return <div key={section.kind} className="grid min-w-0 gap-1">
                <p className="m-0 text-xs font-semibold">{section.title}</p>
                <ul className="m-0 grid list-none gap-1 p-0">
                  {section.items.map((item, itemIndex) => <li key={`${section.kind}-${itemIndex}`} className="flex min-w-0 items-start gap-2 text-xs">
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{item}</span>
                  </li>)}
                </ul>
              </div>
            })}
          </div>}
        </li>)}
      </ul>
    </div>

    <div className="grid min-w-0 gap-2">
      <label htmlFor={detailId} className="font-semibold">{kind === 'DISCHARGE' ? 'Detalle del descargo' : 'Detalle de la corrección'}</label>
      <Textarea
        id={detailId}
        value={detail}
        onChange={(event) => onDetailChange(event.target.value)}
        maxLength={detailMaxLength}
        rows={5}
        required
        disabled={disabled}
        aria-describedby={counterId}
      />
      <p id={counterId} className="m-0 text-sm text-muted-foreground">{detail.length}/{detailMaxLength}</p>
      {detail.trim() === ''
        ? <p className="m-0 text-sm text-muted-foreground">{kind === 'DISCHARGE' ? 'Describe la respuesta del investigador.' : 'Describe qué corregiste.'}</p>
        : tooLong
          ? <p role="alert" className="m-0 text-sm text-danger-foreground">El detalle admite como máximo {detailMaxLength} caracteres.</p>
          : null}
    </div>

    {dataRows.length > 0 && <section aria-label="Datos modificados" className="grid min-w-0 gap-2">
      <h2 className="m-0 font-semibold">Datos modificados</h2>
      <ul className="m-0 grid min-w-0 list-none gap-2 p-0">
        {dataRows.map((row) => <li key={row.field} className="grid min-w-0 gap-1">
          <p className="m-0 text-sm font-semibold [overflow-wrap:anywhere]">{row.label}</p>
          <p className="m-0 text-sm text-muted-foreground [overflow-wrap:anywhere]">
            Antes: <span className="line-through">{row.before}</span>
          </p>
          <p className="m-0 text-sm [overflow-wrap:anywhere]">Después: {row.after}</p>
        </li>)}
      </ul>
    </section>}

    {kind !== 'DISCHARGE' && (['REPLACE', 'ADD'] as const).map((action) => <section key={action} aria-label={action === 'REPLACE' ? 'Documentos reemplazados' : 'Documentos agregados'} className="grid min-w-0 gap-2">
      <h2 className="font-semibold">{action === 'REPLACE' ? 'Documentos reemplazados' : 'Documentos agregados'}</h2>
      {orderedFiles.filter((file) => file.action === action).length === 0
        ? <p className="text-sm text-muted-foreground">Sin cambios.</p>
        : <ul className="grid min-w-0 list-none gap-2 p-0">
          {orderedFiles.filter((file) => file.action === action).map((file) => <li key={file.id} className="grid min-w-0 gap-1 bg-muted p-3">
            <span className="text-sm font-semibold [overflow-wrap:anywhere]">{draftFileTitle(file, currentFiles)}{action === 'REPLACE' ? ` → ${file.originalName}` : ''}</span>
            {action === 'ADD' && <span className="text-sm [overflow-wrap:anywhere]">{file.originalName}</span>}
            {staleIds.has(file.id) && <span className="text-sm text-danger-foreground">Documento no vigente</span>}
            <span className="text-xs text-muted-foreground">{formatFileSize(file.sizeBytes)}</span>
          </li>)}
        </ul>}
    </section>)}

    {uncovered.length > 0 && <Alert variant="default">
      <AlertDescription>
        <p className="m-0">Hay documentos pendientes de cubrir:</p>
        <ul className="m-0 grid list-none gap-1 p-0">
          {uncovered.map((task, index) => <li key={`${task.observationId}-${task.kind}-${index}`}>{task.label}</li>)}
        </ul>
      </AlertDescription>
    </Alert>}

    {scope === 'staff' && <fieldset className="grid min-w-0 gap-3" disabled={disabled}>
      <legend className="mb-1 text-sm font-semibold">Resultado del registro</legend>
      <RadioGroup
        value={resolution ?? 'IN_REVIEW'}
        onValueChange={(value) => {
          if (value === 'IN_REVIEW' || value === 'ACCEPTED') onResolutionChange(value)
        }}
        disabled={disabled}
      >
        <div className="flex min-w-0 items-center gap-3">
          <RadioGroupItem id={inReviewId} value="IN_REVIEW" />
          <label htmlFor={inReviewId} className="flex min-h-11 items-center">{kind === 'DISCHARGE' ? 'Pendiente de verificación' : 'Dejar en revisión'}</label>
        </div>
        {canAccept && <div className="flex min-w-0 items-center gap-3">
          <RadioGroupItem id={acceptedId} value="ACCEPTED" />
          <label htmlFor={acceptedId} className="flex min-h-11 items-center">{kind === 'DISCHARGE' ? 'Aceptada' : 'Marcar como corregida'}</label>
        </div>}
      </RadioGroup>
      {resolution === 'ACCEPTED' && canAccept && <>
        {dataRows.length > 0 && <p role="status" className="m-0 bg-muted p-4 text-sm">Los datos propuestos se aplicarán al protocolo al registrar.</p>}
        <p role="status" className="m-0 bg-muted p-4 text-sm">Se notificará por correo al investigador principal.</p>
      </>}
      {resolution === 'ACCEPTED' && !canAccept && <Alert variant="destructive">
        <AlertDescription>Ya no puedes marcar como corregida. Elige dejar en revisión para continuar.</AlertDescription>
      </Alert>}
    </fieldset>}
  </section>
}
