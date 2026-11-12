import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardTextIcon, DownloadSimpleIcon, LinkBreakIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'
import { Pagination } from '@/components/ui/Pagination'
import { Skeleton } from '@/components/ui/Skeleton'
import { Table, TableBody, TableHead, TableRow, TableSkeletonRows, TableTd, TableTh } from '@/components/ui/Table'
import { useDownloadMyCertificate } from '@/hooks/useDownloadMyCertificate'
import { useMyProtocolsList } from '@/hooks/useProtocols'
import { ApiError } from '@/types/common'

const PAGE_SIZE = 8
const FETCH_ALL_LIMIT = 100

export function MyCertificatesPage() {
  const [page, setPage] = useState(1)
  const download = useDownloadMyCertificate()
  const { data, isPending, isError, error } = useMyProtocolsList({ page: 1, limit: FETCH_ALL_LIMIT })

  const filtered = useMemo(() => data?.data.filter((protocol) => protocol.status === 'FINALIZED') ?? [], [data])
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const meta = { page, limit: PAGE_SIZE, total: filtered.length }
  const isNotLinked = error instanceof ApiError && error.body?.errorCode === 'RESEARCHER_ACCOUNT_NOT_LINKED'

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-text">Mis constancias</h1>
        <p className="mt-1 max-w-prose text-sm text-text-muted">
          Constancias de los protocolos finalizados en los que participas como investigador principal, coinvestigador o asesor.
        </p>
      </div>

      {isNotLinked ? (
        <NoticePanel
          icon={<LinkBreakIcon size={28} />}
          title="Tu cuenta aún no está vinculada a un investigador"
          body="Comunícate con la oficina de investigación para que vinculen tu cuenta a tu registro de investigador (persona)."
        />
      ) : isError ? (
        <div role="alert" className="flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <WarningCircleIcon size={18} weight="fill" className="shrink-0 text-red-600" aria-hidden />
          No se pudo cargar tu lista de constancias. Verifica tu conexión e intenta nuevamente.
        </div>
      ) : !isPending && visible.length === 0 ? (
        <NoticePanel
          icon={<ClipboardTextIcon size={28} />}
          title="Aún no tienes constancias."
          body="Aparecerán cuando un protocolo tuyo sea finalizado."
        />
      ) : (
        <>
          <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface md:hidden">
            {isPending
              ? Array.from({ length: 4 }).map((_, index) => (
                  <li key={index} className="flex flex-col gap-2 p-4">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                  </li>
                ))
              : visible.map((protocol) => (
                  <li key={protocol.id} className="flex flex-col gap-2 p-4">
                    <Link
                      to={`/mis-protocolos/${protocol.id}`}
                      aria-label={`Ver protocolo ${protocol.expedientNumber}`}
                      className="flex flex-col gap-2 rounded-sm focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:outline-none"
                    >
                      <span className="text-sm font-semibold text-text">{protocol.expedientNumber}</span>
                      <span className="text-sm text-text">{protocol.title}</span>
                    </Link>
                    <Button className="self-start" onClick={() => download(protocol)}>
                      <DownloadSimpleIcon size={16} />
                      Descargar constancia
                    </Button>
                  </li>
                ))}
          </ul>

          <div className="hidden md:block">
            <Table>
              <TableHead>
                <TableTh>Expediente</TableTh>
                <TableTh>Título</TableTh>
                <TableTh>Constancia</TableTh>
              </TableHead>
              <TableBody>
                {isPending ? (
                  <TableSkeletonRows rows={PAGE_SIZE} columns={3} />
                ) : (
                  visible.map((protocol) => (
                    <TableRow key={protocol.id}>
                      <TableTd className="font-semibold whitespace-nowrap">
                        <Link
                          to={`/mis-protocolos/${protocol.id}`}
                          aria-label={`Ver protocolo ${protocol.expedientNumber}`}
                          className="rounded-sm hover:underline focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:outline-none"
                        >
                          {protocol.expedientNumber}
                        </Link>
                      </TableTd>
                      <TableTd className="max-w-xs">
                        <span className="line-clamp-2">{protocol.title}</span>
                      </TableTd>
                      <TableTd>
                        <Button onClick={() => download(protocol)}>
                          <DownloadSimpleIcon size={16} />
                          Descargar constancia
                        </Button>
                      </TableTd>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {meta.total > 0 && <Pagination meta={meta} onPageChange={setPage} />}
        </>
      )}
    </div>
  )
}

function NoticePanel({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">{icon}</span>
      <h2 className="text-base font-semibold text-text">{title}</h2>
      <p className="max-w-sm text-sm text-text-muted">{body}</p>
    </div>
  )
}
