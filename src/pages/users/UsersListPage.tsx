import { useMemo, useRef, useState } from 'react'
import { FunnelIcon, PencilSimpleIcon, PlusIcon, TrashIcon, UserPlusIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { Badge } from '@/components/ui/Badge'
import { Blobatar } from '@/components/ui/Blobatar'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { IconButton } from '@/components/ui/IconButton'
import { Select } from '@/components/ui/Input'
import { Pagination } from '@/components/ui/Pagination'
import { SearchInput } from '@/components/ui/SearchInput'
import { Table, TableBody, TableEmptyState, TableHead, TableRow, TableSkeletonRows, TableTd, TableTh } from '@/components/ui/Table'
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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-text">Usuarios</h1>
          <p className="text-sm text-text-muted">Cuentas de personal OADI e investigadores.</p>
        </div>
        <Button onClick={openCreateDialog}>
          <PlusIcon size={16} />
          Nuevo usuario
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput
          ref={searchRef}
          value={searchInput}
          onChange={(event) => handleSearchChange(event.target.value)}
          onClear={() => handleSearchChange('')}
          placeholder="Buscar por usuario, nombre o correo..."
          aria-label="Buscar usuario"
          className="flex-1"
        />

        <div className="flex items-center gap-2">
          <FunnelIcon size={16} className="text-text-muted" />
          <Select
            value={selectedRole}
            onChange={(e) => handleRoleChange(e.target.value as UserRole | '')}
            aria-label="Filtrar por rol"
            className="w-48 text-sm"
          >
            <option value="">Todos los roles</option>
            {FILTERABLE_USER_ROLES.map((role) => (
              <option key={role} value={role}>
                {USER_ROLE_LABELS[role]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {isError ? (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <WarningCircleIcon size={18} className="shrink-0" />
          No se pudo cargar la lista de usuarios. Verifica tu conexión e intenta nuevamente.
        </div>
      ) : (
        <>
          <Table>
            <TableHead>
              <TableTh aria-label="Avatar" className="w-14" />
              <TableTh>Usuario</TableTh>
              <TableTh>Nombre completo</TableTh>
              <TableTh>Rol</TableTh>
              <TableTh>Estado</TableTh>
              <TableTh className="text-right">Acciones</TableTh>
            </TableHead>
            <TableBody>
              {isPending ? (
                <TableSkeletonRows rows={PAGE_SIZE} columns={6} />
              ) : visibleUsers.length > 0 ? (
                visibleUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableTd className="w-14 max-md:justify-start!">
                      <Blobatar seed={user.id} size={32} />
                    </TableTd>
                    <TableTd className="tabular-nums text-xs">{user.username}</TableTd>
                    <TableTd>{user.fullName}</TableTd>
                    <TableTd>
                      <div className="flex flex-col items-start gap-1">
                        {user.role && (
                          <Badge tone={user.role === 'OADI_ADMIN' ? 'brand' : 'neutral'}>
                            {USER_ROLE_LABELS[user.role]}
                          </Badge>
                        )}
                        {(user.personId || user.researcherId) && (
                          <Badge tone="neutral">Investigador</Badge>
                        )}
                        {!user.role && !(user.personId || user.researcherId) && (
                          <Badge tone="neutral">Sin rol</Badge>
                        )}
                      </div>
                    </TableTd>
                    <TableTd>
                      {user.status === 'ACTIVE' ? (
                        <Badge tone="success">Activo</Badge>
                      ) : (
                        <Badge tone="danger">Inactivo</Badge>
                      )}
                    </TableTd>
                    <TableTd>
                      <div className="flex justify-end gap-1.5">
                        {!(user.personId || user.researcherId) && (
                          <IconButton
                            tooltip="Vincular como investigador"
                            onClick={() => setLinkingUser(user)}
                            aria-label={`Vincular ${user.username} como investigador`}
                          >
                            <UserPlusIcon size={16} />
                          </IconButton>
                        )}
                        <IconButton
                          tooltip="Editar usuario"
                          onClick={() => openEditDialog(user)}
                          aria-label={`Editar ${user.username}`}
                        >
                          <PencilSimpleIcon size={16} />
                        </IconButton>
                        <IconButton
                          tone="danger"
                          tooltip="Eliminar usuario"
                          onClick={() => setDeletingUser(user)}
                          aria-label={`Eliminar ${user.username}`}
                        >
                          <TrashIcon size={16} />
                        </IconButton>
                      </div>
                    </TableTd>
                  </TableRow>
                ))
              ) : isSearching || selectedRole ? (
                <TableEmptyState colSpan={6} message="No se encontraron usuarios con los filtros aplicados." />
              ) : (
                <TableEmptyState
                  colSpan={6}
                  message="Aún no hay usuarios registrados."
                  action={
                    <Button variant="secondary" onClick={openCreateDialog}>
                      <PlusIcon size={16} />
                      Registrar el primero
                    </Button>
                  }
                />
              )}
            </TableBody>
          </Table>

          {paginationMeta && paginationMeta.total > 0 && (
            <Pagination meta={paginationMeta} onPageChange={isSearching ? setSearchPage : setPage} />
          )}
        </>
      )}

      <UserFormDialog open={formOpen} onClose={() => setFormOpen(false)} user={editingUser} />

      <LinkResearcherDialog open={Boolean(linkingUser)} onClose={() => setLinkingUser(null)} user={linkingUser} />

      <ConfirmDialog
        open={Boolean(deletingUser)}
        onClose={() => setDeletingUser(null)}
        onConfirm={confirmDelete}
        loading={deleteUser.isPending}
        title="Eliminar usuario"
        description={
          deletingUser && (
            <>
              ¿Seguro que deseas eliminar la cuenta <strong>{deletingUser.username}</strong>? Esta acción no se puede
              deshacer.
            </>
          )
        }
      />
    </div>
  )
}
