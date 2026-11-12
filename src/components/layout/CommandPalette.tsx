import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowElbowDownLeftIcon,
  BuildingsIcon,
  ClipboardTextIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  UsersIcon,
} from '@phosphor-icons/react'
import { Dialog } from '@/components/ui/Dialog'
import {
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from '@/components/shadcn/command'
import { useInstitutionsList } from '@/hooks/useInstitutions'
import { useProtocolsList } from '@/hooks/useProtocols'
import { useResearchersList } from '@/hooks/useResearchers'
import { useAuth } from '@/hooks/useAuth'
import { NAV_DESTINATIONS, NAV_GROUPS, NAV_HOME, type NavIcon } from '@/lib/navigation'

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
    <Dialog open={open} onClose={onClose} title="Buscar en el sistema" className="max-w-xl">
      {open && <PaletteBody onClose={onClose} />}
    </Dialog>
  )
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  // Radix Dialog enfoca el primer control del diálogo (el botón de cerrar) después de montar el contenido:
  // el campo se enfoca en el siguiente cuadro para que se pueda escribir de inmediato.
  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [])

  // Los tres listados se piden al abrir la búsqueda y quedan en caché para las siguientes veces.
  const protocols = useProtocolsList({ page: 1, limit: SEARCH_LIMIT })
  const researchers = useResearchersList({ page: 1, limit: SEARCH_LIMIT })
  const institutions = useInstitutionsList({ page: 1, limit: SEARCH_LIMIT })

  const term = normalize(query)
  const searching = term.length >= MIN_CHARS
  const loading = searching && (protocols.isPending || researchers.isPending || institutions.isPending)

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
              icon: PlusIcon,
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
          icon: ClipboardTextIcon,
        }),
      )

    const researcherItems = (researchers.data?.data ?? [])
      .filter(
        (researcher) =>
          normalize(`${researcher.firstName} ${researcher.lastName}`).includes(term) || normalize(researcher.dni).includes(term),
      )
      .slice(0, MAX_PER_GROUP)
      .map(
        (researcher): PaletteItem => ({
          id: `researcher-${researcher.id}`,
          group: 'Investigadores',
          label: `${researcher.firstName} ${researcher.lastName}`,
          hint: `DNI ${researcher.dni}`,
          to: `/investigadores?q=${encodeURIComponent(researcher.dni)}`,
          icon: UsersIcon,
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
          icon: BuildingsIcon,
        }),
      )

    return [...protocolItems, ...researcherItems, ...institutionItems, ...quickActions, ...sectionItems]
  }, [term, searching, protocols.data, researchers.data, institutions.data, userRole])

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

  return (
    <Command shouldFilter={false} loop label="Buscar protocolos, investigadores, instituciones o secciones">
      <CommandInput
        ref={inputRef}
        icon={<MagnifyingGlassIcon size={18} />}
        aria-label="Buscar protocolos, investigadores, instituciones o secciones"
        value={query}
        onValueChange={setQuery}
        placeholder="Expediente, título, nombre, DNI o sección"
      />

      <CommandList
        label="Resultados"
        className="[&_[cmdk-list-sizer]]:flex [&_[cmdk-list-sizer]]:flex-col [&_[cmdk-list-sizer]]:gap-3"
      >
        {groups.map((group) => (
          <CommandGroup key={group.title} heading={group.title}>
            {group.entries.map(({ item }) => (
              <CommandItem key={item.id} value={item.id} onSelect={() => go(item)}>
                <item.icon
                  size={18}
                  className="shrink-0 text-text-muted group-data-[selected=true]:text-brand-700"
                  aria-hidden
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{item.label}</span>
                  {item.hint && <span className="block truncate text-xs text-text-muted">{item.hint}</span>}
                </span>
                <ArrowElbowDownLeftIcon
                  size={14}
                  className="hidden shrink-0 text-brand-700 group-data-[selected=true]:block"
                  aria-hidden
                />
              </CommandItem>
            ))}
          </CommandGroup>
        ))}

        {items.length === 0 && !loading && (
          <CommandEmpty>
            Sin resultados para «{query.trim()}». Prueba con el número de expediente, el DNI o parte del nombre.
          </CommandEmpty>
        )}
        {loading && (
          <div className="px-2.5 py-2 text-xs text-text-muted" aria-live="polite">
            Buscando en protocolos, investigadores e instituciones...
          </div>
        )}
      </CommandList>

      <p className="border-t border-border pt-3 text-xs text-text-muted">
        Usa las flechas para moverte, Enter para abrir y Esc para cerrar.
        {searching && ' Se muestran los primeros resultados de cada grupo.'}
      </p>
    </Command>
  )
}
