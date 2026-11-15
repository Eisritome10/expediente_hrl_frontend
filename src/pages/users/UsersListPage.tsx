import { useMemo, useRef, useState } from 'react'
import { Alert, Badge, Button, EmptyState, FilterBar, Icon, IconButton, Input, PageActions, Stack, Tooltip, type Column } from '@hrl/core-ui'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ListTableCard } from '@/components/shared/ListTableCard'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useDeleteUser, useUsersList } from '@/hooks/useUsers'
import { useSlashFocus } from '@/hooks/useSlashFocus'
import { UserFormDialog } from '@/pages/users/UserFormDialog'
import { LinkResearcherDialog } from '@/pages/users/LinkResearcherDialog'
import { FILTERABLE_USER_ROLES, USER_ROLE_LABELS } from '@/pages/users/user-roles'
import { matchesUserSearch } from '@/pages/users/user-search'
import type { UserRole } from '@/types/auth'
import type { User } from '@/types/entities'

const PAGE_SIZE = 6
const SEARCH_FETCH_LIMIT = 100

export function UsersListPage() {
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashFocus(searchRef)
  const [page, setPage] = useState(1)
  const [searchPage, setSearchPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [selectedRole, setSelectedRole] = useState<UserRole | ''>('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [deletingUser, setDeletingUser] = useState<User | null>(null)
  const [linkingUser, setLinkingUser] = useState<User | null>(null)

  const searchTerm = useDebouncedValue(searchInput, 300)
  const isSearching = searchTerm.trim().length > 0

  const handleSearchChange = (value: string) => {
    setSearchInput(value)
    setSearchPage(1)
  }

  const handleRoleChange = (role: UserRole | '') => {
    setSelectedRole(role)
    setPage(1)
    setSearchPage(1)
  }

  const { data, isPending, isError } = useUsersList(
    isSearching
      ? { page: 1, limit: SEARCH_FETCH_LIMIT, role: selectedRole || undefined }
      : { page, limit: PAGE_SIZE, role: selectedRole || undefined },
  )
  const deleteUser = useDeleteUser()

  const filteredUsers = useMemo(
    () => (isSearching && data ? data.data.filter((user) => matchesUserSearch(user, searchTerm)) : null),
    [isSearching, data, searchTerm],
  )

  const visibleUsers = isSearching
    ? (filteredUsers ?? []).slice((searchPage - 1) * PAGE_SIZE, searchPage * PAGE_SIZE)
    : (data?.data ?? [])

  const paginationMeta = isSearching
    ? { page: searchPage, limit: PAGE_SIZE, total: filteredUsers?.length ?? 0 }
    : data?.meta

  const openCreateDialog = () => {
    setEditingUser(null)
    setFormOpen(true)
  }

  const openEditDialog = (user: User) => {
    setEditingUser(user)
    setFormOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingUser) return
    await deleteUser.mutateAsync(deletingUser.id)
    setDeletingUser(null)
  }

  const columns: Column<User>[] = [
    { key: 'username', label: 'Usuario', render: (user) => <span className="ex-user-username">{user.username}</span> },
    { key: 'fullName', label: 'Nombre completo' },
    { key: 'role', label: 'Rol', render: (user) => (
      <Stack align="start" gap={1}>
        {user.role && <Badge tone={user.role === 'OADI_ADMIN' ? 'info' : 'none'} label={USER_ROLE_LABELS[user.role]} />}
        {(user.personId || user.researcherId) && <Badge tone="none" label="Investigador" />}
        {!user.role && !(user.personId || user.researcherId) && <Badge tone="none" label="Sin rol" />}
      </Stack>
    ) },
    { key: 'status', label: 'Estado', render: (user) => (
      <Badge tone={user.status === 'ACTIVE' ? 'ok' : 'crit'} label={user.status === 'ACTIVE' ? 'Activo' : 'Inactivo'} />
    ) },
    { key: 'actions', label: 'Acciones', align: 'right', render: (user) => (
      <Stack direction="row" justify="end" gap={2}>
        {!(user.personId || user.researcherId) && (
          <Tooltip title="Vincular como investigador" focusable={false}>
            {/* // GAP-ICON: UserPlusIcon -> sh-people */}
            <IconButton icon="sh-people" onClick={() => setLinkingUser(user)} aria-label={`Vincular ${user.username} como investigador`} />
          </Tooltip>
        )}
        <Tooltip title="Editar usuario" focusable={false}>
          <IconButton icon="sh-pencil" onClick={() => openEditDialog(user)} aria-label={`Editar ${user.username}`} />
        </Tooltip>
        <Tooltip title="Eliminar usuario" focusable={false}>
          <IconButton icon="sh-trash" className="ex-catalog-delete" onClick={() => setDeletingUser(user)} aria-label={`Eliminar ${user.username}`} />
        </Tooltip>
      </Stack>
    ) },
  ]

  return (
    <Stack gap={5}>
      <PageActions>
        <Button onClick={openCreateDialog} icon="sh-plus">Nuevo usuario</Button>
      </PageActions>

      <FilterBar columns={1}>
        <Stack direction="row" wrap align="center" gap={3}>
          {/* hrl-nativo: puente de ref para conservar el atajo /; Input del kit no expone ref. */}
          <div className="ex-user-search" ref={(element) => { searchRef.current = element?.querySelector('input') ?? null }}>
            <Input label="Buscar usuario" labelHidden searchIcon value={searchInput}
              onChange={(event) => handleSearchChange(event.target.value)} placeholder="Buscar por usuario, nombre o correo..." />
          </div>
          <Stack direction="row" align="center" gap={2}>
            {/* // GAP-ICON: FunnelIcon -> sh-search */}
            <Icon name="sh-search" size={16} className="ex-institution-filter-icon" />
            <Input kind="select" label="Filtrar por rol" labelHidden value={selectedRole}
              onChange={(event) => handleRoleChange(event.target.value as UserRole | '')}
              options={[{ value: '', label: 'Todos los roles' }, ...FILTERABLE_USER_ROLES.map((role) => ({
                value: role, label: USER_ROLE_LABELS[role],
              }))]} />
          </Stack>
        </Stack>
      </FilterBar>

      {isError ? (
        <Alert tone="error">No se pudo cargar la lista de usuarios. Verifica tu conexión e intenta nuevamente.</Alert>
      ) : (
        <ListTableCard title="Listado" columns={columns} rows={visibleUsers} rowKey={(user) => user.id}
          loading={isPending} loadingRows={PAGE_SIZE}
          empty={
            <EmptyState title={isSearching || selectedRole
              ? 'No se encontraron usuarios con los filtros aplicados.'
              : 'Aún no hay usuarios registrados.'}>
              {!isSearching && !selectedRole && (
                <Button tone="ghost" onClick={openCreateDialog} icon="sh-plus">Registrar el primero</Button>
              )}
            </EmptyState>
          }
          pagination={paginationMeta && { meta: paginationMeta, onPageChange: isSearching ? setSearchPage : setPage }} />
      )}

      {formOpen && <UserFormDialog open={formOpen} onClose={() => setFormOpen(false)} user={editingUser} />}
      {linkingUser && <LinkResearcherDialog open onClose={() => setLinkingUser(null)} user={linkingUser} />}

      <ConfirmDialog open={Boolean(deletingUser)} onClose={() => setDeletingUser(null)}
        onConfirm={confirmDelete} loading={deleteUser.isPending} title="Eliminar usuario"
        description={deletingUser && (
          <>
            ¿Seguro que deseas eliminar la cuenta <strong>{deletingUser.username}</strong>? Esta acción no se puede
            deshacer.
          </>
        )} />
    </Stack>
  )
}
