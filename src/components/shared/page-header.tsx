import { Fragment } from 'react'
import { Icon, Stack } from '@hrl/core-ui'
import { Link } from 'react-router-dom'
import type { Crumb } from '@/lib/navigation'

export { PageActions, PAGE_ACTIONS_ID } from '@hrl/core-ui'

export function PageBreadcrumbs({ breadcrumbs }: { breadcrumbs: Crumb[] }) {
  return (
    // hrl-nativo: migas con enlaces de React Router y contexto sin enlace.
    <nav aria-label="Ruta de navegación" className="ex-page-header-breadcrumbs">
      <ol className="ex-page-header-crumbs">
        {breadcrumbs.map((crumb, index) => (
          <Fragment key={`${index}-${crumb.label}`}>
            {index > 0 && <li aria-hidden="true"><Icon name="sh-chevron" /></li>}
            <li className="ex-page-header-crumb">
              {index === breadcrumbs.length - 1 ? <span aria-current="page">{crumb.label}</span>
                : crumb.to ? <Link to={crumb.to}>{crumb.label}</Link>
                  : <span data-slot="breadcrumb-context">{crumb.label}</span>}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  )
}

export function PageHeader({ title, breadcrumbs }: { title: string; breadcrumbs: Crumb[] }) {
  return (
    <Stack direction="row" wrap className="ex-page-header" data-slot="page-header">
      <Stack className="ex-page-header-heading" data-slot="page-heading">
        {breadcrumbs.length > 0 && <PageBreadcrumbs breadcrumbs={breadcrumbs} />}
        <h1 data-slot="page-title" className="ex-page-header-title">{title}</h1>
      </Stack>
      <Stack direction="row" wrap data-slot="page-actions" className="ex-page-header-actions">
        <div data-slot="page-actions-target" />
      </Stack>
    </Stack>
  )
}
