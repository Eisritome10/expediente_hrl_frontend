import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Dialog, Icon, Input, Stack } from '@hrl/core-ui'
import { useInstitutionsList } from '@/hooks/useInstitutions'
import { useProtocolsList } from '@/hooks/useProtocols'
import { useAuth } from '@/hooks/useAuth'
import { NAV_DESTINATIONS, NAV_GROUPS, NAV_HOME, type NavIcon } from '@/lib/navigation'

/** El listado se trae completo una vez y se filtra aquí; el backend todavía no tiene un buscador global. */
const SEARCH_LIMIT = 100
const MAX_PER_GROUP = 5
const MIN_CHARS = 2
// GAP-ICON: ArrowElbowDownLeftIcon -> sh-share
const ENTER_ICON: NavIcon = 'sh-share'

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
  return open ? (
    <Dialog onClose={onClose} title="Buscar en el sistema" maxWidth="calc(var(--space-6) * 18)">
      <PaletteBody onClose={onClose} />
    </Dialog>
  ) : null
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const searchRef = useRef<HTMLDivElement>(null)
  const listId = useId()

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
              icon: 'sh-plus',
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
          icon: 'sh-doc',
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
          // GAP-ICON: BuildingsIcon -> sh-home
          icon: 'sh-home',
        }),
      )

    return [...protocolItems, ...institutionItems, ...quickActions, ...sectionItems]
  }, [term, searching, protocols.data, institutions.data, userRole])

  const selectedItem = items.find((item) => item.id === selectedId) ?? items[0]
  const activeId = selectedItem ? `${listId}-${selectedItem.id}` : undefined

  useEffect(() => {
    // Input no propaga atributos ARIA ni ref: asociamos su control con la lista sin duplicarlo.
    const input = searchRef.current?.querySelector('input')
    if (!input) return
    input.setAttribute('role', 'combobox')
    input.setAttribute('aria-autocomplete', 'list')
    input.setAttribute('aria-expanded', 'true')
    input.setAttribute('aria-controls', listId)
    if (activeId) input.setAttribute('aria-activedescendant', activeId)
    else input.removeAttribute('aria-activedescendant')
    searchRef.current?.querySelector('[role="option"][aria-selected="true"]')
      ?.scrollIntoView({ block: 'nearest' })
  }, [listId, activeId])

  const go = (item: PaletteItem) => {
    onClose()
    navigate(item.to)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!(event.target instanceof HTMLInputElement) || event.nativeEvent.isComposing) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!items.length) return
      const index = items.findIndex((item) => item.id === selectedItem?.id)
      const nextIndex = (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
      setSelectedId(items[nextIndex].id)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (selectedItem) go(selectedItem)
    }
    // Esc continúa hasta window, donde el Dialog del kit anima y ejecuta el cierre.
  }

  // Los resultados se muestran agrupados, en el orden en que llegan.
  const groups = items.reduce<{ title: string; entries: { item: PaletteItem; index: number }[] }[]>((acc, item, index) => {
    const last = acc[acc.length - 1]
    if (last && last.title === item.group) last.entries.push({ item, index })
    else acc.push({ title: item.group, entries: [{ item, index }] })
    return acc
  }, [])

  return (
    // hrl-nativo: referencia al Input del kit y delegación del teclado; no admite estas props.
    <div ref={searchRef} onKeyDown={onKeyDown}>
      <Stack gap={3}>
        <Input
          autoFocus
          label="Buscar protocolos, instituciones o secciones"
          labelHidden
          searchIcon
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setSelectedId(null)
          }}
          placeholder="Expediente, título, nombre o sección"
        />

        {/* hrl-nativo: el kit no tiene listbox; grupos, opciones y textos conservan la semántica de resultados. */}
        <div id={listId} role="listbox" aria-label="Resultados" aria-busy={loading} className="ex-command-results">
          {groups.map((group) => (
            <div key={group.title} role="group" aria-label={group.title}>
              <div className="ex-command-heading" aria-hidden="true">{group.title}</div>
              {group.entries.map(({ item }) => (
                <div
                  key={item.id}
                  id={`${listId}-${item.id}`}
                  role="option"
                  aria-selected={item.id === selectedItem?.id}
                  className="ex-command-option"
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => setSelectedId(item.id)}
                  onClick={() => go(item)}
                >
                  <Icon name={item.icon} size={18} className="ex-command-icon" />
                  <span className="ex-command-text">
                    <span className="ex-command-label">{item.label}</span>
                    {item.hint && <span className="ex-command-hint">{item.hint}</span>}
                  </span>
                  <Icon name={ENTER_ICON} size={14} className="ex-command-enter" />
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* hrl-nativo: mensajes de estado e instrucciones de teclado específicos de la búsqueda. */}
        <div aria-live="polite" className="ex-command-status">
          {items.length === 0 && !loading && (
            <p>Sin resultados para «{query.trim()}». Prueba con el número de expediente o parte del nombre.</p>
          )}
          {loading && <p>Buscando en protocolos e instituciones...</p>}
        </div>
        {/* hrl-nativo: texto de ayuda sin equivalente tipográfico en el kit. */}
        <p className="ex-command-help">
          Usa las flechas para moverte, Enter para abrir y Esc para cerrar.
          {searching && ' Se muestran los primeros resultados de cada grupo.'}
        </p>
      </Stack>
    </div>
  )
}
