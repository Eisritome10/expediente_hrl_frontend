import { useMemo, useState } from 'react'
import { CornerDownLeft, Plus, FileText, Building2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Command, CommandInput, CommandList, CommandGroup, CommandItem } from '@/components/ui/command'
import { cn } from '@/lib/utils'
import { useInstitutionsList } from '@/hooks/useInstitutions'
import { useProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import { useAuth } from '@/hooks/useAuth'
import { NAV_DESTINATIONS, NAV_GROUPS, NAV_HOME, type NavIcon } from '@/lib/navigation'

// El header y la paleta comparten el mismo atajo visible.
// oxlint-disable-next-line react/only-export-components
export const searchShortcut = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'

/** El listado se trae completo una vez y se filtra aquí; el backend todavía no tiene un buscador global. */
const SEARCH_LIMIT = 100
const MAX_PER_GROUP = 5
const MIN_CHARS = 2

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

interface PaletteItem {
  id: string
  group: string
  label: string
  hint?: string
  to: string
  icon: NavIcon
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-xl" showCloseButton={false}>
        <DialogTitle className="sr-only">Buscar en el sistema</DialogTitle>
        <DialogDescription className="sr-only">Buscar protocolos, instituciones o secciones</DialogDescription>
        {open && <PaletteBody onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // Los dos listados se piden al abrir la búsqueda y quedan en caché para las siguientes veces.
  const protocols = useProtocolsList({ page: 1, limit: SEARCH_LIMIT })
  const institutions = useInstitutionsList({ page: 1, limit: SEARCH_LIMIT })

  const term = normalize(query)
  const searching = term.length >= MIN_CHARS
  const loading = searching && (protocols.isPending || institutions.isPending)

  const userRole = user?.role

  const items = useMemo<PaletteItem[]>(() => {
    const sectionItems = [NAV_HOME, ...NAV_DESTINATIONS]
      .filter((destination) => !destination.roles || (userRole && destination.roles.includes(userRole)))
      .filter(
        (destination) =>
          !term ||
          normalize(destination.label).includes(term) ||
          destination.keywords?.some((keyword) => normalize(keyword).includes(term)),
      )
      .map((destination): PaletteItem => {
        const group = NAV_GROUPS.find((item) => item.id === destination.group)
        return {
          id: `section-${destination.to}`,
          group: 'Secciones',
          label: destination.label,
          hint: group && group.id !== 'daily' ? group.title : undefined,
          to: destination.to,
          icon: destination.icon,
        }
      })

    const quickActions: PaletteItem[] =
      !term || normalize('registrar nuevo protocolo').includes(term)
        ? [
            {
              id: 'action-new-protocol',
              group: 'Acciones',
              label: 'Registrar nuevo protocolo',
              to: '/protocolos/nuevo',
              icon: Plus,
            },
          ]
        : []

    if (!searching) return [...quickActions, ...sectionItems]

    const protocolItems = (protocols.data?.data ?? [])
      .filter((protocol) => {
        const principal = `${protocol.principalInvestigator.firstName} ${protocol.principalInvestigator.lastName}`
        return (
          normalize(protocol.expedientNumber).includes(term) ||
          normalize(protocol.title).includes(term) ||
          normalize(principal).includes(term)
        )
      })
      .slice(0, MAX_PER_GROUP)
      .map(
        (protocol): PaletteItem => ({
          id: `protocol-${protocol.id}`,
          group: 'Protocolos',
          label: protocol.expedientNumber,
          hint: protocol.title,
          to: `/protocolos/${protocol.id}`,
          icon: FileText,
        }),
      )

    const institutionItems = (institutions.data?.data ?? [])
      .filter(
        (institution) =>
          normalize(institution.name).includes(term) || normalize(institution.abbreviation ?? '').includes(term),
      )
      .slice(0, MAX_PER_GROUP)
      .map(
        (institution): PaletteItem => ({
          id: `institution-${institution.id}`,
          group: 'Instituciones',
          label: institution.name,
          hint: institution.abbreviation ?? undefined,
          to: `/instituciones?q=${encodeURIComponent(institution.name)}`,
          icon: Building2,
        }),
      )

    return [...protocolItems, ...institutionItems, ...quickActions, ...sectionItems]
  }, [term, searching, protocols.data, institutions.data, userRole])

  const go = (item: PaletteItem) => {
    onClose()
    navigate(item.to)
  }

  // Los resultados se muestran agrupados, en el orden en que llegan.
  const groups = items.reduce<{ title: string; entries: { item: PaletteItem; index: number }[] }[]>((acc, item, index) => {
    const last = acc[acc.length - 1]
    if (last && last.title === item.group) last.entries.push({ item, index })
    else acc.push({ title: item.group, entries: [{ item, index }] })
    return acc
  }, [])
  const selectedValue = items.find((item) => item.id === selectedId)?.id ?? items[0]?.id ?? ''

  return (
    <Command shouldFilter={false} value={selectedValue} onValueChange={setSelectedId}>
      <CommandInput
        suffix={<kbd aria-hidden="true" className="shrink-0 font-mono text-2xs text-muted-foreground">{searchShortcut}</kbd>}
        autoFocus
        aria-label="Buscar protocolos, instituciones o secciones"
        value={query}
        onValueChange={(value) => { setQuery(value); setSelectedId(null) }}
        placeholder="Expediente, título, nombre o sección"
      />
      <CommandList label="Resultados" aria-busy={loading}>
        {groups.map((group) => (
          <CommandGroup key={group.title} heading={group.title}>
            {group.entries.map(({ item }) => (
              <CommandItem key={item.id} value={item.id} onSelect={() => go(item)}>
                <item.icon aria-hidden="true" />
                <span data-slot="result-text" className="flex min-w-0 flex-1 flex-col">
                  <span data-slot="result-label" className={cn('truncate', item.group === 'Protocolos' && 'font-mono tabular-nums')}>{item.label}</span>
                  {item.hint && <span data-slot="result-hint" className="truncate text-xs text-muted-foreground">{item.hint}</span>}
                </span>
                <CornerDownLeft aria-hidden="true" className="size-3.5 text-muted-foreground" />
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
      <div data-slot="search-status" aria-live="polite" className="px-3 text-xs text-muted-foreground">
        {items.length === 0 && !loading && <p data-slot="search-empty" className="py-3">Sin resultados para «{query.trim()}». Prueba con el número de expediente o parte del nombre.</p>}
        {loading && <p data-slot="search-loading" className="py-3">Buscando en protocolos e instituciones...</p>}
      </div>
      <p data-slot="search-help" className="p-3 text-xs text-muted-foreground">
        Usa las flechas para moverte, Intro para abrir y Escape para cerrar.
        {searching && ' Se muestran los primeros resultados de cada grupo.'}
      </p>
    </Command>
  )
}
