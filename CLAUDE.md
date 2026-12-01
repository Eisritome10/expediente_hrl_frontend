## What this project is

Protocol file workflows: `ProtocolFilesCard` shows staff files and permitted uploads. The researcher detail prioritizes the protocol number, compact journey and conditional tabs: Archivos, Observaciones and Historial de correcciones. `ResearcherObservations` shows author, current state and correction/report history per observation, with individual and multiple-observation actions. Only the principal can submit pending observations of the active committee. Sending sets them to En revisión; committee acceptance marks them Corregido, while rejection permits another attempt. Decisions and reports remain attached to each attempt. `FileVisual` provides shared SVGs, and images have private authenticated previews. Allowed uploads: JPG/JPEG, PNG, WebP, PDF, DOCX and UTF-8 TXT, up to 20 MB. Uploads use `api/protocol-files.ts` and `useProtocolFiles.ts`.

`expediente_hrl_front` is the React + TypeScript admin panel for `expediente_hrl_api`, the REST API that tracks research protocols for Hospital Regional de Loreto (HRL). It replaces the legacy `investigahrl` PHP frontend. Catalog modules with UI are agreements, review-types (tipos de revisión), observation-types (tipos de observación), destinations, modalities, research-lines, institutions (with `UniversityFacultiesEditor`) and users. Researchers and faculties remain domain/API concepts without standalone pages; study design is a protocol field without a catalog page. `pages/researchers/` only holds an error-message helper. `pages/audit-logs/AuditLogsListPage.tsx` still exists but is **not routed anywhere** in `App.tsx` nor linked from `lib/navigation.ts` since the role refactor (commit `2c65dcf`) — dead code kept from the previous `OADI_ADMIN`-only audit screen; re-wire it under a `SUPERADMIN`-gated route or remove it rather than assuming it is reachable.

**This file documents the conventions actually implemented in `src/`.** The sibling backend is the source of truth for entity shapes, validation rules and `DomainErrorCode` values. Keep this frontend in sync with it.

## Stack and architecture

React 19, TypeScript 6 and Vite 8; React Router 7 for routing; `@tanstack/react-query` for server state; `react-hook-form`, Zod 4 and `@hookform/resolvers` for forms. Other state is local React state. GSAP / `@gsap/react` and ExcelJS remain installed for animation and exports.

UI primitives live in `src/components/ui/` (shadcn/ui with Radix), with application compositions in `src/components/shared/`. Tailwind CSS 4 is integrated through `@tailwindcss/vite`; `src/lib/utils.ts` exports `cn()` using clsx and tailwind-merge. Icons come from `lucide-react`; Sonner renders notices; TanStack Table powers shared tables; cmdk powers searchable selector commands; react-day-picker powers calendars. Geist and Geist Mono are loaded locally from their font packages.

`components.json` configures the new-york style, TSX, CSS variables, slate base color, Lucide icons and `src/index.css`. Imports use `@/`, mapped to `src/` in TypeScript and Vite; shared UI imports use `@/components/ui/*` and `@/components/shared/*`.

```text
src/
  api/                  # typed API clients; protocols.ts and protocol-reviews.ts stay here
  app/                  # providers, RequireAuth, AdminEntry, download context/provider
  features/protocolos/
    components/         # pages, dialogs, protocol helpers and steps/
    hooks/              # protocol queries, reviews, payment, drafts and certificate download
    schemas/            # protocol, protocol-draft and protocol-correction Zod schemas
  pages/<resource>/     # all other modules; lists, forms, searches and error helpers
  components/
    ui/                 # local shadcn/Radix primitives
    dashboard/          # StatCard, ProtocolStatusOverview and status grouping
    layout/             # AppSidebar, CommandPalette and FocusLayout
    shared/             # selectors, DatePicker, dialogs, auth, page-header, status-badge,
                        # form-stepper, alerts and download feedback
      data-table/       # DataTable, toolbar, row actions and pagination
      form/             # FormInput, FormSelect, FormTextarea, FormSwitch, FormCheckbox,
                        # FormCombobox and FormMultiCombobox
  layouts/              # AppShellLayout and RoleLayout
  hooks/                # other modules' queries, auth, view mode, mobile and shared hooks
  schemas/              # other modules' Zod schemas and inferred input types
  types/                # shared domain/API/auth types, including Protocol in entities.ts
  lib/                  # notify, navigation, theme, utils, comprobante and app helpers
  utils/                # dashboardReport.ts and dashboardReportColumns.ts (Excel export)
  mocks/                # dashboard sample data
  index.css             # Tailwind layers, preflight, tokens, typography and base styles
  App.tsx               # routes and access guards
  main.tsx              # imports index.css and initializes theme before rendering
```

`AppShellLayout` composes `SidebarProvider`, `AppSidebar` (shadcn Sidebar), a topbar with breadcrumbs, theme/account controls, `PageHeader` and a centered `max-w-6xl` content area. Sidebar expansion persists in `hrl_menu`. Links use React Router. `PageActions` from `components/shared/page-header.tsx` portals into the header target `page-actions`. `CommandPalette` uses local Dialog/Input primitives and opens with Ctrl/Cmd+K in the administrative view. `RoleLayout` wraps `/ajustes` in `AppShellLayout` and retains the current view mode. `lib/theme.ts` manages light/dark via `data-theme` and localStorage key `hrl.theme`.

`components/layout/FocusLayout.tsx` is the separate registration/editing layout: no Sidebar or global search, a viewport-height frame, a header with breadcrumbs, optional status, light/dark theme toggle (`useTheme`) and a destructive Salir button, an optional stepper aside (`lg:w-72`, full height), a scrollable main and a footer outside that scrolling area that sits only under the content column on desktop. `App.tsx` places `/protocolos/nuevo`, `/protocolos/:id/editar` and `/comite/:id/editar` outside the shells with their existing `RequireAuth` guards.

`UserRole` (`types/auth.ts`) is `'SUPERADMIN' | 'ADMIN' | 'CIC' | 'CIEI' | 'INVESTIGADOR'`; `SessionUser.role`/`roles` can also be `null`/absent for a legacy investigator account with no explicit role. This replaced the old `OADI_ADMIN | OADI_USER` pair (see `docs/informe-roles-y-contratos.md` and commits `2c65dcf`/`7af59bd`):
  - `SUPERADMIN` and `ADMIN` share the administrative panel (`AppShellLayout mode="admin"`, routes under `/`, `/protocolos`, catalogs, `/usuarios`); only `SUPERADMIN` reaches catalogs, `/usuarios` and the `/instituciones` family, while `ADMIN` additionally reaches `/protocolos/:id/editar` alongside `SUPERADMIN`.
  - `CIC` and `CIEI` are committee reviewers with their own shell (`AppShellLayout mode="committee"`) under `/comite`: `CommitteeHomePage` (counts from `GET /protocols/committee-summary`), `CommitteePendingPage` (the committee's protocol queue, reusing `useProtocolsList`), `/comite/tipos-observacion` (same `ObservationTypesPage` component as the admin catalog, filtered per committee by the `committee` column — rows with no `committee` are shared and not editable from here), and `/comite/:id` / `/comite/:id/editar` for review/edit scoped to the reviewer's protocols. `EthicsAssessmentDialog` (`features/protocolos/components/EthicsAssessmentDialog.tsx`) lets `CIEI` set `riskLevel` and `reviewTypeId` before a dictamen; `CommitteePendingPage` flags a protocol missing that assessment with secondary "Falta evaluación ética" text below the stage badge.
  - `INVESTIGADOR` (or a session with no role at all) is the investigator view, gated by `RequireAuth requirePerson`: staff must have `roles`/`role`, while an unlinked account can still reach the investigator view and see an unlinked-account notice if applicable.
`RequireAuth`'s `roles` check accepts either the legacy singular `user.role` or the newer `user.roles` array. `useViewMode` resolves the administrative/investigator view and persists it in session storage (`hrl.viewMode`) for `/ajustes`. `homePathForRole` sends `SUPERADMIN`/`ADMIN` to `/`, `CIC`/`CIEI` to `/comite`, and `INVESTIGADOR`/no-role sessions to `/mis-protocolos`.

## Per-entity template (catalog entities)

For an entity like `institution`:

| File | Responsibility |
|---|---|
| `api/institutions.ts` | Typed apiFetch calls for institutions and their nested faculties |
| `hooks/useInstitutions.ts` | Queries and mutations; invalidate relevant query keys and use notify |
| `schemas/institution.schema.ts` | Zod form schemas and inferred input types |
| `pages/institutions/InstitutionsListPage.tsx` | Shared DataTable, DataTableToolbar and DataTableRowActions; opens local create/edit sheets while preserving list state and restoring focus |
| `pages/institutions/InstitutionFormDialog.tsx` | FormDialog and exported InstitutionFormFields; react-hook-form and shared Form* controls |
| `pages/institutions/InstitutionFormPage.tsx` | Routed list with InstitutionFormDialog open for creation/editing |
| `pages/institutions/UniversityFacultiesEditor.tsx` | Editable faculty drafts on creation; immediate create/rename/delete mutations on edit |
| `pages/institutions/institution-search.ts` | Client-side list filtering |
| `pages/institutions/institution-error-messages.ts` | Backend DomainErrorCode to Spanish user-facing messages |

Catalog lists compose `DataTableToolbar` + `DataTable` + `DataTableRowActions` from `components/shared/data-table/`. Columns are TanStack `ColumnDef<T>[]`; `meta.label` supplies readable field labels, with optional `align`, `mono` and `className`. Supply `getRowId`, loading/empty states and pagination metadata; the shared table renders cards on mobile and keeps interactive row actions from triggering row navigation. Search and server/client pagination remain owned by each page. Catalog forms generally use `FormDialog variant="sheet"`; institutions open local sheets over the list, retain direct create/edit routes, and use the same sheet for nested creation, and user dialogs have their own layout.

Add matching error-message cases when backend failure codes change. Follow each module's permissions and domain rules; users and audit logs have their own flows.

## The `Protocol` module

Registration is a **guided multi-step wizard** in `features/protocolos/`; API clients remain in `api/protocols.ts` and `api/protocol-reviews.ts`, shared types in `types/entities.ts` / `types/common.ts`, and receipt validation in `lib/comprobante.ts`.

```text
features/protocolos/
  components/
    ProtocolsListPage.tsx / ProtocolDetailPage.tsx
    ProtocolWizardPage.tsx       # FormProvider, FocusLayout, FormStepper and submit
    ProtocolEditPage.tsx         # full editing and correction drafts in FocusLayout
    MyProtocolsPage.tsx / MyProtocolDetailPage.tsx / MyCertificatesPage.tsx
    ProtocolReviewDialog.tsx / ProtocolCorrectDialog.tsx / EthicsAssessmentDialog.tsx
    PendingObservationPanel.tsx / ProtocolReviewTimeline.tsx
    ProtocolJourney.tsx / ProtocolHistoryCard.tsx
    ProtocolStatusBadge.tsx / ProtocolCommitteeBadge.tsx / ProtocolDraftsView.tsx
    AutosaveBadge.tsx / ProtocolWizardExitDialog.tsx / ProtocolWizardExpedientNotice.tsx
    protocol-correction-changes.ts # Spanish labels for prepared correction payload changes
    pending-reviews.ts           # pending observations helper covered by Node tests
    protocol-*.ts                # search, errors, status, labels, journey, drafts,
                                 # correction payloads, references, steps and validation
    steps/
      TipoRegistroStep.tsx      # Nuevo / Enmienda: FINALIZED original and prefill
      ExpedienteStep.tsx        # expediente, fechas, título, ubicación, destinos y líneas
      LineasInvestigacionFields.tsx # líneas HRL y Meta 2030
      EquipoStep.tsx            # investigador principal, coinvestigadores y asesores
      EquipoInstitucionStep.tsx # compone EquipoStep e InstitucionStep
      InstitucionStep.tsx       # institution, conditional faculty and modality
      PagoStep.tsx              # agreement or receipt; read-only modality fee
      PagoTecnicasStep.tsx      # compone PagoStep e HistoriaClinicaStep
      HistoriaClinicaStep.tsx   # clinical histories, paid review and certificate
      DocumentosAdjuntadosStep.tsx
      DocumentacionStep.tsx     # constancia ética histórica condicional y adjuntos en edición
      ResumenStep.tsx           # Editar navega por clave ProtocolStepKey
      editing-context.ts
  hooks/                       # useProtocols, useProtocolReviews, useProtocolPayment,
                               # useProtocolDraft, useProtocolDrafts, useDraftReferenceReview,
                               # useProtocolCorrectionForm, useSubmitDelay and useDownloadMyCertificate
  schemas/                     # protocol.schema.ts, protocol-draft.schema.ts,
                               # protocol-correction.schema.ts y protocol-draft-migration.ts
```

`ProtocolWizardPage` comparte una instancia de react-hook-form (`FormProvider`) y `protocol.schema.ts`. `protocol-wizard-steps.ts` define 6 pasos sin grupos: Tipo de registro, Expediente y líneas, Equipo e institución, Pago y Técnicas e Instrumentos, Protocolo y documentos y Revisión final. Las líneas HRL y Meta 2030 se capturan en Expediente. `EquipoInstitucionStep` y `PagoTecnicasStep` componen los pasos compartidos con edición.

El paso «Protocolo y documentos» ofrece primero el protocolo opcional y recomendado (PDF o DOCX). Al seleccionarlo aparecen hasta diez adjuntos opcionales con nombre editable y archivo; las filas recuperadas de un borrador también aparecen y exigen volver a seleccionar sus archivos o quitarlas. Cambiar el protocolo conserva los adjuntos; quitarlo con filas pide confirmación y elimina ambas cosas. El resumen separa Protocolo y Adjuntos y ofrece `LocalFileActions` para Ver/Descargar antes del registro. Los archivos locales no se guardan en el borrador y el diálogo de salida advierte que se perderán.

Ver/Descargar está disponible en el resumen y en los archivos privados de personal e investigador: las imágenes se muestran en un diálogo, PDF/TXT se abren en otra pestaña con `opener = null` (con aviso si el navegador la bloquea) y DOCX solo permite descarga. Las URL de objeto se revocan al cerrar la vista o desmontarla; las de descarga, tras iniciar la descarga. Los nombres antiguos sin archivo muestran «Sin archivo», sin enlace. La constancia PDF conserva su comportamiento y contenido; el investigador sigue viendo el nombre del revisor.

`FormStepper` recibe `steps`, `activeId`, `onSelect` y un `label` accesible; cada paso tiene `id`, `label`, `state` y `disabled` opcional, sin `group`. Los estados son `current` (número amarillo), `complete` (check verde), `incomplete` (círculo discontinuo y «Falta completar»), `pending` (número neutro), `review` (ojo y «Por revisar») y `error` (alerta y «Con errores»). El activo con error anuncia «Paso actual · Con errores». Muestra «Paso X de N · n completados», una barra de progreso accesible, conectores verticales en escritorio y el nombre del paso actual en móvil; el marcador actual tiene un resplandor animado (`form-stepper-glow` en `index.css`) que se desactiva con `prefers-reduced-motion`; las etiquetas de cada botón siguen accesibles. El wizard conserva `maxStepReached`: deshabilita pasos aún no alcanzados y permite volver a los anteriores. Los botones Editar de `ResumenStep` navegan por `ProtocolStepKey` y permiten regresar al resumen.

`useProtocolDraft.ts` autoguarda el borrador local con 400 ms de espera; los helpers de persistencia están en `protocol-wizard-draft.ts` y la URL es `/protocolos/nuevo?borrador=<id>`. `AutosaveBadge` informa guardado, fallo o pausa por cambios de otra pestaña. `protocol-draft.schema.ts` acepta v1/v2/v3 y transforma a v3 mediante `protocol-draft-migration.ts`: convierte v1 a v2, acota índices antiguos a 0..7 y aplica el mapa `[0,1,2,2,3,3,4,5]`. Si el índice v2 era 2 y faltan líneas, vuelve a Expediente sin reducir el máximo alcanzado; v3 conserva sus índices. Un frontend anterior puede considerar incompatible un borrador v3. Salir y el breadcrumb Protocolos abren `ProtocolWizardExitDialog` con dos acciones: Descartar y salir (sin segunda confirmación desde este modal) y Guardar borrador y salir (foco inicial). X, Esc o clic fuera cierran para seguir editando; se conservan los avisos de otra pestaña y los errores de guardado.

`FocusLayout` mantiene las acciones visibles mientras el contenido se desplaza. El registro ofrece Anterior, Continuar, Guardar y volver al resumen o Registrar protocolo; al cambiar de paso enfoca el título y restablece el scroll. La edición usa 4 pasos habilitados: Expediente y líneas, Equipo e institución, Pago y Técnicas e Instrumentos y Documentos adjuntados. El último incluye la constancia ética histórica cuando corresponde. Los pasos montados se ocultan al quedar inactivos. Los botones del pie van centrados y «Anterior» usa fondo `warning` para distinguirlo. `useProtocolCorrectionForm` expone `schema`; `ProtocolEditPage` usa `schema.safeParse(methods.getValues())` para marcar incompletos según los campos de cada paso, con precedencia error > actual > incompleto > completado, sin bloquear la navegación. La edición no tiene autoguardado ni AutosaveBadge; Salir confirma cambios sin guardar y el pie ofrece Anterior, Siguiente y Guardar y volver.

### Business rules implemented client-side (must match `protocol.rules.ts` in the backend)

- **Institucional vs. externo** (`ExpedienteStep.tsx`): the `isInstitutional` switch controls `executionLocation` and `destinationIds`. Institutional → `executionLocation` is fixed to the Hospital Regional institution's name and destinos (memos) apply. Non-institutional → `executionLocation` is free text, validated (`normalizeAlnum` in `protocol.schema.ts`) to reject any casing/spacing/hyphen variant of "Hospital Regional", and `destinationIds` is cleared and hidden entirely (not just disabled).
- **Facultad gated on institution type** (`InstitucionStep.tsx`): the Facultad field only renders when the selected Institución has `type: 'UNIVERSITY'` (see `Institution` in `types/entities.ts`); switching to a non-university institution clears `facultyId`.
- **Valores ausentes en la validación** (`protocol.schema.ts`, `withProtocolFormNormalization`): un `undefined` en cualquier campo (p. ej. `facultyId`) producía `invalid_type` y Zod omitía el `superRefine`, ocultando las reglas cruzadas y dando pasos «completados» en falso. Los esquemas de registro, corrección y borrador normalizan antes de validar; conservarlo al agregar campos o esquemas.
- **Pago exonerado** (`PagoStep.tsx`, sección del paso "Pago y Técnicas e Instrumentos"): the amount is read-only and is the fee of the chosen modality; the receipt (BOLETA `B###-n`, FACTURA `F###-n`, correlativo hasta 8 dígitos; `lib/comprobante.ts`, espejo de `comprobante.util.ts` del backend) is required when not exonerated. The N° de expediente follows `\d{1,4}/\d{1,6}`. The step asks first whether the protocol is a convenio (`isAgreement`, which makes `agreementId` required and hides the payment fields; turning it off clears `agreementId`). A protocol with a convenio or an enmienda pays 0 and carries no receipt; the amount is preloaded with the modality fee and comes back to it when the exoneration is lifted. The review purpose/date are no longer asked for at registration.
- **Técnicas e Instrumentos** (`HistoriaClinicaStep.tsx`): a top-level `informedConsent` switch ("¿Cuenta con consentimiento informado?") is asked unconditionally first, then using clinical histories (`usesClinicalHistory`) and requiring a review (`requiresClinicalHistoryReview`) are separate switches. When review is required, a convenio or enmienda exempts it: the review is still performed, its amount is S/ 0 and its receipt type/number are sent as null without validation. Otherwise the amount is fixed (`HC_REVIEW_FEE`, S/ 50, read-only) and a validated receipt is required. Removing the exemption restores S/ 50 and requires the receipt, even without revisiting the clinical history step. Corrections that change neither exemption nor clinical history preserve historical charges and receipts. The certificado de buenas prácticas is asked (and sent) when clinical histories are used. Constancia ética and departamento dirigido are no longer captured at registration (legacy data is still shown in the detail when present). The CIEI evaluates the certificate but its absence never blocks finalizing.
- **Modalidad según institucional** (`InstitucionStep.tsx`): when the protocol is institutional the extrainstitucional modality is not offered (and a previous choice is cleared); only pregrado/posgrado remain.
- **No overlapping team roles** (`EquipoStep.tsx`): `principalInvestigatorId` is excluded from the `teamOptions` passed to the coinvestigadores/asesores `MultiCombobox`, and advisor options also exclude selected coinvestigadores, preventing overlapping team roles.

If the backend adds or changes a rule in `protocol.rules.ts`, mirror it here — check `expediente-backend/CLAUDE.md`'s "Protocol" and "ProtocolReview" sections and the corresponding `Protocol*Exception` classes for the current source of truth, then add/update the matching `case` in `protocol-error-messages.ts` for any new `DomainErrorCode`.

## Shared UI and styling conventions

- Import local primitives from `@/components/ui/*` and shared compositions from `@/components/shared/*`. Use Tailwind utilities and `cn()` for conditional classes. Reuse `PageHeader`, `PageBreadcrumbs`, `PageActions`, `StatusBadge`, `FormStepper` and the data-table components rather than duplicating page infrastructure.
- Use `lucide-react` icons directly, with `aria-hidden="true"` for icons whose control already has a name. Icon-only buttons need a descriptive `aria-label`. Keep icons functional and sparse.
- Shared `Combobox` / `MultiCombobox` open a centered Radix `Dialog` with the label as its title, `Command` / cmdk and an initially focused search input. Always pass a descriptive `label`. MultiCombobox shows removable selected chips, keeps checked options in the list for toggling, and closes with Listo. Preserve keyboard handling, focus restoration, and the deferred opening of nested create dialogs after the selector dialog closes.
- Mount `FormDialog` conditionally; it accepts `title`, `onClose`, `children`, optional `description`, `footer`, `size="sm|md|lg|xl"`, `variant="dialog|sheet"` and `dismissible`. It owns an open Radix Dialog/Sheet, scrollable body, focus restoration and nested submit propagation handling. Primitive Dialog uses `open` / `onOpenChange` plus DialogContent/Title/Description. Preserve Escape handling for the topmost layer and meaningful accessible titles.
- `ConfirmDialog` uses AlertDialog for confirmation; `RadioCardGroup` supplies described radio choices; `DownloadOverlay` blocks interaction during downloads; `DataTablePagination` combines pagination with server counts; `DateRangeFilter` uses ToggleGroup and DatePicker; `FormAlert` displays form-level errors. Use Alert for notices and Skeleton for loading.
- `AuthScreen` composes Card, the hospital logo/name and a theme toggle for login, password recovery/reset, email confirmation and forced password change. `LoginPage` uses react-hook-form, `FormInput` and `FormAlert` within it.
- `src/lib/notify.ts` supplies `notify.success` / `notify.error` through Sonner. `AppProviders` mounts the shared `Toaster` with close buttons and Spanish accessible labels. Notices stack; options are `description`, `duration` (default 4500 ms) and `id` (updates the matching toast). `ForcedPasswordChangePage`/`ResetPasswordPage`/`SettingsPage`'s password-change flow skip `notify.success` on save because the screen navigates away immediately after.
- Row actions use `DataTableRowActions` with `label` and an `actions` array (`label`, `onSelect`, optional Lucide `icon`, `destructive`, `disabled`). Deletion uses the destructive variant. Keep action menu clicks and keyboard activation independent from `onRowClick`.
- Operation confirmation (`src/lib/operation-confirmation.ts` + `OperationConfirmationHost` in `components/shared/`) is scoped to **DELETE only**. No dictamen triggers global confirmation: `createProtocolReview` always uses `skipConfirm: true` for observation, approval and finalization. Their modals explain the consequences and disable submission for 2 seconds with a countdown through the shared `useSubmitDelay` hook, including submission via Enter. Correction (`updateProtocol`) also uses `skipConfirm`, explains consequences and delays submission with the same hook; it does not show a success toast. Everything else (create/update) relies on the screen's own "Guardar" affordance or its own `ConfirmDialog`, so `apiFetch` callers that already show their own confirmation pass `{ skipConfirm: true }` to avoid a double prompt — `confirmOperation` is otherwise invoked from inside `apiFetch` before every request. It no longer infers activar/desactivar from the request body (edit payloads always carry `status`, which used to fire on any edit).

## Direccion visual Swiss UI

- Esquinas rectas: `--radius` y sus variantes son 0. No añadir redondeados decorativos. Sin bordes, sombras ni anillos decorativos en tarjetas, tablas, controles, sidebar, cabeceras, diálogos, popovers, badges ni filas. Preflight deja `border-width: 0`; definir `border-color` en la base no crea un borde. Entre secciones se prefieren superficies y espacio; las líneas necesarias de 1px usan `muted` y `sidebar-border` sobre el sidebar, y marcas de acento de 3px junto a los títulos (verde; dorado en secciones activas o destacadas). El ítem activo del sidebar lleva marca dorada también en modo colapsado y móvil. La jerarquía se expresa con superficies, espacio y tipografía.
- Controles identificables por relleno `bg-muted`; el botón `outline` también es un bloque neutro. Mantener siempre foco visible (`focus-visible:outline-2` con `focus-visible:outline-ring`) y estado de error con `bg-danger-soft`, texto de error y atributos ARIA. Los overlays se distinguen por velo oscuro y cambio de superficie.
- Escala: base e inputs 13px (`text-sm`), labels medium y ayuda 11px (`text-xs`), título de vista 14px semibold (`text-title`), sección 13px semibold (`text-section`), KPI máximo 22px. Geist para texto; Geist Mono con `tabular-nums` para códigos, expedientes, fechas y contadores. Cabeceras de tabla y etiquetas de grupo en mayúsculas, monoespaciadas, 10–11px y con tracking amplio.
- Densidad: controles `h-8`, cabeceras de tabla de 32px y celdas de 36px (`h-9`, sin padding vertical); filas objetivo 32–36px. Retícula de 4px y alineación estricta a la izquierda.
- Paleta neutra: claro con fondo `#FAFAFA`, card/popover `#FFFFFF`, muted/secondary/accent/sidebar `#F1F1F1`, sidebar-accent y border/input/sidebar-border `#E5E5E5`, texto atenuado `#525252`; oscuro con fondo `#0A0A0A`, card/popover/sidebar `#111111`, muted/secondary/accent `#1A1A1A`, sidebar-accent `#262626` y border/input/sidebar-border `#2B2B2B`, texto atenuado `#A3A3A3` y foregrounds `#FAFAFA`. El separador del sidebar usa `sidebar-border`, casi imperceptible en ambos temas. Verde HRL `#007A3D` para acción primaria, foco, éxito y marcas de sección. Dorado `#F5CF38` para acentos secundarios (texto encima siempre `#151515`; nunca texto dorado en claro). Rojo `#CA4047` para destructivo/error y ladrillo `#9E3E32` para hover destructivo, texto de peligro en claro y estados observados; en oscuro el texto usa un tono claro contrastado. Foreground claro `#151515`; sin gris intermedio para separadores o deshabilitados: estos conservan los colores de su variante con `disabled:opacity-50`. El switch apagado usa pista `muted` y pulgar `#151515` en claro / `#FFFFFF` en oscuro; encendido usa pista `primary` y pulgar `primary-foreground`. Botón secundario sólido negro en claro/blanco en oscuro, con texto contrastado; `--secondary` conserva superficies y badges neutros. En oscuro, `brand-foreground` y `ring` son `#4ADE80` para mantener legibilidad. El texto de aviso usa ladrillo `#9E3E32` en claro y dorado `#F5CF38` sobre `#33270D` en oscuro. Los tokens semánticos de error/aviso/información y las series `--chart-1..3` mantienen sus colores funcionales.
- Identidad: `/icono-hrl.png` y nombre "Hospital Regional de Loreto · OADI" en sidebar/login. Contenido administrativo centrado `max-w-6xl mx-auto`, sin textos introductorios, iconos decorativos ni cajas anidadas. Conservar textos funcionales, ARIA, navegación por teclado y contraste de texto AA; comprobarlos también al modificar controles y overlays.
- Base CSS real en `src/index.css`: orden de capas `theme, base, components, utilities`; imports de theme, preflight y utilities de Tailwind, `tw-animate-css` y ambas fuentes. Los tokens se exponen mediante `@theme inline`; la variante `dark` depende de `data-theme`. `main.tsx` carga esta hoja e inicializa el tema con `lib/theme.ts`; `hrl.theme` guarda `light`/`dark` y, sin preferencia guardada, se consulta el sistema. Solo se ofrece tema claro/oscuro.
- La capa base define cursor pointer para botones habilitados, not-allowed para controles deshabilitados, foco de respaldo con outline de 2px y offset de 2px, scrollbar estable y coloreada, selección con accent, caret/accent primarios y suavizado de fuentes. `prefers-reduced-motion` elimina traslaciones, escala, giro y blur de las variables de animación y limita las transiciones a 120 ms; las animaciones GSAP deben respetar también esa preferencia.

## Verification and commands

Scripts disponibles: `npm run dev`, `npm run dev:tunnel`, `npm run preview`, `npm run lint` y `npm run build`. Sin script npm de tests ni framework adicional: `test/pending-reviews.test.mjs` verifica observaciones pendientes y `test/protocol-draft-migration.test.mjs` verifica mapas v1/v2, conservación de v3, límites de índices antiguos y retorno a Expediente cuando faltan líneas. `test/protocol-wizard-validation.test.mjs` cubre la validez de los pasos con valores ausentes. Todos usan el runner integrado de Node. Verificación habitual:

```bash
npm run lint && npm run build
node --test test/*.test.mjs
```

Lint runs oxlint; build runs `tsc -b && vite build`. Do not start a server or add ad hoc test scripts for a documentation-only batch. `Dockerfile` builds with Node 22 Alpine (`npm ci`, `npm run build`) and serves `dist/` with nginx; `VITE_API_URL` is a build argument embedded by Vite. Docker verification is separate from these local checks.

## API layer

`src/api/client.ts` exports `apiFetch<T>(path, options)`: a single `fetch` wrapper that

- prefixes every call with `VITE_API_URL` (default `http://localhost:3000/api/v1`, must match the backend's `api/v1` global prefix),
- attaches `Authorization: Bearer <accessToken>` unless `options.auth === false`,
- runs `confirmOperation(path, method, body)` before the request unless `options.skipConfirm === true` (see "Shared UI and styling conventions" above for what counts as destructive),
- on a `401`, transparently calls `POST /auth/refresh` once (de-duped via a module-level `refreshPromise` so concurrent 401s don't trigger parallel refreshes), retries the original request, and clears tokens (`token-storage.ts`) if the refresh itself fails,
- throws `ApiError(status, body)` (`src/types/common.ts`) for any non-2xx response, where `body` is a Problem Details (`application/problem+json`): `body.code` is the backend's `DomainErrorCode` string, `body.detail` the message and `body.errors[]` the per-field validation errors (joined into `error.message`).

Every `api/<entity>.ts` file only calls `apiFetch` — no `fetch` calls anywhere else in the codebase, and no business logic (retries, error mapping) beyond what `apiFetch` already centralizes.

## How to apply a change without breaking structure or conventions

1. **New field on an existing catalog entity** — update `types/entities.ts` (domain type + `Create`/`Update` input types), the `zod` schema in `schemas/<entity>.schema.ts`, the form fields in `<Entity>FormDialog.tsx`, and confirm `api/<entity>.ts` passes the field through unchanged (it should, since payloads are typed against the input types).
2. **New catalog entity** — copy the full per-entity template above (`api/`, `hooks/`, `schemas/`, `pages/<entity>/`) from `institution` (has the richest example: conditional faculties, institution-type radio cards, badge column). Add the route in `App.tsx` and its navigation entry in `lib/navigation.ts`, consumed by `AppShellLayout`.
3. **New backend `DomainErrorCode` for an entity** — add the matching `case` in that entity's `*-error-messages.ts`. Never let a raw backend error code or `error.message` reach the UI unhandled for an expected failure mode.
4. **New searchable list field anywhere in the app** — use shared `Combobox` (single) or `MultiCombobox` (multi), composed from Dialog/Command, with a descriptive `label`. In react-hook-form use `FormCombobox` / `FormMultiCombobox`; use `FormSelect` for fixed non-searchable choices. Date fields use `FormInput type="date"` (DatePicker).
5. **New step or field in the Protocolos wizard** — add it under `features/protocolos/components/steps/`, wire it into `components/protocol-wizard-steps.ts`, the renderers in `ProtocolWizardPage` and the field/validation maps in `features/protocolos/schemas/protocol.schema.ts`, and preserve FormStepper reachability, local draft progress and summary navigation. If it encodes a business rule, verify it against `protocol.rules.ts` in `expediente_hrl_api` first — the two must never diverge silently (the backend is authoritative; the frontend check is a UX convenience, not a substitute for the backend's validation).
6. **Any new modal** — reuse `FormDialog` with an appropriate `size` and `variant` (dialog or sheet); use `ConfirmDialog` for confirmations. When composing local Radix Dialog primitives directly, provide `open`/`onOpenChange`, an accessible title and focus handling. Preserve nested keyboard/submit behavior, return focus on close and block dismissal when required by the operation.

## Related repos

- `expediente_hrl_api` (sibling directory) — the NestJS + Prisma backend this app consumes. Its `CLAUDE.md` documents the module template, `DomainErrorCode` enum, and per-entity business rules that this frontend must track.
- `investigahrl` (sibling directory) — the legacy PHP system being replaced. Useful as a reference for field names and historical business logic when a rule in the current backend is ambiguous, but never a source of conventions for new code.

## AI development pipeline

For a full requirement (not a one-line change or exploration), use the `dev-pipeline` skill (`.claude/skills/dev-pipeline/SKILL.md`): it runs researcher → planner → implementer → validation (`npm run lint && npm run build`) → reviewer → fixer, stopping to ask for a human decision on ambiguity, architecture changes, or after 2 failed review iterations. The five roles are defined in `.claude/agents/`.

If the work item lives in Taiga instead of being described inline, use the `taiga-pipeline` skill (`.claude/skills/taiga-pipeline/SKILL.md`) instead: it pulls the story/task/issue with the `taiga` subagent, gathers codebase context with `researcher`, persists both under `.claude/tasks/` (mirrored to Obsidian if configured), and then hands off to `dev-pipeline` from the planning step onward. Requires `USERNAME_TAIGA`/`PASSWORD_TAIGA`/`TAIGA_URL` in `.env`.

## Herramientas y compatibilidad de entornos (Claude Code vs. Antigravity)

Las directrices del proyecto permiten y promueven el uso de las **herramientas adaptadas de Antigravity, siempre y cuando se haga uso dentro del entorno de Antigravity**.

### Regla de uso de herramientas adaptadas
- **Dentro de Antigravity**: Se debe hacer uso de las herramientas nativas adaptadas de Antigravity (`view_file`, `replace_file_content`, `write_to_file`, `run_command`, `invoke_subagent`, `ask_question`, `read_url_content`, etc.). Queda estrictamente prohibido intentar invocar herramientas exclusivas de Claude Code (`EnterPlanMode`, `ExitPlanMode`, `AskUserQuestion`, o los nombres nativos `Read`/`Edit`/`Write`/`Bash`/`Agent`) que provoquen errores en la sesión.
- **Dentro de Claude Code**: Se utilizan las herramientas nativas del CLI de Claude Code (`Read`, `Edit`, `Write`, `Bash`, `Agent`, `EnterPlanMode`, `AskUserQuestion`).

### Evaluación contextual: según dónde se use la herramienta
Toda invocación de herramientas debe evaluarse conforme a tres ejes:

1. **Evaluación según el Entorno (Runtime Environment)**:
   - **Claude Code**: Invoca herramientas del protocolo de Claude.
   - **Antigravity**: Invoca herramientas del protocolo de Antigravity:
     - Lectura: `view_file` (en vez de `Read`/`cat`).
     - Edición: `replace_file_content` y `write_to_file` (en vez de `Edit`/`Write`).
     - Terminal: `run_command` (en vez de `Bash`).
     - Subagentes: `invoke_subagent` / `send_message` (en vez de `Agent`/`Task`).
     - Preguntas al usuario: `ask_question` (en vez de `AskUserQuestion`).
     - Planificación: Artefactos markdown en brain o comando `/plan` (en vez de `EnterPlanMode`/`ExitPlanMode`).
     - Navegación web / docs: `read_url_content` / `search_web` (en vez de `WebFetch`).

2. **Evaluación según el Rol / Fase del Pipeline (Scope & Permissions)**:
   - **Researcher**:
     - *Herramientas*: `view_file`, `run_command` (estrictamente de solo lectura: `git status`, `git diff`, `git log`, `graphify query`).
     - *Evaluación*: Prohibido editar archivos (`replace_file_content`, `write_to_file`) o correr comandos de build/test/migración.
   - **Planner**:
     - *Herramientas*: `view_file`, `ask_question` (para `OPEN QUESTIONS` con opciones interactivas para el usuario), artefactos markdown para el plan.
     - *Evaluación*: Prohibido escribir código en `src/`. No asumir decisiones arquitectónicas o de negocio no autorizadas sin consultar.
   - **Implementer**:
     - *Herramientas*: Si OpenCode/DeepSeek está instalado localmente, invocarlo con `run_command`. Si se ejecuta directamente en Antigravity (sin OpenCode o si este falla), evaluar el alcance y usar `replace_file_content` y `write_to_file` para ejecutar los `IMPLEMENTATION STEPS` del plan aprobado, respetando siempre `AFFECTED FILES` y las convenciones del proyecto. Finalizar obligatoriamente con la validación (`npm run lint && npm run build` vía `run_command`).
   - **Reviewer**:
     - *Herramientas*: `view_file`, `run_command` para inspeccionar `git diff`, `git status` y resultados de validaciones.
     - *Evaluación*: Estrictamente solo lectura. Jamás aplicar modificaciones de código.
   - **Fixer**:
     - *Herramientas*: `replace_file_content`, `write_to_file`, `run_command`.
     - *Evaluación*: Actuar exclusivamente sobre los puntos marcados en `REQUIRED_CHANGES`, seguido de la revalidación con `npm run lint && npm run build`.
   - **Taiga**:
     - *Herramientas*: `view_file` para `.env`, `read_url_content` o `run_command` (curl / pwsh) para interactuar con la API de Taiga.
     - *Evaluación*: Prohibición absoluta de operaciones destructivas (`DELETE`) sin confirmación explícita del usuario.

3. **Evaluación según Plataforma Host y Shell**:
   - **Windows (`pwsh` en Antigravity)**: Los comandos de `run_command` se ejecutan en PowerShell. Evaluar la sintaxis (evitar operadores unix no soportados, usar `$env:VAR` si se requieren variables, manejar rutas con comillas ante espacios).
   - **Linux/macOS (Bash en Claude Code o entornos Unix)**: Sintaxis estándar de Bash.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).

## Instituciones y facultades

- Una institución tiene un tipo (`InstitutionType`: Hospital, Universidad, Otra; `pages/institutions/institution-types.ts`). Hospital y Otra llevan nombre y abreviatura. Universidad ensancha el panel lateral y abre `UniversityFacultiesEditor` en `InstitutionFormDialog`, en una superficie contigua (apilada en móvil): al crear, las facultades son un borrador editable guardado tras crear la institución; al editar, cada alta/cambio de nombre/baja se guarda al instante. Desde el listado, alta y edición abren el panel con estado local, conservando búsqueda y paginación y devolviendo el foco al control o fila de origen al cerrar. Las rutas directas de alta/edición muestran el listado con un único panel abierto; cerrar vuelve a `/instituciones`.
- Las facultades pertenecen a una universidad y se gestionan mediante `/institutions/:institutionId/faculties`, `useInstitutionFaculties`, `useCreateInstitutionFaculty`, `useUpdateInstitutionFaculty` (PATCH `/:facultyId` con `{ name }`) y `useDeleteInstitutionFaculty`. No hay formulario ni página independiente de facultades. Equipo e institución carga solo las de la universidad elegida y limpia la facultad al cambiar de institución.

## Alta de usuarios con RENIEC

- `UserFormDialog` consulta el DNI al crear con `useReniecLookup` → `GET /researchers/lookup/:dni` cuando tiene 8 dígitos. Autocompleta nombres y apellidos de solo lectura; si falla y no es duplicado, permite ingresarlos manualmente con el aviso de `getReniecLookupMessage`. Un DNI registrado bloquea el alta y muestra el error. Correo y teléfono son manuales. `EquipoStep` selecciona investigadores existentes, sin formulario de alta independiente.

## Recuperación de contraseña y correo obligatorio

- El login enlaza a `/recuperar-contrasena` (`ForgotPasswordPage` → `useRequestPasswordReset` → `POST /auth/forgot-password`) y el enlace del correo abre `/restablecer-contrasena?token=…` (`ResetPasswordPage` → `useConfirmPasswordReset` → `POST /auth/reset-password`). La confirmación de la solicitud es siempre genérica (no revela si el correo existe) y los errores del reset se traducen con `getPasswordResetErrorMessage` (`PASSWORD_RESET_TOKEN_INVALID`/`PASSWORD_RESET_TOKEN_EXPIRED`), que además ofrece pedir un enlace nuevo.
- El correo electrónico es **obligatorio** en `User` y en `Researcher` (`email: string` en `types/entities.ts` y `emailSchema` obligatorio en `schemas/user.schema.ts` y `schemas/researcher.schema.ts`). `UserFormDialog` lo pide al crear y al editar (solo lectura cuando está vinculada a un investigador: el propio usuario lo cambia desde Ajustes).
- Los correos de backfill (`legacy-…@hrl.local`) existen en BD pero no reciben el mail de recuperación: en cuentas sin investigador vinculado el admin los corrige desde `UserFormDialog`; en un investigador, el propio investigador lo cambia desde Ajustes.

## Flujo del investigador (modo `researcher`)

- `RequireAuth` acepta `roles` (`UserRole[]`, hoy `SUPERADMIN | ADMIN | CIC | CIEI | INVESTIGADOR`) y `requirePerson`; un rol no permitido vuelve a su inicio (`homePathForRole`). Las cuentas `INVESTIGADOR` o sin rol van a `/mis-protocolos`; `SUPERADMIN`/`ADMIN` van a `/` y pueden alternar al modo investigador con `useViewMode` cuando también tienen un investigador vinculado.
- `AppShellLayout mode="researcher"` (con navegación lateral) + `MyProtocolsPage` consumen `GET /protocols/mine` (`useMyProtocolsList`, tipo `ProtocolSummary`): solo lectura, con estado y ayuda según `stage`. Comité y etapa se filtran en servidor; solo la búsqueda trae hasta 100 y filtra en cliente. Sin búsqueda se conserva la paginación del servidor.
- `MyProtocolDetailPage` (`/mis-protocolos/:id`, `GET /protocols/mine/:id`, `useMyProtocol`): comité actual, enmienda y panel único «Observaciones» con pendientes, resueltas e historial, todo de solo lectura con el nombre del revisor visible y sin montos. El panel aparece solo con carga exitosa; un protocolo ajeno (404) y una cuenta sin vincular (403) se muestran como avisos. `ProtocolJourney` sigue debajo del panel.
- `MyCertificatesPage` (`/mis-constancias`) lista y descarga constancias propias.
- `RESEARCHER_ACCOUNT_NOT_LINKED` (403) se muestra como aviso, no como error.
- Los estados de protocolo viven en `features/protocolos/components/protocol-status.ts`; `ProtocolStatusBadge` solo renderiza.

## Autenticación por correo, Ajustes y cambio forzado de contraseña

- El login es **solo por correo**: `LoginPage` usa `AuthScreen` y `FormInput` para `email` y contraseña, valida con react-hook-form/Zod y envía `POST /auth/login { email, password }`. Ya no se acepta usuario ni DNI.
- `User.username` ahora es siempre igual al correo. `UserFormDialog` ya no pide "Usuario" ni al crear ni al editar (`CreateUserInput` sin `username`); `AppShellLayout` usa `getUserDisplayName` y el correo en el menú de cuenta.
- `SessionUser.mustChangePassword` (opcional) marca la contraseña temporal pendiente. `useAuth` expone `refreshSession()`, que relee `GET /auth/profile` y actualiza la sesión guardada; al montar sincroniza una sola vez si hay usuario y token guardados (cubre sesiones creadas antes de esta migración, que no traían el flag). `RequireAuth` redirige a `/cambiar-contrasena-obligatorio` (`FORCED_PASSWORD_CHANGE_PATH` en `lib/role-home.ts`) cuando el flag está activo y la ruta actual no es esa (único destino permitido, sin bucle); en esa ruta puntual no evalúa `roles`, y la ruta monta `ForcedPasswordChangePage` con `AuthScreen` dentro de `RequireAuth`. El flag **no se impone server-side**: es solo UX, el backend no bloquea los demás endpoints.
- `/ajustes` (`pages/settings/SettingsPage.tsx`) es compartida por personal OADI e investigadores: `layouts/RoleLayout.tsx` monta `AppShellLayout` y `useViewMode` conserva la última vista. Se llega desde el menú de cuenta de `AppShellLayout`; `NAV_SETTINGS` vive en `lib/navigation.ts` y **no** aparece en el sidebar. Pestañas shadcn (`TabsContent forceMount` y `data-[state=inactive]:hidden`) con tarjetas:
  - **Cuenta**: nombre completo, correo y rol, de solo lectura (`useOwnProfile` → `GET /auth/profile`).
  - **Contraseña**: actual + nueva + confirmación con `react-hook-form` y `changePasswordSchema`, con validación en vivo y checklist de requisitos; la política fuerte vive en `lib/password-policy.ts` (`STRONG_PASSWORD_REGEX`/`STRONG_PASSWORD_MESSAGE`), espejo del backend. Al guardar llama `POST /auth/change-password` y después `refreshSession()` para limpiar el flag.
  - **Correo**: doble opt-in y **sin pedir la contraseña actual**; solo dispara `POST /auth/request-email-change { email }` y confirma "te enviamos un enlace…". Al confirmar solo cambia el correo: la contraseña y la sesión se mantienen, sin avisos por rol.
  - Ajustes ya no tiene lógica por el flag: siempre muestra las tres tarjetas (Cuenta, Contraseña, Correo) y la de Contraseña sigue pidiendo la actual.
- `/cambiar-contrasena-obligatorio` (`pages/auth/ForcedPasswordChangePage.tsx`) es la pantalla del cambio obligatorio: solo nueva contraseña + confirmación (checklist en vivo duplicada de `PasswordCard`, aceptada) y un único botón "Cerrar sesión"; sin accesos al resto del panel. Usa `useForceChangeOwnPassword` → `POST /auth/force-change-password` (sin contraseña actual). Guardia anti-bucle: si `!mustChangePassword` redirige al inicio del rol (`homePathForRole`). Tras el éxito hace logout y navega a `/login`, sin toast de éxito; `LoginPage` aterriza ahí cuando el login devuelve el flag.
- `/confirmar-correo?token=…` (`pages/auth/ConfirmEmailChangePage.tsx`, ruta pública) confirma al montar con `POST /auth/confirm-email-change { token }`, una sola vez (protegido contra el doble montaje de StrictMode). La respuesta solo trae `{ message }`: el cambio solo afecta al correo y ni la contraseña ni la sesión se tocan, así que con sesión se refresca (`refreshSession()`) y se navega a `/ajustes`, y sin sesión se va a `/login`. Token ausente, inválido, usado o vencido se explican con `getConfirmEmailChangeErrorMessage`.
- El admin **no puede cambiar el correo de un investigador vinculado**: `UpdateResearcherInput` no incluye `email` y `UserFormDialog` lo muestra de solo lectura al editar una cuenta vinculada (hint "El usuario cambia su correo desde Ajustes"). El alta pide correo; la contraseña temporal generada por el backend debe cambiarse en el primer ingreso.
- Códigos de error nuevos y dónde se traducen (todo en `pages/auth/auth-error-messages.ts`):
  - `getChangePasswordErrorMessage`: `INVALID_CURRENT_PASSWORD`, `NEW_PASSWORD_SAME_AS_CURRENT`.
  - `getEmailChangeErrorMessage`: `EMAIL_CHANGE_SAME_EMAIL`, `USER_EMAIL_ALREADY_EXISTS`, `EMAIL_CHANGE_TOO_SOON`, `EMAIL_CHANGE_UNAVAILABLE`.
  - `getConfirmEmailChangeErrorMessage`: `EMAIL_CHANGE_TOKEN_INVALID`, `EMAIL_CHANGE_TOKEN_EXPIRED`.

## Formularios: piezas compartidas

- Los adaptadores `components/shared/form/Form*` usan `useController` de react-hook-form y `Field`, `FieldLabel`, `FieldDescription` y `FieldError`. `FormInput`, `FormSelect`, `FormTextarea`, `FormSwitch` y `FormCheckbox` envuelven las primitivas locales; `FormCombobox` y `FormMultiCombobox` envuelven los selectores compartidos. Conservan `useForm`, `FormProvider`, `zodResolver` y las mutations del módulo.
- Propagan la ref al control real, blur, estado disabled, etiquetas, hints y errores; enlazan `aria-invalid`, `aria-required` y `aria-describedby`. `FormInput` conserva conversión numérica con borrador de texto para valores parciales y `NaN` para vacío/inválido, y ofrece mostrar/ocultar contraseñas. `FormSelect` conserva el tipo string/número de las opciones y controla el blur al cerrar.
- `FormInput type="date"` usa `DatePicker` (`components/shared/date-picker.tsx`): Button + Popover modal + Calendar de react-day-picker en español, con ref, límites min/max y estado readOnly. El valor sigue siendo una fecha ISO `YYYY-MM-DD`; `lib/iso-date.ts` convierte y presenta sin desfase UTC.
- El error del servidor del formulario va en `FormAlert`; los avisos globales pasan por `notify`. Los controles usan relleno neutro, foco visible y superficies/texto de error según los tokens de `src/index.css`. Al anidar formularios, conservar la separación de eventos submit que implementa `FormDialog`.

## Flujo de observaciones (detalle de protocolo)

- Ambas páginas de detalle comienzan con `ProtocolSummaryHeader`: bloque de ancho completo con fondo del comité actual (verde sin comité), etiqueta de `stage` en mayúsculas y número de expediente. Recibe `stage: ProtocolStage` y `currentCommittee` de la respuesta, también en investigador. La sigla grande lleva `aria-hidden`; sin comité muestra el rótulo grande CONCLUIDO de 28px/56px sobre verde y el texto `sr-only` dice «Comité actual: Concluido». El badge de la columna Comité muestra «Concluido»; es un valor de comité, no un quinto estado. Mantiene expediente mono bold de 28px/40px y sigla de 48px/88px. Debajo aparece el panel único «Observaciones», haya o no pendientes; en investigador solo con carga exitosa y `ProtocolJourney` sigue debajo.
- `PendingObservationPanel` compone `ProtocolHistoryCard`, abierto por defecto, con «Ocultar» / «Mostrar», `aria-expanded`/`aria-controls` y cifras «n pendientes · m resueltas», con singular correcto. En admin muestra un solo Skeleton durante la carga y un solo Alert si falla: sin dictámenes disponibles oculta cifras, pestañas y estados vacíos, conservando las correcciones; con dictámenes en caché conserva pestañas y aviso. Las pestañas «Pendientes», «Resueltas» y «Todo el historial» envuelven en móvil, tienen foco visible y conservan contenido montado con `forceMount`. Solo se guarda la elección manual; al cargar los datos abre Pendientes si las hay, o Todo el historial. `key={protocol.id}` reinicia el estado al cambiar de protocolo.
- Pendientes muestra una sola vez todas las observaciones sin `resolvedAt` de dictámenes OBSERVED, incluidas las históricas fuera de la etapa activa; esta lista determina el contador y la pestaña inicial. Cada una muestra tipo (General si falta), texto completo, fecha y autor si viene reviewer, sobre fondo normal con marca lateral ladrillo de 3px. Solo muestran chip de comité si difieren entre sí o del comité de la cabecera, calculado sobre toda la lista. «Subsanar» requiere `onCorrect`, id de observación y dictamen entre los devueltos por `pendingReviews`; se alinea a la derecha y se apila en móvil, descrito por tipo y texto. `onCorrect` recibe ese id y conserva el manejador de selección y borrador. El investigador nunca tiene botón. Vacío: «No hay observaciones pendientes.».
- Resueltas incluye solo observaciones con `resolvedAt` de dictámenes OBSERVED, ordenadas por subsanación descendente, con tipo, texto original, comité con color, fecha del dictamen, autor si viene y fecha de subsanación. El panel calcula una sola vez la asociación a la corrección cuyo `createdAt` sea más cercano a `resolvedAt`, con tolerancia de cinco segundos, y comparte los grupos con el historial. Las que comparten corrección muestran una sola vez su comentario completo y fecha debajo; un comentario vacío muestra «Sin comentario.». Sin coincidencia se agrupan por comité y fecha de subsanación. Vacío: «Aún no hay observaciones resueltas.».
- `ProtocolReviewTimeline` muestra siempre visibles, del más reciente al más antiguo, una entrada «Corregido» por corrección y una por cada grupo de resueltas sin corrección del mismo comité y `resolvedAt`, además de una entrada por dictamen APPROVED («Aprobado») o FINALIZED («Finalizado»). No genera eventos OBSERVED ni muestra texto, tipo o contador de pendientes. Las correcciones muestran comentario completo o «Sin comentario.», fecha y tipos asociados sin repetir (General si falta tipo), nunca texto original ni autor. Su comité procede de las resueltas asociadas o del último dictamen OBSERVED anterior o simultáneo; sin él no hay chip ni tipos. Los grupos migrados muestran «Sin comentario.», fecha de subsanación, comité y tipos. Aprobaciones y finalizaciones conservan cada comentario completo con saltos de línea, etiqueta de tipo si existe (sin General), comité, fecha y autor cuando viene; sin comentario muestran «Sin comentario.». Una línea vertical continua de 2px une marcadores cuadrados con iconos: azul `bg-info` con blanco para correcciones, verde `bg-primary` para aprobaciones y `bg-foreground` para finalizaciones. Las entradas no tienen cajas, bordes, radios ni controles de expansión; las cabeceras envuelven en móvil. Sin dictámenes ni correcciones se conserva `emptyHistory` de cada vista; con dictámenes pero sin eventos: «Aún no hay correcciones ni aprobaciones.». Con error y sin dictámenes solo se muestran el aviso y las correcciones sin comité ni tipo.
- `ProtocolReviewDialog` recibe desde la cabecera la acción `observe` o `approve`; el comité es CIC o CIEI según `cicClosed`, y aprobar por CIEI finaliza. Las leyendas «Qué pasa al observar» y «Qué pasa al aprobar» explican las consecuencias en el cuerpo desplazable. Observar comienza con una fila vacía (`useFieldArray`), permite agregar o quitar filas y exige tipo y texto en cada una, sin descartar filas incompletas; se puede crear un tipo desde el selector en un diálogo anidado. Si el protocolo ya está Observado por ese comité, la leyenda aclara que no cambia el estado ni se envía un nuevo correo; en otro caso pasa a Observado y se notifica al equipo con correo. Las observaciones quedan pendientes de subsanar y bloquean la aprobación mientras haya alguna pendiente; el dictamen queda en el historial y no se puede editar ni eliminar. Aprobar permite un comentario opcional. El pie fijo de `FormDialog` contiene el `FormAlert` de error a ancho completo y las acciones; «Cancelar» y el cierre del modal se deshabilitan mientras se envía un dictamen con informe adjunto, incluida la subida. Observar, aprobar y finalizar bloquean el envío dos segundos en cada apertura con `useSubmitDelay`, incluso mediante Enter, y muestran carga mientras guardan. El botón de observar dice «Registrar observación» con una fila y «Registrar observaciones» en otro caso.
- `ProtocolCorrectDialog` («Subsanar observación») conserva «Expediente <número>» como description, sin comité. Orden del cuerpo: observación elegida (tipo, texto completo y fecha), botón para corregir documentos y datos, cambios preparados si hay borrador, comentario y una sola frase de consecuencias. Si quedan otras pendientes, el chip de comité aparece en la observación y la frase indica cuántas quedarán, que sigue Observado sin correo y que la corrección no se puede editar. En la última (o sin pendientes) no hay chip: la frase nombra el comité real, el paso a Corregido, la revisión y el aviso por correo al equipo, además de la inmutabilidad. Una única pendiente con id se usa si no se recibió id; un id obsoleto o selección ambigua mantiene el aviso y bloquea el envío sin cambiar de observación. En ese caso no se muestra la frase; el aviso no aparece mientras guarda. Se conservan subsanación individual, `correctionComment`, permisos, payloads y envío, cuerpo desplazable, error y acciones en el pie fijo, sin confirmación ni toast; `useSubmitDelay` bloquea dos segundos incluso mediante Enter.
- Dentro de `ProtocolCorrectDialog`, «Corregir documentos y datos» / «Seguir corrigiendo documentos y datos» abre `ProtocolEditPage` con el borrador, comentario y observationId. Al volver reabre el modal para ese id y muestra los cambios preparados. Cerrar descarta un borrador ligado a una observación; abrir otra empieza sin él. Un borrador sin observationId procedente de la edición directa se conserva al cerrar y se asigna a la observación cuyo «Subsanar» se pulse después. Tras un envío exitoso siempre se descartan el borrador y la selección y se cierra el modal. El aviso de edición indica que los cambios se envían desde «Subsanar observación», junto con el comentario.
- Colores de comité: `--committee-cic: #1F66AD` con `--committee-cic-foreground: #FFFFFF`; `--committee-ciei: #F5CF38` con `--committee-ciei-foreground: #151515`; `--committee-concluded: #007A3D` con `--committee-concluded-foreground: #FFFFFF`. Se definen solo en `:root`, iguales en claro y oscuro, y se exponen como `--color-committee-*` en `@theme inline`. `committee-colors.ts` centraliza las clases literales de fondos, textos y marcas laterales para la cabecera, badges de comité/rol, dictámenes y observaciones pendientes. El gráfico de Inicio conserva su propia codificación verde/dorado según magnitud.
- Etiquetas de comité, resultado y tipo de observación: `features/protocolos/components/protocol-review-labels.ts`.

## Dashboard (`/`)

- 5 KPIs en grilla responsive (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-5`, `pages/dashboard/DashboardPage.tsx`): total de protocolos, Comunidad Científica (investigadores), Instituciones Aliadas, aprobados por ambos comités y observados. `components/dashboard/StatCard.tsx` recibe `label`, `value`, `note`, `info`, `tone`, `percent` y `trend`; muestra Tooltip de ayuda, cifras mono de hasta 22px, barras de tendencia SVG y barra de porcentaje cuando corresponde. Los KPIs de protocolos/investigadores muestran su crecimiento trimestral (`quarterGrowthNote`/`quarterGrowthTrend`, actual vs. trimestre anterior); el de instituciones muestra el desglose por tipo (`institutionBreakdownNote`, `institution-types.ts`) en singular cuando hay solo una del tipo.
- `useDashboardStats.ts`: `useResearcherStats` llama `GET /researchers/stats` (`api/researchers.ts`, `{ total, quarterGrowth: { current, previous } }`); `useInstitutionStats` pide el total más un conteo por cada `InstitutionType` en paralelo y los reduce a `{ total, byType }`. Ya no hay un `useResearcherCount`/`useInstitutionCount` simples de `meta.total`.
- `DateRangeFilter` (`components/shared/`) usa ToggleGroup con Mes actual, Trimestre actual (rango vacío), Año actual y Personalizado (dos DatePicker); `allowAll` añade Todos y está habilitado en dashboard y listado de protocolos. El preset activo es estado propio (`resolvePreset`), porque un rango vacío y trimestre actual son indistinguibles desde el valor publicado. Los toggles activos usan fondo `primary` verde HRL y texto blanco, también en hover; Switch encendido usa pista `primary` y pulgar claro en ambos temas.
- `ProtocolStatusOverview` (`components/dashboard/`) se carga con `lazy`/`Suspense` y Skeleton. Muestra el total del periodo y dos barras compactas accesibles (`role="img"`, cantidad y porcentaje sobre ese total) para CIC y CIEI, sin tabla por estado ni serie Finalizados. `PROTOCOL_STATUS_GROUPS` en `protocol-status-groups.ts` agrupa por comité actual (`cic`: CREATED/CIC_OBSERVED/CIC_CORRECTED, `ciei`: CIEI_OBSERVED/CIEI_CORRECTED). La mayor barra usa `primary` verde HRL y rótulo Mayor; la otra, `warning` dorado `#F5CF38`. En empate positivo ambas son verdes sin rótulo; con ambos comités en cero se muestra un estado vacío, conservando el total. A 1482×711, cabecera (48px), encabezado/filtro (64px; personalizado hasta 132px), relleno del contenido (32px), KPIs (108px), separación (12px) y tarjeta (aprox. 200px) caben sin scroll; en móvil el contenido se apila. Se mantienen los cálculos: aprobados = FINALIZED, observados = protocolos que tuvieron alguna observación CIC o CIEI.
- La descarga Excel vive en `features/protocolos/components/ProtocolsListPage.tsx`, junto a `DateRangeFilter` mediante `action`, con leyenda del rango exportado; incluye los filtros de comité, etapa y búsqueda. El resumen contiene una sola tabla por las cuatro etapas y el detalle añade ESTADO al final. El dashboard muestra distribución y KPIs; `utils/dashboardReport.ts` y `dashboardReportColumns.ts` conservan la generación del reporte con ExcelJS.

- Los formularios usan `mode: 'onTouched'` y `reValidateMode: 'onChange'`. Los contenedores de formularios aplican `ignoreNonUserBlur` en captura; las salidas llevan `data-form-dismiss`. Los selectores solo marcan el campo al salir del disparador, no al cerrar su portal. El foco de los campos usa outline sólido de 2px hacia dentro, también con ratón y mientras el selector está abierto.

## Etapas y filtros de protocolos (F20)

- `stage` y `currentCommittee` son obligatorios en protocolos, resúmenes y detalles del investigador. Las únicas etiquetas visibles de estado son Creado (`CREATED`, neutral), Sin observación (`CLEAR`, azul), Observado (`OBSERVED`, rojo) y Finalizado (`FINALIZED`, verde), centralizadas en `protocol-status.ts`. El `status` interno conserva los permisos y la lógica del flujo; solo auditoría lo traduce a etapas.
- Los listados administrativo e investigador comparten filtros de comité y etapa, enviados al servidor también al buscar. CIC ofrece Creado, Sin observación y Observado; CIEI ofrece Sin observación, Observado y Finalizado. Un cambio reinicia la página y elimina etapas incompatibles. La búsqueda del investigador mantiene el límite de 100 y el filtrado local; sin búsqueda pagina en servidor.
- La cabecera de detalle usa `stage` y `currentCommittee` de la respuesta. Sin comité mantiene el verde, muestra el rótulo grande CONCLUIDO (28px/56px, `aria-hidden`) y el texto `sr-only` dice «Comité actual: Concluido»; el badge de la columna Comité muestra «Concluido». Es un valor de comité, no un quinto estado. Los avisos del investigador se derivan de `stage`.
- Excel aplica fechas, búsqueda, comité y etapa (CIEI incluye finalizados), presenta un único resumen por las cuatro etapas contado desde el detalle filtrado y añade ESTADO al final de las columnas existentes. La distribución por comité del dashboard conserva su lógica.
