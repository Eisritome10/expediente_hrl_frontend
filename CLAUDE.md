## What this project is

`expediente_hrl_front` is the React + TypeScript admin panel for `expediente_hrl_api`, the REST API that tracks research protocols for Hospital Regional de Loreto (HRL). It replaces the legacy `investigahrl` PHP frontend. Catalog modules with UI are agreements, review-types (tipos de revisión), observation-types (tipos de observación), destinations, modalities, research-lines, institutions (with `UniversityFacultiesEditor`) and users. Researchers and faculties remain domain/API concepts without standalone pages; study design is a protocol field without a catalog page. `pages/researchers/` only holds an error-message helper. `pages/audit-logs/AuditLogsListPage.tsx` still exists but is **not routed anywhere** in `App.tsx` nor linked from `lib/navigation.ts` since the role refactor (commit `2c65dcf`) — dead code kept from the previous `OADI_ADMIN`-only audit screen; re-wire it under a `SUPERADMIN`-gated route or remove it rather than assuming it is reachable.

**This file documents the conventions actually implemented in `src/`.** The sibling backend is the source of truth for entity shapes, validation rules and `DomainErrorCode` values. Keep this frontend in sync with it.

## Stack and architecture

React 19, TypeScript and Vite; React Router for routing; `@tanstack/react-query` for server state; `react-hook-form`, Zod and `@hookform/resolvers` for forms. Other state is local React state. GSAP / `@gsap/react` and ExcelJS remain installed for animation and exports.

UI is `@hrl/core-ui`, pinned to `v1.11.0-redesign.6`, plus application pieces in `src/components/shared/`. No additional UI library or utility CSS framework is installed. Read the installed kit's README, `UI_CATALOG.md`, `design.md` and sources before using its API. Application-owned kit declarations are in `src/types/hrl-core-ui.d.ts`.

```
src/
  api/                  # typed apiFetch wrappers, including researchers and institution faculties
  app/                  # providers, RequireAuth, download context/provider
  pages/<resource>/     # lists, forms, details, searches and error-message helpers
  components/
    dashboard/          # protocol charts composed from kit primitives
    layout/             # CommandPalette
    shared/             # selectors, dialogs, notifications, auth and form adapters
      form/             # FormInput, FormSelect, FormTextarea, FormSwitch, FormCheckbox,
                        # FormCombobox and FormMultiCombobox
  layouts/              # AppShellLayout and RoleLayout
  hooks/                # React Query hooks, authentication, view mode and shared hooks
  schemas/              # Zod schemas and inferred input types
  types/                # domain/API/auth types and hrl-core-ui.d.ts
  lib/                  # notify, navigation, view mode and application helpers
  utils/                # dashboard report generation and columns
  styles/               # app.css, application classes prefixed ex-
  mocks/                # dashboard sample data
  App.tsx               # routes and access guards
  main.tsx              # tokens.css before styles/app.css
```

`AppShellLayout` renders kit `AppShell`, navigation, title/subtitle, breadcrumbs and account menu. Nav items use IDs with `navigate()`; breadcrumb interactions also navigate without reloading. `CommandPalette` uses kit `Dialog` and `Input` and opens with Ctrl/Cmd+K in the administrative view. `RoleLayout` wraps `/ajustes` in `AppShellLayout` and retains the current view mode. Theme is managed by `AppShell` with `themeKey="hrl.theme"`.

`UserRole` (`types/auth.ts`) is `'SUPERADMIN' | 'ADMIN' | 'CIC' | 'CIEI' | 'INVESTIGADOR'`; `SessionUser.role`/`roles` can also be `null`/absent for a legacy investigator account with no explicit role. This replaced the old `OADI_ADMIN | OADI_USER` pair (see `docs/informe-roles-y-contratos.md` and commits `2c65dcf`/`7af59bd`):
  - `SUPERADMIN` and `ADMIN` share the administrative panel (`AppShellLayout mode="admin"`, routes under `/`, `/protocolos`, catalogs, `/usuarios`); only `SUPERADMIN` reaches catalogs, `/usuarios` and the `/instituciones` family, while `ADMIN` additionally reaches `/protocolos/:id/editar` alongside `SUPERADMIN`.
  - `CIC` and `CIEI` are committee reviewers with their own shell (`AppShellLayout mode="committee"`) under `/comite`: `CommitteeHomePage` (counts from `GET /protocols/committee-summary`), `CommitteePendingPage` (the committee's protocol queue, reusing `useProtocolsList`), `/comite/tipos-observacion` (same `ObservationTypesPage` component as the admin catalog, filtered per committee by the `committee` column — rows with no `committee` are shared and not editable from here), and `/comite/:id` / `/comite/:id/editar` for review/edit scoped to the reviewer's protocols. `EthicsAssessmentDialog` (`pages/protocols/EthicsAssessmentDialog.tsx`) lets `CIEI` set `riskLevel` and `reviewTypeId` before a dictamen; `CommitteePendingPage` flags a protocol missing that assessment with a "Falta evaluación ética" badge instead of the normal status badge.
  - `INVESTIGADOR` (or a session with no role at all) is the investigator view, gated by `RequireAuth requirePerson`: staff must have `roles`/`role`, while an unlinked account can still reach the investigator view and see an unlinked-account notice if applicable.
`RequireAuth`'s `roles` check accepts either the legacy singular `user.role` or the newer `user.roles` array. `useViewMode` resolves the administrative/investigator view and persists it in session storage (`hrl.viewMode`) for `/ajustes`. `homePathForRole` sends `SUPERADMIN`/`ADMIN` to `/`, `CIC`/`CIEI` to `/comite`, and `INVESTIGADOR`/no-role sessions to `/mis-protocolos`.

## Per-entity template (catalog entities)

For an entity like `institution`:

| File | Responsibility |
|---|---|
| `api/institutions.ts` | Typed apiFetch calls for institutions and their nested faculties |
| `hooks/useInstitutions.ts` | Queries and mutations; invalidate relevant query keys and use notify |
| `schemas/institution.schema.ts` | Zod form schemas and inferred input types |
| `pages/institutions/InstitutionsListPage.tsx` | Kit DataTable, search, shared ListPagination and dialog triggers |
| `pages/institutions/InstitutionFormDialog.tsx` | Kit Dialog, react-hook-form and shared Form* controls |
| `pages/institutions/UniversityFacultiesEditor.tsx` | Faculty draft on creation; immediate faculty mutations on edit |
| `pages/institutions/institution-search.ts` | Client-side list filtering |
| `pages/institutions/institution-error-messages.ts` | Backend DomainErrorCode to Spanish user-facing messages |

Add matching error-message cases when backend failure codes change. Follow each module's permissions and domain rules; users and audit logs have their own flows.

## The `Protocol` module

Registration is a **guided multi-step wizard**:

```
pages/protocols/
  ProtocolsListPage.tsx / ProtocolDetailPage.tsx
  ProtocolWizardPage.tsx       # FormProvider, navigation, kit Steps and submit
  ProtocolEditPage.tsx         # full protocol editing and correction drafts
  MyProtocolsPage.tsx / MyProtocolDetailPage.tsx / MyCertificatesPage.tsx
  ProtocolReviewDialog.tsx / ProtocolCorrectDialog.tsx
  PendingObservationPanel.tsx / ObservationList.tsx / ProtocolReviewTimeline.tsx
  ProtocolJourney.tsx / ProtocolStatusBadge.tsx
  protocol-*.ts               # search, errors, statuses, labels and correction helpers
  steps/
    TipoRegistroStep.tsx      # Nuevo / Enmienda: FINALIZED original and prefill
    ExpedienteStep.tsx        # expediente, dates, title, institutional flag, location, destinations
    EquipoStep.tsx            # principal investigator, team and research lines
    InstitucionPagoStep.tsx   # composes InstitucionStep and PagoStep
    InstitucionStep.tsx       # institution, conditional faculty and modality
    PagoStep.tsx              # agreement or receipt; read-only modality fee
    HistoriaClinicaStep.tsx   # clinical histories, paid review and certificate
    DocumentacionStep.tsx     # documentation fields used by the editing flow
    ResumenStep.tsx           # summary; Editar calls goToStep
```

`ProtocolWizardPage` shares one react-hook-form instance (`FormProvider`) across steps using `schemas/protocol.schema.ts`. It tracks `maxStepReached` separately from the current index. Kit `Steps` takes `steps`, `active` and `onChange`; `goToStep(index)` allows free navigation to previously reached steps and rejects unreached steps. ResumenStep's Editar buttons use the same function. The app disables unreached step controls for keyboard access because the kit has no per-step disabled prop. The kit has no amber editing indicator; step colors do not change business state.

### Business rules implemented client-side (must match `protocol.rules.ts` in the backend)

- **Institucional vs. externo** (`ExpedienteStep.tsx`): the `isInstitutional` switch controls `executionLocation` and `destinationIds`. Institutional → `executionLocation` is fixed to the Hospital Regional institution's name and destinos (memos) apply. Non-institutional → `executionLocation` is free text, validated (`normalizeAlnum` in `protocol.schema.ts`) to reject any casing/spacing/hyphen variant of "Hospital Regional", and `destinationIds` is cleared and hidden entirely (not just disabled).
- **Facultad gated on institution type** (`InstitucionStep.tsx`): the Facultad field only renders when the selected Institución has `type: 'UNIVERSITY'` (see `Institution` in `types/entities.ts`); switching to a non-university institution clears `facultyId`.
- **Pago exonerado** (`PagoStep.tsx`, sección del paso "Institución y pago"): the amount is read-only and is the fee of the chosen modality; the receipt (BOLETA `B###-n`, FACTURA `F###-n`, correlativo hasta 8 dígitos; `lib/comprobante.ts`, espejo de `comprobante.util.ts` del backend) is required when not exonerated. The N° de expediente follows `\d{1,4}/\d{1,6}`. The step asks first whether the protocol is a convenio (`isAgreement`, which makes `agreementId` required and hides the payment fields; turning it off clears `agreementId`). A protocol with a convenio or an enmienda pays 0 and carries no receipt; the amount is preloaded with the modality fee and comes back to it when the exoneration is lifted. The review purpose/date are no longer asked for at registration.
- **Técnicas e Instrumentos** (`HistoriaClinicaStep.tsx`): a top-level `informedConsent` switch ("¿Cuenta con consentimiento informado?") is asked unconditionally first, then using clinical histories (`usesClinicalHistory`) and requiring a paid review (`requiresClinicalHistoryReview`) are separate switches. The review amount is fixed (`HC_REVIEW_FEE`, S/ 50, read-only) and its receipt applies only when review is required. The certificado de buenas prácticas is asked (and sent) when clinical histories are used. Constancia ética and departamento dirigido are no longer captured at registration (legacy data is still shown in the detail when present). The CIEI evaluates the certificate but its absence never blocks finalizing.
- **Modalidad según institucional** (`InstitucionStep.tsx`): when the protocol is institutional the extrainstitucional modality is not offered (and a previous choice is cleared); only pregrado/posgrado remain.
- **No overlapping team roles** (`EquipoStep.tsx`): `principalInvestigatorId` is excluded from the `teamOptions` passed to the coinvestigadores/asesores `MultiCombobox`, and advisor options also exclude selected coinvestigadores, preventing overlapping team roles.

If the backend adds or changes a rule in `protocol.rules.ts`, mirror it here — check `expediente-backend/CLAUDE.md`'s "Protocol" and "ProtocolReview" sections and the corresponding `Protocol*Exception` classes for the current source of truth, then add/update the matching `case` in `protocol-error-messages.ts` for any new `DomainErrorCode`.

## Shared UI and styling conventions

- Use kit primitives: `AppShell`, `LoginScreen`, `DataTable`, `Dialog`, `Button`, `Input`, `Steps`, `Stack`, `Grid`, `Card` and `PageActions`. Page titles and breadcrumbs belong to AppShell; actions use PageActions. `ProtocolStatusChart` uses `Ranking`; `ProtocolStatusDonut` uses `SplitBar`.
- Own styles go in `src/styles/app.css`, prefixed `ex-`, with token values (`var(--...)`) for colors, spacing, radii, shadows and typography. Load `@hrl/core-ui/tokens.css` first. Do not use utility CSS classes, `cn()` or `clsx()`.
- Icons use `<Icon name="sh-..." />`; `AppProviders` mounts `IconSprite`. Keep a `// GAP-ICON: <original> -> <substitute>` comment where a substitute is needed.
- Do not handwrite native HTML where the kit has an equivalent. Necessary native markup must have an `hrl-nativo: motivo` comment. `FormTextarea` is the permanent multiline exception because the kit has no textarea.
- Shared `Combobox` / `MultiCombobox` implement searchable single/multiple selection over kit Dialog and Input. Always pass a descriptive `label`. MultiCombobox includes selected chips. Both manage focus and capture Escape on the topmost dialog, stopping propagation so the parent stays open; preserve this when nesting dialogs.
- Mount kit Dialog conditionally (`{open && <Dialog ... />}`). It takes `title`, `onClose` and optional `maxWidth`, not an `open` prop. Shared wrappers accepting open return null when closed. `SharedDialogBody` in ConfirmDialog.tsx adds focus containment/restoration and close handling, including blocking downloads. Kit Dialog listens for Escape on window and does not trap focus itself. Its initial-focus heuristic skips the dialog's own close button (`hrl-modal__cerrar`) when nothing else has `autoFocus`, so the focus ring doesn't land on the X the instant a buttons-only dialog opens.
- `ConfirmDialog` handles confirmation; `RadioCardGroup` supplies described radio choices; `DownloadOverlay` supplies blocking download feedback; `ListPagination` combines kit pagination with server counts; `DateRangeFilter` uses two kit date inputs; `FormAlert` displays form-level errors.
- `AuthScreen` composes the kit facade for password recovery/reset, email confirmation and forced password change. LoginPage uses LoginScreen directly.
- `src/lib/notify.ts` supplies `notify.success` / `notify.error`: FIFO notices, updated in place when IDs match. `NotifyHost` in AppProviders renders the current success with kit Toast or the error with `NotifyErrorToast` (`role="alert"`). The success toast's close button uses a fixed white tint (`rgba(255,255,255,…)`), not `--foreground`/`--primary-foreground`: the kit's toast pill (`--toast-bg`) never lightens with the theme, so in light mode `--foreground` matched `--toast-bg` exactly and made the icon invisible on hover. `ForcedPasswordChangePage`/`ResetPasswordPage`/`SettingsPage`'s password-change flow skip `notify.success` on save because the screen navigates away immediately after.
- Catalog list rows color their `IconButton` row actions: `.ex-catalog-delete` (red, `var(--danger-text)`) for eliminar, `.ex-catalog-edit` (amber, `var(--warning-text)`) for editar, in `styles/app.css`. Both selectors are scoped under `.hrl-nuevo`/`.hrl-portal` to match the kit's own `.hrl-iconbtn` specificity, since `tokens.css` isn't always guaranteed to load before `app.css` in dev.
- Operation confirmation (`src/lib/operation-confirmation.ts` + `OperationConfirmationHost` in `components/shared/`) is scoped to **destructive/critical actions only**: any `DELETE` and a review dictamen (`POST .../reviews`). Everything else (create/update) relies on the screen's own "Guardar" affordance or its own `ConfirmDialog`, so `apiFetch` callers that already show their own confirmation pass `{ skipConfirm: true }` to avoid a double prompt — `confirmOperation` is otherwise invoked from inside `apiFetch` before every request. It no longer infers activar/desactivar from the request body (edit payloads always carry `status`, which used to fire on any edit).

## Verification and commands

Available scripts: `npm run dev`, `npm run dev:tunnel`, `npm run preview`, `npm run lint`, `npm run build` and `npm run kit:doctor`. There is no test script or test runner. Standard verification:

```bash
npm run lint && npm run build
npx hrl-core-ui doctor --strict
```

Lint runs oxlint; build runs `tsc -b && vite build`. Strict doctor must report zero errors and warnings. Do not start a server or add ad hoc test scripts for a documentation-only batch.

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
4. **New searchable list field anywhere in the app** — use `Combobox` (single) or `MultiCombobox` (multi), never a native `<select>` or a bespoke dropdown. Pass a descriptive `label`.
5. **New step or field in the Protocolos wizard** — add it under `pages/protocols/steps/`, wire it into `ProtocolWizardPage`'s step list, and if it encodes a business rule, verify it against `protocol.rules.ts` in `expediente_hrl_api` first — the two must never diverge silently (the backend is authoritative; the frontend check is a UX convenience, not a substitute for the backend's validation).
6. **Any new modal** — use `Dialog` from `@hrl/core-ui`, mount it conditionally and set `maxWidth` with tokens when needed. Reuse `SharedDialogBody` for focus and close handling and the shared selectors for nested searchable fields.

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

- Una institución tiene un tipo (`InstitutionType`: Hospital, Universidad, Otra; `pages/institutions/institution-types.ts`). Hospital y Otra llevan nombre y abreviatura. Universidad abre `UniversityFacultiesEditor` en `InstitutionFormDialog`: al crear, las facultades son un borrador guardado tras crear la institución; al editar, cada alta/baja se guarda al instante.
- Las facultades pertenecen a una universidad y se gestionan mediante `/institutions/:institutionId/faculties`, `useInstitutionFaculties`, `useCreateInstitutionFaculty` y `useDeleteInstitutionFaculty`. No hay formulario ni página independiente de facultades. Institución y pago carga solo las de la universidad elegida y limpia la facultad al cambiar de institución.

## Alta de usuarios con RENIEC

- `UserFormDialog` consulta el DNI al crear con `useReniecLookup` → `GET /researchers/lookup/:dni` cuando tiene 8 dígitos. Autocompleta nombres y apellidos de solo lectura; si falla y no es duplicado, permite ingresarlos manualmente con el aviso de `getReniecLookupMessage`. Un DNI registrado bloquea el alta y muestra el error. Correo y teléfono son manuales. `EquipoStep` selecciona investigadores existentes, sin formulario de alta independiente.

## Recuperación de contraseña y correo obligatorio

- El login enlaza a `/recuperar-contrasena` (`ForgotPasswordPage` → `useRequestPasswordReset` → `POST /auth/forgot-password`) y el enlace del correo abre `/restablecer-contrasena?token=…` (`ResetPasswordPage` → `useConfirmPasswordReset` → `POST /auth/reset-password`). La confirmación de la solicitud es siempre genérica (no revela si el correo existe) y los errores del reset se traducen con `getPasswordResetErrorMessage` (`PASSWORD_RESET_TOKEN_INVALID`/`PASSWORD_RESET_TOKEN_EXPIRED`), que además ofrece pedir un enlace nuevo.
- El correo electrónico es **obligatorio** en `User` y en `Researcher` (`email: string` en `types/entities.ts` y `emailSchema` obligatorio en `schemas/user.schema.ts` y `schemas/researcher.schema.ts`). `UserFormDialog` lo pide al crear y al editar (solo lectura cuando está vinculada a un investigador: el propio usuario lo cambia desde Ajustes).
- Los correos de backfill (`legacy-…@hrl.local`) existen en BD pero no reciben el mail de recuperación: en cuentas sin investigador vinculado el admin los corrige desde `UserFormDialog`; en un investigador, el propio investigador lo cambia desde Ajustes.

## Flujo del investigador (modo `researcher`)

- `RequireAuth` acepta `roles` (`UserRole[]`, hoy `SUPERADMIN | ADMIN | CIC | CIEI | INVESTIGADOR`) y `requirePerson`; un rol no permitido vuelve a su inicio (`homePathForRole`). Las cuentas `INVESTIGADOR` o sin rol van a `/mis-protocolos`; `SUPERADMIN`/`ADMIN` van a `/` y pueden alternar al modo investigador con `useViewMode` cuando también tienen un investigador vinculado.
- `AppShellLayout mode="researcher"` (con navegación lateral) + `MyProtocolsPage` consumen `GET /protocols/mine` (`useMyProtocolsList`, tipo `ProtocolSummary`): solo lectura, con estado y una línea de qué hacer según `ProtocolStatus`. El endpoint solo pagina, así que buscar/filtrar trae hasta 100 y filtra en cliente.
- `MyProtocolDetailPage` (`/mis-protocolos/:id`, `GET /protocols/mine/:id`, `useMyProtocol`): comité actual, enmienda, observación pendiente por tipo y el historial, todo de solo lectura y sin revisor ni montos. Un protocolo ajeno (404) y una cuenta sin vincular (403) se muestran como avisos.
- `MyCertificatesPage` (`/mis-constancias`) lista y descarga constancias propias.
- `RESEARCHER_ACCOUNT_NOT_LINKED` (403) se muestra como aviso, no como error.
- Los estados de protocolo viven en `pages/protocols/protocol-status.ts`; `ProtocolStatusBadge` solo renderiza.

## Autenticación por correo, Ajustes y cambio forzado de contraseña

- El login es **solo por correo**: `LoginPage` adapta el `username` de `LoginScreen` a `email`, valida con react-hook-form/Zod y envía `POST /auth/login { email, password }`. Ya no se acepta usuario ni DNI.
- `User.username` ahora es siempre igual al correo. `UserFormDialog` ya no pide "Usuario" ni al crear ni al editar (`CreateUserInput` sin `username`); `AppShellLayout` usa `getUserDisplayName` y el correo en el menú de cuenta.
- `SessionUser.mustChangePassword` (opcional) marca la contraseña temporal pendiente. `useAuth` expone `refreshSession()`, que relee `GET /auth/profile` y actualiza la sesión guardada; al montar sincroniza una sola vez si hay usuario y token guardados (cubre sesiones creadas antes de esta migración, que no traían el flag). `RequireAuth` redirige a `/cambiar-contrasena-obligatorio` (`FORCED_PASSWORD_CHANGE_PATH` en `lib/role-home.ts`) cuando el flag está activo y la ruta actual no es esa (único destino permitido, sin bucle); en esa ruta puntual no evalúa `roles`, y la ruta monta `ForcedPasswordChangePage` con `AuthScreen` dentro de `RequireAuth`. El flag **no se impone server-side**: es solo UX, el backend no bloquea los demás endpoints.
- `/ajustes` (`pages/settings/SettingsPage.tsx`) es compartida por personal OADI e investigadores: `layouts/RoleLayout.tsx` monta `AppShellLayout` y `useViewMode` conserva la última vista. Se llega desde el menú de cuenta de `AppShell`; `NAV_SETTINGS` vive en `lib/navigation.ts` y **no** aparece en el sidebar. Pestañas del kit con tarjetas:
  - **Cuenta**: nombre completo, correo y rol, de solo lectura (`useOwnProfile` → `GET /auth/profile`).
  - **Contraseña**: actual + nueva + confirmación con `react-hook-form` y `changePasswordSchema`, con validación en vivo y checklist de requisitos; la política fuerte vive en `lib/password-policy.ts` (`STRONG_PASSWORD_REGEX`/`STRONG_PASSWORD_MESSAGE`), espejo del backend. Al guardar llama `POST /auth/change-password` y después `refreshSession()` para limpiar el flag.
  - **Correo**: doble opt-in y **sin pedir la contraseña actual**; solo dispara `POST /auth/request-email-change { email }` y confirma "te enviamos un enlace…". Al confirmar solo cambia el correo: la contraseña y la sesión se mantienen, sin avisos por rol.
  - Ajustes ya no tiene lógica por el flag: siempre muestra las tres tarjetas (Cuenta, Contraseña, Correo) y la de Contraseña sigue pidiendo la actual.
- `/cambiar-contrasena-obligatorio` (`pages/auth/ForcedPasswordChangePage.tsx`) es la pantalla del cambio obligatorio: solo nueva contraseña + confirmación (checklist en vivo duplicada de `PasswordCard`, aceptada) y un único botón "Cerrar sesión"; sin accesos al resto del panel. Usa `useForceChangeOwnPassword` → `POST /auth/force-change-password` (sin contraseña actual). Guardia anti-bucle: si `!mustChangePassword` redirige al inicio del rol (`homePathForRole`). Tras el éxito llama a `notify.success`, hace logout y navega a `/login`; `LoginPage` aterriza ahí cuando el login devuelve el flag.
- `/confirmar-correo?token=…` (`pages/auth/ConfirmEmailChangePage.tsx`, ruta pública) confirma al montar con `POST /auth/confirm-email-change { token }`, una sola vez (protegido contra el doble montaje de StrictMode). La respuesta solo trae `{ message }`: el cambio solo afecta al correo y ni la contraseña ni la sesión se tocan, así que con sesión se refresca (`refreshSession()`) y se navega a `/ajustes`, y sin sesión se va a `/login`. Token ausente, inválido, usado o vencido se explican con `getConfirmEmailChangeErrorMessage`.
- El admin **no puede cambiar el correo de un investigador vinculado**: `UpdateResearcherInput` no incluye `email` y `UserFormDialog` lo muestra de solo lectura al editar una cuenta vinculada (hint "El usuario cambia su correo desde Ajustes"). El alta pide correo; la contraseña temporal generada por el backend debe cambiarse en el primer ingreso.
- Códigos de error nuevos y dónde se traducen (todo en `pages/auth/auth-error-messages.ts`):
  - `getChangePasswordErrorMessage`: `INVALID_CURRENT_PASSWORD`, `NEW_PASSWORD_SAME_AS_CURRENT`.
  - `getEmailChangeErrorMessage`: `EMAIL_CHANGE_SAME_EMAIL`, `USER_EMAIL_ALREADY_EXISTS`, `EMAIL_CHANGE_TOO_SOON`, `EMAIL_CHANGE_UNAVAILABLE`.
  - `getConfirmEmailChangeErrorMessage`: `EMAIL_CHANGE_TOKEN_INVALID`, `EMAIL_CHANGE_TOKEN_EXPIRED`.

## Formularios: piezas compartidas

- Los adaptadores `components/shared/form/Form*` usan `useController` de react-hook-form: `FormInput`, `FormSelect`, `FormSwitch` y `FormCheckbox` envuelven controles del kit; `FormCombobox` y `FormMultiCombobox` envuelven los selectores compartidos. Conservan useForm, FormProvider, zodResolver y las mutations del módulo.
- `FormKitControl` enlaza foco, blur y atributos del control real porque Input del kit no propaga todos los atributos ni refs. Los adaptadores conservan etiquetas, hints, errores, ARIA y conversión numérica. `FormTextarea` usa textarea nativo marcado como excepción y `FormControlMessages` para mensajes.
- El error del servidor del formulario va en `FormAlert`; los avisos globales pasan por `notify`. El aspecto y los estados de controles usan tokens del kit y clases ex- en app.css.

## Flujo de observaciones (detalle de protocolo)

- Un protocolo `*_OBSERVED` abre con `PendingObservationPanel`: observaciones agrupadas por tipo (`ObservationList`), comité, fecha, autor (solo en la vista admin) y el botón "Corregir observación" (única entrada a la corrección). El historial (`ProtocolReviewTimeline`) va justo debajo y marca esa entrada como pendiente en vez de repetir el texto. Las observaciones de dictámenes antiguos (sin tipo) se muestran como "General".
- `ProtocolReviewDialog`: el resultado se elige con `RadioCardGroup` (cada opción explica su consecuencia; "Finalizar" solo aparece deshabilitado mientras haya una observación del CIEI pendiente de corregir). Al elegir "Observar" siempre hay una observación lista, con el tipo "Otro" por defecto (`useFieldArray`; las filas sin texto se descartan, una fila con texto pero sin tipo marca error con `setError`). El CIEI que finaliza establece el nivel de riesgo y el tipo de revisión; si el protocolo requiere HC y no tiene certificado se le avisa, pero no se bloquea la finalización. El error del servidor va en `FormAlert`.
- `ProtocolCorrectDialog` muestra las observaciones y, por defecto, solo un comentario opcional de la corrección: muchas correcciones son cambios internos fuera del sistema. "Mostrar campos corregibles" abre título, lugar de ejecución, pago (si no está exonerado; el monto es de solo lectura) y certificado (si hay HC). El comentario se envía como `correctionComment`, queda en el historial (`protocol.corrections`) y se ve en la línea de tiempo del admin y del investigador. Un campo vacío de pago se envía como `null` para limpiarlo.
- `ProtocolCorrectDialog` también permite editar el protocolo completo en `ProtocolEditPage`, conservando el borrador de corrección y el comentario al volver.
- Etiquetas de comité, resultado y tipo de observación: `pages/protocols/protocol-review-labels.ts`.

## Dashboard (`/`)

- 5 KPIs en una sola grilla a ancho completo (`Grid columns={5}`, `pages/dashboard/DashboardPage.tsx`): total de protocolos, Comunidad Científica (investigadores), Instituciones Aliadas, aprobados por ambos comités y observados. Cada `StatCard` lleva un `info` con `Tooltip` (`kpiInfo`) que explica qué cuenta exactamente. Los KPIs de protocolos/investigadores muestran su crecimiento trimestral (`quarterGrowthNote`/`quarterGrowthTrend`, actual vs. trimestre anterior) en vez de un ícono estático; el de instituciones muestra el desglose por tipo (`institutionBreakdownNote`, `institution-types.ts`) en singular cuando hay solo una del tipo.
- `useDashboardStats.ts`: `useResearcherStats` llama `GET /researchers/stats` (`api/researchers.ts`, `{ total, quarterGrowth: { current, previous } }`); `useInstitutionStats` pide el total más un conteo por cada `InstitutionType` en paralelo y los reduce a `{ total, byType }`. Ya no hay un `useResearcherCount`/`useInstitutionCount` simples de `meta.total`.
- `DateRangeFilter` (`components/shared/`) usa un `SegmentedControl` del kit con tres presets — Trimestre actual (rango vacío), Año `<actual>` (1 ene–31 dic) y Personalizado (abre los dos `Input kind="date"` de antes) — en vez del botón "Usar trimestre actual". El preset activo es estado propio del control (`resolvePreset`), porque un rango vacío y "trimestre actual" son indistinguibles desde el valor publicado.
- `ProtocolStatusOverview` (`components/dashboard/`, reemplaza a `ProtocolStatusTimeline` + `ProtocolStatusDonut`) es el único gráfico de distribución: tres `GaugeArc` (CIC / CIEI / Finalizados, vía `protocol-status-groups.ts`'s `groupKeyForStatus`) para la lectura por área, más un `Ranking` con una barra por los 6 `ProtocolStatus` exactos. `PROTOCOL_STATUS_GROUPS` agrupa por comité actual (`cic`: CREATED/CIC_OBSERVED/CIC_CORRECTED, `ciei`: CIEI_OBSERVED/CIEI_CORRECTED, `finalized`: FINALIZED) en vez de la agrupación anterior "en curso"/"observados", que mezclaba ambos comités.
- El botón de descarga del reporte Excel vive dentro de la fila de `DateRangeFilter` (prop `action`) con una leyenda del rango exacto exportado (`Del … al …`, `formatDisplayDate`) debajo.

<!-- hrl-core-ui:inicio -->
<!-- Generado por `npx hrl-core-ui init` y refrescado por `npx hrl-core-ui upgrade`. No lo edites: lo que sea de este proyecto va fuera de estas marcas. -->

## Sistema de diseño (`@hrl/core-ui` v1.11.0-redesign.6)

El sistema de diseño **no vive en este repositorio**: es el paquete `@hrl/core-ui`,
fijado a un tag en `package.json`. Este proyecto es un consumidor.

- Contrato completo para modificar el kit: `node_modules/@hrl/core-ui/design.md`.
  Catálogo de componentes: `node_modules/@hrl/core-ui/UI_CATALOG.md`. Léelos antes de
  crear un componente.
- Si falta un componente, un token o un icono, **se pide en el repositorio del kit**,
  se publica una versión y aquí se sube el tag. No se copia ni se edita aquí:
  `node_modules` se pierde en cada instalación.
- Importa solo de `@hrl/core-ui` y de `@hrl/core-ui/tokens.css`; nunca por una ruta
  interna. `tokens.css` se carga **antes** que los estilos de la aplicación.
- Sin HTML nativo con contraparte en el kit: `<button>` → `Button`/`IconButton`;
  `<input>`/`<select>`/`<textarea>` → `Input`; `<table>` → `DataTable`/`PaginatedTable`;
  modales → `Dialog`/`DetailDialog`; `title="…"` como tooltip → `Tooltip`; menús →
  `DropdownMenu`; `alert()`/`confirm()` → `Dialog`/`Toast`.
- Sin valores arbitrarios: colores, radios, sombras y tamaños de fuente salen de
  tokens (`var(--…)`), nunca escritos como literal.
- Los iconos salen solo de `<Icon name="sh-…" />`.
- La API del kit está en inglés; el código de la aplicación, sus comentarios y sus
  textos, en español.

Comprobar que la integración sigue sana: `npx hrl-core-ui doctor`.
Actualizar el kit: `npx hrl-core-ui upgrade vX.Y.Z` (cambia el tag, instala sin subir
otras dependencias, muestra el CHANGELOG y revisa el proyecto).
<!-- hrl-core-ui:fin -->
