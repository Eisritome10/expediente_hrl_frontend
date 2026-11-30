# expediente_hrl_front

Panel de administración para el seguimiento de protocolos de investigación del Hospital Regional de Loreto (HRL), construido con React + TypeScript + Vite. Consume la API REST de [`expediente_hrl_api`](../expediente-backend) (NestJS + Prisma) — ver [CLAUDE.md](CLAUDE.md) para las convenciones de arquitectura seguidas en todo el código.

## Descripción

`expediente_hrl_front` reemplaza al frontend PHP del sistema legado (`investigahrl`) y sirve tres audiencias distintas desde la misma SPA, con rutas y menú separados por rol:

- **Personal administrativo** (`SUPERADMIN` / `ADMIN`): gestiona los catálogos base, usuarios y el ciclo completo de los protocolos (alta, edición, seguimiento).
- **Comité** (`CIC` / `CIEI`): revisa y dictamina los protocolos de su área desde un panel propio (`/comite`).
- **Investigador** (`INVESTIGADOR` o cuenta sin rol vinculada a un investigador): consulta de solo lectura de sus propios protocolos y constancias (`/mis-protocolos`).

## Stack técnico

- **Framework:** React 19 + TypeScript, compilado con [Vite](https://vitejs.dev/) 8
- **Diseño:** primitivas locales shadcn/ui + Radix en `src/components/ui/`, Tailwind CSS 4 con `@tailwindcss/vite`, utilidades `cn()` y composiciones en `src/components/shared/`. `components.json` configura new-york, variables CSS, slate y Lucide; los tokens y preflight están en `src/index.css`. Dirección Swiss UI: esquinas rectas, superficies sin bordes/sombras decorativos, tipografía compacta Geist/Geist Mono, foco visible y tema claro/oscuro (`data-theme`, clave `hrl.theme`). Ver [CLAUDE.md](CLAUDE.md).
- **Enrutamiento:** `react-router-dom` v7
- **Datos remotos:** `@tanstack/react-query` v5 sobre un cliente `fetch` propio (`src/api/client.ts`) con refresco automático de access token y una confirmación global acotada a acciones destructivas (`src/lib/operation-confirmation.ts`)
- **Formularios:** `react-hook-form` + `zod` v4 (vía `@hookform/resolvers`), adaptadores `Form*` sobre Field y controles locales; fechas con DatePicker / react-day-picker
- **Tablas:** `@tanstack/react-table` con DataTable, DataTableToolbar, DataTableRowActions y DataTablePagination compartidos
- **Animación:** [GSAP](https://gsap.com/) (`gsap`, `@gsap/react`) para transiciones de página, modales y pasos del wizard
- **Notificaciones:** `notify.success` / `notify.error` (`src/lib/notify.ts`) sobre Sonner, con `Toaster` global en `AppProviders`, cierre accesible y actualización por `id`
- **Iconos:** componentes de `lucide-react`; los botones sin texto llevan `aria-label`
- **Exportación:** `exceljs` para el reporte Excel de protocolos
- **Lint:** `oxlint`

No hay script npm de tests ni framework de pruebas adicional configurado; `test/pending-reviews.test.mjs` se ejecuta con el runner integrado de Node.

## Estado actual del proyecto

### Módulos implementados

| Módulo | Ruta(s) | Rol(es) | Descripción |
|---|---|---|---|
| Autenticación | `/login` | — | Login **solo por correo** (`POST /auth/login`); sesión con access + refresh token. Cambio de contraseña forzado en el primer ingreso (`/cambiar-contrasena-obligatorio`), recuperación de contraseña (`/recuperar-contrasena`, `/restablecer-contrasena`) y confirmación de cambio de correo con doble opt-in (`/confirmar-correo`). |
| Dashboard | `/` | `SUPERADMIN`, `ADMIN` | 5 KPIs con tooltip y crecimiento trimestral (protocolos, comunidad científica, instituciones aliadas, aprobados, observados), filtro de fechas con presets (mes/trimestre/año/personalizado) y gráfico de distribución por área y por estado. Datos reales sobre `/protocols/report`, `/researchers/stats` e `/institutions`; ya no usa mocks. |
| Protocolos | `/protocolos`, `/protocolos/nuevo`, `/protocolos/:id`, `/protocolos/:id/editar` | `SUPERADMIN`, `ADMIN` (editar también `ADMIN`) | Listado, wizard de registro multi-paso (nuevo o enmienda), detalle, edición completa y corrección de observaciones sobre `/protocols`. |
| Comité | `/comite`, `/comite/protocolos`, `/comite/:id`, `/comite/:id/editar`, `/comite/tipos-observacion` | `CIC`, `CIEI` | Panel propio del comité: resumen, cola de protocolos pendientes del área, detalle/edición con dictamen (aprobar, observar, corregir) y evaluación ética (riesgo + tipo de revisión, exclusiva de `CIEI`). |
| Mis protocolos / constancias | `/mis-protocolos`, `/mis-protocolos/:id`, `/mis-constancias` | `INVESTIGADOR` (o cuenta sin rol vinculada) | Consulta de solo lectura de los protocolos propios, su historial de revisión y descarga de constancias. |
| Instituciones | `/instituciones` | `SUPERADMIN` | CRUD sobre `/institutions`; para instituciones de tipo Universidad gestiona también sus facultades anidadas (`/institutions/:id/faculties`). |
| Destinos | `/destinos` | `SUPERADMIN` | CRUD sobre `/destinations` (memos institucionales). |
| Modalidades | `/modalidades` | `SUPERADMIN` | CRUD sobre `/modalities` (pregrado, posgrado, extrainstitucional y su tarifa). |
| Convenios | `/convenios` | `SUPERADMIN` | CRUD sobre `/agreements`, usados para exonerar el pago de un protocolo. |
| Tipos de observación | `/tipos-observacion`, `/comite/tipos-observacion` | `SUPERADMIN` (catálogo), `CIC`/`CIEI` (los propios de su comité) | CRUD sobre `/observation-types`; los tipos sin comité asignado son compartidos y no editables desde el comité. |
| Tipos de revisión | `/tipos-revision` | `SUPERADMIN` | CRUD sobre `/review-types` (expedita/completa), usados en la evaluación ética del `CIEI`. |
| Líneas de investigación | `/lineas-investigacion` | `SUPERADMIN` | CRUD sobre `/research-lines`. |
| Usuarios | `/usuarios` | `SUPERADMIN` | CRUD sobre `/users`, con autocompletado de datos desde RENIEC al crear por DNI y vínculo opcional a un investigador. |
| Ajustes | `/ajustes` | cualquier sesión | Pantalla compartida por personal y comité/investigadores: datos de cuenta, cambio de contraseña y cambio de correo con doble opt-in. |

Investigadores y facultades siguen siendo conceptos de dominio sin página de catálogo independiente: se gestionan desde el alta de usuarios (RENIEC) y desde el editor anidado de instituciones, respectivamente.

### Pendiente / notas

- `pages/audit-logs/AuditLogsListPage.tsx` existe en el código pero **no está enrutado** en `App.tsx` ni enlazado en el menú desde el refactor de roles: queda pendiente volver a exponerlo (p. ej. bajo `SUPERADMIN`) o retirarlo.
- No hay endpoint ni UI de auditoría activos mientras ese módulo permanezca desconectado.

## Reglas de negocio del módulo de Protocolos

El wizard de registro (`src/features/protocolos/components/ProtocolWizardPage.tsx` + `src/features/protocolos/components/steps/`) refleja las reglas de dominio definidas en el backend (`protocol.rules.ts`); el detalle completo, incluidas las excepciones y casos límite, está en la sección "The `Protocol` module" de [CLAUDE.md](CLAUDE.md). En resumen:

- **Institucional vs. externo**: si el protocolo es institucional, se ejecuta en el Hospital Regional de Loreto y los destinos (memos) aplican; si no, el lugar de ejecución es texto libre (validado para que no contenga ninguna variante de "Hospital Regional") y los destinos se ocultan.
- **Facultad condicionada al tipo de institución**: la facultad solo se muestra si la institución elegida es de tipo Universidad.
- **Pago y convenio**: el monto depende de la modalidad elegida, exonerado por convenio o enmienda; cuando corresponde pagar, se exige un comprobante (boleta/factura) con formato validado.
- **Historia clínica y consentimiento informado**: uso de historias clínicas, revisión pagada (con monto fijo), certificado de buenas prácticas y consentimiento informado se capturan como switches independientes.
- **Roles del equipo sin solapamiento**: un mismo investigador no puede ser a la vez investigador principal y coinvestigador/asesor del mismo protocolo.
- **Revisión y corrección**: el comité dictamina (aprobar, observar con observaciones tipadas, o finalizar con evaluación ética previa del `CIEI`); el investigador o el personal corrige las observaciones pendientes desde el detalle del protocolo.

Los mensajes de error de dominio que devuelve la API se traducen a español por módulo (`*-error-messages.ts`, mismo patrón en cada catálogo y en protocolos/auth).

## Componentes de selección (Combobox / MultiCombobox)

Los campos de selección con búsqueda usan `src/components/shared/Combobox.tsx` (selección única) o `MultiCombobox.tsx` (múltiple), construidos sobre Popover modal de Radix y Command/cmdk. Ambos muestran un buscador; el múltiple incluye chips removibles. Conservan navegación por teclado, foco y alta anidada mediante `onCreateNew`; deben recibir un `label` descriptivo. Los adaptadores `FormCombobox` / `FormMultiCombobox` los conectan a react-hook-form; `FormSelect` usa Select para opciones fijas sin búsqueda. `FormInput type="date"` usa DatePicker con calendario en español y valor ISO.

## Estructura de UI y rutas de código

- Protocolos vive en `src/features/protocolos/{components,schemas,hooks}`. Sus helpers de estado, errores, búsqueda, borradores y correcciones están en `components/`, y los pasos en `components/steps/`. Los clientes siguen en `src/api/protocols.ts` y `protocol-reviews.ts`, los tipos compartidos en `src/types/` y el comprobante en `src/lib/comprobante.ts`.
- Los demás módulos conservan `src/pages/<recurso>/`, `src/hooks/` y `src/schemas/`. Investigadores solo tiene un helper de errores en `pages/researchers/`; auditoría sigue sin ruta.
- `src/layouts/AppShellLayout.tsx` compone Sidebar, cabecera, breadcrumbs y contenido centrado `max-w-6xl`. `PageActions` publica acciones en la cabecera. El logo `/icono-hrl.png` y el nombre "Hospital Regional de Loreto · OADI" identifican sidebar y login.
- Registro (`/protocolos/nuevo`) y edición (`/protocolos/:id/editar`, `/comite/:id/editar`) usan `src/components/layout/FocusLayout.tsx`, fuera de los shells y con las mismas guardas: sin Sidebar ni búsqueda global, con main desplazable y pie de acciones visible.
- El registro usa FormStepper con 8 pasos en 4 bloques y autoguardado local del borrador (400 ms). AutosaveBadge informa guardado, pausa o fallo. Salir permite seguir editando, guardar borrador y salir o descartar con confirmación. La edición usa 6 pasos y confirma la salida con cambios sin guardar; no tiene autoguardado.
- Formularios modales compartidos: `FormDialog` compone Dialog/Sheet con tamaños, foco y scroll; `ConfirmDialog` usa AlertDialog. `FormAlert` presenta errores de formulario, Alert avisos de pantalla y Skeleton estados de carga. Los avisos globales usan `notify` sobre Sonner.

## Configuración del entorno

```bash
cp .env.example .env
```

| Variable | Descripción | Default |
|---|---|---|
| `VITE_API_URL` | URL base de la API (incluye el prefijo `/api/v1`). En desarrollo se deja como ruta relativa y el dev server de Vite la reenvía al backend local (`server.proxy` en `vite.config.ts`, hoy apuntando a `http://localhost:3002`); en producción debe apuntar a la URL pública de la API o configurarse vía proxy del hosting. | `/api/v1` |

No existe validación de entorno en build time: si `VITE_API_URL` no está definida, el cliente cae a `http://localhost:3000/api/v1` (`src/api/client.ts`).

## Instalación

```bash
npm install
```

## Ejecutar el proyecto en desarrollo

```bash
npm run dev
```

Requiere que `expediente_hrl_api` esté corriendo (puerto configurado en `vite.config.ts`, hoy `3002`) con `CORS_ORIGIN` incluyendo el origen de este dev server si no se usa el proxy de Vite (por defecto `http://localhost:5173`).

```bash
npm run dev:tunnel
```

Levanta el dev server aceptando hosts de túneles ngrok (`.ngrok-free.app`, `.ngrok.app`, etc.) para probar desde un celular contra el mismo backend local, reenviando `/api` por el proxy.

## Build de producción

```bash
npm run build   # tsc -b && vite build
npm run preview # sirve el build de dist/ localmente
```

El build es estático (`dist/`); se despliega en cualquier hosting de archivos estáticos configurando `VITE_API_URL` en tiempo de build hacia la URL pública de la API. El `Dockerfile` usa Node 22 Alpine para `npm ci` y el build, recibe `VITE_API_URL` como argumento y sirve la SPA con nginx en el puerto 80.

## Verificación

```bash
npm run lint && npm run build  # oxlint; TypeScript + Vite
node --test test/pending-reviews.test.mjs
```

La prueba de Node verifica las observaciones pendientes de la etapa activa y oculta las ya subsanadas. No se necesita levantar servidores para estas comprobaciones.

## Licencia

Proyecto privado, sin licencia pública.
