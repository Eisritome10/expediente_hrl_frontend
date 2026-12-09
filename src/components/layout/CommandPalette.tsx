import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Dialog, Icon, Stack, cx } from '@hrl/core-ui'
import { useNavigate } from 'react-router-dom'
import { SharedDialogBody } from '@/components/shared/SharedDialogBody'
import { useInstitutionsList } from '@/hooks/useInstitutions'
import { useProtocolsList } from '@/features/protocolos/hooks/useProtocols'
import { useAuth } from '@/hooks/useAuth'
import { NAV_DESTINATIONS, NAV_GROUPS, NAV_HOME, type NavIcon } from '@/lib/navigation'

// El header y la paleta comparten el mismo atajo visible.
// oxlint-disable-next-line react/only-export-components
export const searchShortcut = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ + K' : 'Ctrl + K'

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
  return open ? (
    <Dialog
      title="Buscar en el sistema"
      subtitle="Protocolos, instituciones o secciones"
      onClose={onClose}
      maxWidth="36rem"
      footer={
        <div data-slot="search-help" className="ex-command-help">
          <span className="ex-command-help__item">
            <kbd className="ex-command-kbd">↑ ↓</kbd>
            Moverte
          </span>
          <span className="ex-command-help__item">
            <kbd className="ex-command-kbd">Enter</kbd>
            Abrir
          </span>
          <span className="ex-command-help__item">
            <kbd className="ex-command-kbd">Esc</kbd>
            Cerrar
          </span>
        </div>
      }
    >
      <SharedDialogBody onClose={onClose}>
        <PaletteBody onClose={onClose} />
      </SharedDialogBody>
    </Dialog>
  ) : null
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
          icon: 'sh-door',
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

  const listId = useId()
  const listRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' })
  }, [selectedValue])

  return (
    <Stack gap={3} className="ex-command">
      <div className="hrl-field__wrap ex-command-search">
        <Icon name="sh-search" size={17} className="ex-command-search__icon" />
        {/* hrl-nativo: Input no reenvía los atributos ARIA de combobox ni data-form-autofocus. */}
        <input type="text" role="combobox" data-form-autofocus aria-expanded={true}
          aria-controls={listId} aria-activedescendant={selectedValue ? `${listId}-${selectedValue}` : undefined}
          aria-autocomplete="list" aria-label="Buscar protocolos, instituciones o secciones"
          className="hrl-field__input ex-command-input" value={query}
          onChange={(event) => { setQuery(event.target.value); setSelectedId(null) }}
          placeholder="Expediente, título, nombre o sección"
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return
            const index = items.findIndex((item) => item.id === selectedValue)
            let next = index
            if (event.key === 'ArrowDown') next = Math.min(items.length - 1, index + 1)
            else if (event.key === 'ArrowUp') next = Math.max(0, index - 1)
            else if (event.key === 'Home') next = 0
            else if (event.key === 'End') next = items.length - 1
            else if (event.key === 'Enter') {
              event.preventDefault()
              if (items[index]) go(items[index])
              return
            } else return
            event.preventDefault()
            setSelectedId(items[next]?.id ?? null)
          }} />
        {query ? (
          <button
            type="button"
            className="ex-command-clear"
            aria-label="Limpiar búsqueda"
            onClick={() => { setQuery(''); setSelectedId(null) }}
          >
            <Icon name="sh-close" size={14} />
          </button>
        ) : (
          <kbd aria-hidden="true" className="ex-command-kbd ex-command-shortcut">{searchShortcut}</kbd>
        )}
      </div>
      {/* hrl-nativo: lista compuesta con selección por id y foco retenido en el combobox. */}
      {items.length > 0 && (
        <div ref={listRef} id={listId} role="listbox" aria-label="Resultados" aria-busy={loading} className="ex-command-list">
          {groups.map((group) => (
            <div key={group.title} role="group" aria-label={group.title} className="ex-command-group">
              <p className="ex-command-heading">{group.title}</p>
              {group.entries.map(({ item }) => (
                <div key={item.id} id={`${listId}-${item.id}`} role="option" aria-selected={selectedValue === item.id}
                  className="ex-command-option" onMouseMove={() => setSelectedId(item.id)}
                  onMouseDown={(event) => event.preventDefault()} onClick={() => go(item)}>
                  <span className="ex-command-option__icon" aria-hidden="true">
                    <Icon name={item.icon} size={17} />
                  </span>
                  <div className="ex-command-result" data-slot="result-text">
                    <span data-slot="result-label" className={cx('ex-command-label', item.group === 'Protocolos' && 'ex-command-label--tabular')}>{item.label}</span>
                    {item.hint && <span data-slot="result-hint" className="ex-command-hint">{item.hint}</span>}
                  </div>
                  <kbd aria-hidden="true" className="ex-command-kbd ex-command-enter">Enter</kbd>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      <div data-slot="search-status" aria-live="polite" className="ex-command-status">
        {items.length === 0 && !loading && <p data-slot="search-empty">Sin resultados para «{query.trim()}». Prueba con el número de expediente o parte del nombre.</p>}
        {loading && <p data-slot="search-loading">Buscando en protocolos e instituciones...</p>}
      </div>
      {searching && items.length > 0 && (
        <p className="ex-command-scope">Se muestran los primeros resultados de cada grupo.</p>
      )}
    </Stack>
  )
}
