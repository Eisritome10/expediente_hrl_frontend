# expediente_hrl_front

Panel de administración para el seguimiento de protocolos de investigación del Hospital Regional de Loreto (HRL), construido con React + TypeScript + Vite. Consume la API REST de [`expediente_hrl_api`](../expediente-backend) (NestJS + Prisma) — ver [CLAUDE.md](CLAUDE.md) para las convenciones de arquitectura seguidas en todo el código.

## Descripción

`expediente_hrl_front` reemplaza al frontend PHP del sistema legado (`investigahrl`) y sirve tres audiencias distintas desde la misma SPA, con rutas y menú separados por rol:

- **Personal administrativo** (`SUPERADMIN` / `ADMIN`): gestiona los catálogos base, usuarios y el ciclo completo de los protocolos (alta, edición, seguimiento).
- **Comité** (`CIC` / `CIEI`): revisa y dictamina los protocolos de su área desde un panel propio (`/comite`).
- **Investigador** (`INVESTIGADOR` o cuenta sin rol vinculada a un investigador): consulta de solo lectura de sus propios protocolos y constancias (`/mis-protocolos`).

## Stack técnico

- **Framework:** React 19 + TypeScript, compilado con [Vite](https://vitejs.dev/) 8
- **Diseño:** `@hrl/core-ui` v2.1.2 y composiciones en `src/components/shared/`, con CSS propio por área importado en `src/styles/app.css`. `main.tsx` carga primero `@hrl/core-ui/tokens.css`. Tema claro/oscuro mediante `data-tema-hrl` y `color-scheme`, con preferencia `hrl.theme`. Ver [CLAUDE.md](CLAUDE.md).
- **Enrutamiento:** `react-router-dom` v7
- **Datos remotos:** `@tanstack/react-query` v5 sobre un cliente `fetch` propio (`src/api/client.ts`) con refresco automático de access token y una confirmación global acotada a acciones destructivas (`src/lib/operation-confirmation.ts`)
- **Formularios:** `react-hook-form` + `zod` v4 (vía `@hookform/resolvers`), adaptadores `Form*` sobre controles del kit y puentes propios (`FormKitControl`); fechas con `Input kind="date"` sobre campos nativos
- **Tablas:** `@tanstack/react-table` con DataTable, DataTableToolbar, DataTableRowActions y DataTablePagination compartidos
- **Animación:** [GSAP](https://gsap.com/) (`gsap`, `@gsap/react`) para transiciones de página, modales y pasos del wizard
- **Notificaciones:** `notify.success` / `notify.error` (`src/lib/notify.ts`) mediante una cola propia con un aviso visible a la vez y `NotifyHost` global en `AppProviders`, cierre accesible y actualización por `id`
- **Iconos:** `Icon name="sh-…"` del kit, con `IconSprite` en `AppProviders`; los botones sin texto llevan `aria-label`
- **Exportación:** `exceljs` para el reporte Excel de protocolos
- **Lint:** `oxlint`

No hay script npm de tests ni framework de pruebas adicional configurado; las pruebas de `test/*.test.mjs` se ejecutan con el runner integrado de Node.

## Estado actual del proyecto

### Módulos implementados

| Módulo | Ruta(s) | Rol(es) | Descripción |
|---|---|---|---|
| Autenticación | `/login` | — | Login **solo por correo** (`POST /auth/login`); sesión con access + refresh token. Cambio de contraseña forzado en el primer ingreso (`/cambiar-contrasena-obligatorio`), recuperación de contraseña (`/recuperar-contrasena`, `/restablecer-contrasena`) y confirmación de cambio de correo con doble opt-in (`/confirmar-correo`). |
| Dashboard | `/` | `SUPERADMIN`, `ADMIN` | 5 KPIs con tooltip y crecimiento trimestral (protocolos, comunidad científica, instituciones aliadas, aprobados, observados), filtro de fechas con presets (mes/trimestre/año/personalizado) y gráfico de distribución por área y por estado. Datos reales sobre `/protocols/report`, `/researchers/stats` e `/institutions`; ya no usa mocks. |
| Protocolos | `/protocolos`, `/protocolos/nuevo`, `/protocolos/:id`, `/protocolos/:id/editar` | `SUPERADMIN`, `ADMIN` (editar también `ADMIN`) | Listado, wizard de registro multi-paso (nuevo o enmienda), detalle, edición completa y subsanación de observaciones sobre `/protocols`, con archivos versionados que reemplazan un documento vigente o agregan uno nuevo. |
| Comité | `/comite`, `/comite/protocolos`, `/comite/:id`, `/comite/:id/editar`, `/comite/tipos-observacion` | `CIC`, `CIEI` | Panel propio del comité: resumen, cola de protocolos pendientes del área, detalle/edición con dictamen (aprobar, observar vinculando un documento, evaluar subsanaciones) y evaluación ética (riesgo + tipo de revisión, exclusiva de `CIEI`). |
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

Rutas adicionales del asistente de observación y su catálogo:

| Módulo | Ruta | Rol(es) | Descripción |
|---|---|---|---|
| Observar desde administración | `/protocolos/:id/observar` | `SUPERADMIN` | Solo SUPERADMIN puede observar desde administración; ADMIN no accede a esta ruta. |
| Observar desde comité | `/comite/:id/observar` | `CIC`, `CIEI` | Solo el comité activo: CIC antes del cierre de CIC y CIEI después. |
| Documentos solicitables | `/documentos-solicitables` | `SUPERADMIN`, `ADMIN` | Catálogo en el grupo Catálogos: crear, editar, activar/desactivar, ordenar y eliminar nombres de documentos frecuentes. |

### Pendiente / notas

- `pages/audit-logs/AuditLogsListPage.tsx` existe en el código pero **no está enrutado** en `App.tsx` ni enlazado en el menú desde el refactor de roles: queda pendiente volver a exponerlo (p. ej. bajo `SUPERADMIN`) o retirarlo.
- No hay endpoint ni UI de auditoría activos mientras ese módulo permanezca desconectado.
- Pendientes de decisión humana, sin implementar: H-10b (unificar «Editar dictamen» con el wizard), H-14 (observaciones en mayúsculas forzadas), H-26 (contenido de la constancia) y H-27 (estado explícito «CIC aprobó»).

## Reglas de negocio del módulo de Protocolos

El wizard de registro (`src/features/protocolos/components/ProtocolWizardPage.tsx` + `src/features/protocolos/components/steps/`) refleja las reglas de dominio definidas en el backend (`protocol.rules.ts`); el detalle completo, incluidas las excepciones y casos límite, está en la sección "The `Protocol` module" de [CLAUDE.md](CLAUDE.md). En resumen:

- **Institucional vs. externo**: si el protocolo es institucional, se ejecuta en el Hospital Regional de Loreto y los destinos (memos) aplican; si no, el lugar de ejecución es texto libre (validado para que no contenga ninguna variante de "Hospital Regional") y los destinos se ocultan.
- **Facultad condicionada al tipo de institución**: la facultad solo se muestra si la institución elegida es de tipo Universidad.
- **Pago y convenio**: el monto depende de la modalidad elegida, exonerado por convenio o enmienda; cuando corresponde pagar, se exige un comprobante (boleta/factura) con formato validado.
- **Historia clínica y consentimiento informado**: uso de historias clínicas, revisión pagada (con monto fijo), certificado de buenas prácticas y consentimiento informado se capturan como switches independientes.
- **Roles del equipo sin solapamiento**: un mismo investigador no puede ser a la vez investigador principal y coinvestigador/asesor del mismo protocolo.
- **Revisión y corrección**: el comité dictamina (aprobar, observar con observaciones tipadas, o finalizar con evaluación ética previa del `CIEI`); el investigador o el personal corrige las observaciones pendientes desde el asistente de subsanación.
- **Subsanación con archivos**: desde el asistente de subsanación, un envío puede llevar 0..N archivos, cada uno con acción `REPLACE` (reemplaza un documento vigente del protocolo) o `ADD` (agrega uno nuevo). Se admiten hasta 11 archivos, 20 MB por archivo y 100 MB en total; solo se exige un archivo si alguna observación seleccionada lo pide (`requiresNewDocument` o documento vinculado) y el tope de 10 documentos adicionales cuenta los adjuntos vigentes, las reservas de otros intentos en revisión y las altas del envío. Adjuntos y envíos admiten JPG/JPEG, PNG, WebP, PDF, DOCX y TXT UTF-8; reemplazar el documento PROTOCOL exige PDF/DOCX. El destino es la versión vigente del mismo `documentId`. «Evaluar envío» incluye todas las observaciones pendientes con pedido de ese envío; las informativas son opcionales. «Aceptar (queda corregido)» promueve archivos y datos; «Rechazar (requiere nueva corrección)» no aplica nada y requiere un nuevo envío. La tarjeta del investigador muestra rechazo, comentario, revisor y fecha; los contadores cuentan grupos fusionados. El historial por documento («Versiones anteriores») muestra versión, estado Vigente/Reemplazada, fecha, autor (solo personal) y Ver/Descargar.
- **Asistente de subsanación**: rutas `/mis-protocolos/:id/subsanar` (investigador), `/protocolos/:id/subsanar` (`ADMIN`/`SUPERADMIN`) y `/comite/:id/subsanar` (`CIC`/`CIEI`). Pasos «Qué corregir», «Datos», «Documentos» y «Resumen y envío»: la cantidad de pasos se calcula con todas las observaciones corregibles y permanece estable al seleccionar. Los pasos sin tareas para la selección muestran «No aplica a lo seleccionado» y permiten continuar sin completarlos. «Seleccionar todas» facilita la selección múltiple; si lo pedido supera 11 archivos, se avisa y se recomienda enviar en varias rondas. Solo un paso inválido bloquea «Continuar» (un paso incompleto permite avanzar). El borrador se guarda en el servidor 30 días con autoguardado a los 800 ms y el detalle ofrece «Continuar borrador de subsanación»; hay atajos Alt+←/→ y Ctrl/⌘+S. El personal elige la resolución (En revisión o marcar corregidas si tiene permiso) y el investigador siempre deja En revisión.
- **Accesos del personal**: una sola acción «Registrar subsanación recibida» abre el asistente para registrar correcciones recibidas por correo u otro medio. ADMIN conserva `/protocolos/:id/subsanar` por contingencia OADI solo con resolución «En revisión», sin botones para evaluar, aceptar o rechazar. SUPERADMIN y el comité activo pueden evaluar según sus permisos. «Guardar y volver» desde edición abre el wizard con comentario y datos compatibles, limitados a los campos habilitados. El investigador conserva «Subsanar» y «Subsanar varias».
- **Campos habilitados y datos propuestos**: el comité puede habilitar por observación, de una lista cerrada de 9 campos, qué datos del protocolo puede proponer el investigador (el tipo de observación solo sugiere). El paso «Datos» del asistente de subsanación muestra inputs solo para la unión de esos campos y envía `proposedData` únicamente con los valores que cambiaron; el comité ve la comparativa Antes → Después con su estado (Pendiente de evaluación, Aplicado o No aplicado) y, al aceptar, los datos reemplazan a los vigentes del protocolo.

Los mensajes de límites, campos obligatorios y errores de subida (incluido 413) se presentan en español. Los códigos de dominio se traducen por módulo (`*-error-messages.ts`, mismo patrón en cada catálogo y en protocolos/auth).

- **Protocolos ya revisados y notificaciones**: el comité puede activar «Incluir ya revisados por mí» en `/protocolos` y `/comite/protocolos`; el interruptor solo es visible para CIC/CIEI y está apagado por defecto (`?revisados=1` al activarlo, `includeReviewed=true` en `GET /protocols`). Conserva la lectura de detalle, dictámenes y archivos de protocolos que ya dictaminó. CIC/CIEI y SUPERADMIN tienen campana para «Subsanación recibida» (`CORRECTION_SUBMITTED`), con acceso al protocolo en su panel; ADMIN no tiene campana administrativa.
- **Navegación y accesibilidad**: cabecera compacta en el wizard, «Continuar» y envío final verdes, «Anterior» outline y acciones de salida/descarte u «Observar» destructivas. Los controles mantienen objetivos táctiles mínimos de 44 px, contraste y foco visibles. Esc cierra selectores; los avisos toast permanecen al cerrar el selector durante su tiempo de visualización.

### Asistente de observación

- **Tarjetas de observaciones (F4)**: `ObservationChangeSummary` recibe `audience` (`researcher` por defecto). El investigador ve «Qué debes cambiar», «Campos a completar», «Archivos a corregir/agregar» y «Subsanar» verde. El personal ve «Cambios solicitados al investigador», «Campos habilitados», «Archivo a corregir», «Archivo nuevo solicitado» y «Esperando al investigador» en ámbar; registra desde la acción global del panel. El fallback general también se adapta al lector. Pruebas en `test/observation-change-labels.test.mjs`. Cabecera con fecha, comité y estado antes de autor/contador, separados por «·»; comité neutro y descripción con `max-width: 65ch` en `src/styles/protocol-observations.css`.
- **Informe del comité (F4)**: información y acciones en fila en escritorio; acciones debajo en móvil con controles de al menos 44 px. El nombre abre Ver; Ver y Descargar son outline y comparten el ancho móvil; «Más acciones» conserva al menos 44 px; Editar vive en «Más acciones del informe», con los mismos permisos. La vista previa abre directamente con título «Informe del comité», metadatos colapsables y pie con Cerrar y Descargar outline. «Subido por» solo aparece al personal. Las fechas de calendario conservan el día y los instantes se muestran en America/Lima; pruebas en `test/document-display.test.mjs`.


- **Edición del dictamen**: «Editar dictamen» está disponible mientras el dictamen observado tenga observaciones pendientes y el usuario tenga permiso, con o sin informe y también con borrador de subsanación. Exige «Motivo del cambio (se mostrará al investigador)», de 1–500 caracteres tras recortar espacios. Personal e investigador ven «Editado por <comité> · fecha — motivo» una vez por dictamen y pueden desplegar el historial cuando hay varias ediciones. El informe se reemplaza desde esa edición.

- **Observaciones agrupadas (`groupId`)**: el wizard de observar genera un UUID por observación y lo comparte entre sus hijas. `observation-merge.ts` fusiona las hijas del mismo dictamen: la vista del investigador, el panel del personal, «Editar dictamen» y el wizard de subsanación muestran y operan una observación por grupo. Las observaciones sin `groupId` siguen siendo individuales. En la selección y el resumen de subsanación, «Qué vas a corregir» presenta, en orden fijo y solo si tienen elementos, «Campos a completar», «Archivos a corregir» y «Archivos a agregar»; sin pedidos concretos muestra «Observación general» y «Describe cómo la corregiste.». Seleccionar o quitar un grupo afecta a todas sus hijas; los contadores cuentan grupos, el resumen cuenta los elementos de cada tipo de pedido y subsanar envía `observationIds` de todas las hijas.

- «Observar» en el detalle abre `ReviewWizardPage` en `FocusLayout` con los cuatro pasos **Observaciones → Documentos y campos → Informe → Resumen y envío**. Si existe un borrador, muestra «Continuar observación» y la insignia Borrador. No se admiten protocolos finalizados; CIEI requiere riesgo y tipo de revisión registrados.
- El asistente registra una única observación por dictamen, con tipo y descripción obligatorios. Al restaurar borradores antiguos se conserva solo la primera observación. En «Documentos y campos», ReviewRequestsStep presenta tres interruptores independientes mediante ReviewRequestCard: modificar documentos existentes con MultiCombobox en modal (diálogo centrado con buscador, chips de elegidos y «Listo») con contador, solicitar documentos nuevos con RequestedDocumentsEditor (contador de 10) y habilitar campos con EditableFieldsSelect. ReviewRequestSummary muestra el tipo, la descripción y los nombres reales de las solicitudes activas y completas, con Editar para volver al primer paso; queda fijo a la derecha en escritorio y arriba, colapsado en una línea, en móvil. Cada interruptor activo exige completar su selección; al apagarlo, la selección se conserva en el borrador pero queda fuera del resumen y del envío. Sin solicitudes, la observación es solo informativa y permite continuar.
- Los documentos a agregar son nombres, sin archivos modelo: se eligen del catálogo disponible o se escriben en «Otro documento», y se pueden renombrar o quitar de la observación. Los nombres se normalizan a mayúsculas y no se repiten. El catálogo administra nombre (hasta 200 caracteres), estado activo y orden (0–9999); el wizard consulta `GET /requestable-documents/available`.
- Al enviar, cada tarjeta se expande en observaciones individuales del mismo tipo y texto: una por documento a modificar con `fileId` y una por nombre solicitado con `requiresNewDocument: true` y el sufijo `DOCUMENTO A AGREGAR: <NOMBRE>`. Los campos editables viajan solo en la primera; sin documentos se genera una única observación, general o con campos. El contador valida en vivo el tope de **20 observaciones expandidas** por envío.
- El borrador vive en el servidor por **(usuario, protocolo, comité)** durante **30 días**, con autoguardado a los **800 ms**. Conserva observaciones, paso actual, máximo alcanzado e informe opcional de un archivo. Salir permite guardar o descartar; Alt+←/→ cambia de paso y Ctrl/⌘+S guarda. El informe se sube al borrador antes del envío y este se conserva si el envío falla.
- `ProtocolReviewDialog` admite ahora solo la acción `approve`: aprueba por CIC o finaliza por CIEI. La creación de observaciones se realiza desde el asistente; la edición de dictámenes sigue en `ProtocolReviewEditDialog`.

Archivos nuevos del asistente y del catálogo (rutas relativas a la raíz del frontend):

```text
src/
  api/
    requestable-documents.ts
    review-drafts.ts
  hooks/useRequestableDocuments.ts
  features/protocolos/
    hooks/
      useReviewDraft.ts
      useReviewWizardSource.ts
      useReviewWizardState.ts
    components/
      SingleFileSlot.tsx
      review-wizard-model.ts
      review-wizard-steps.ts
      review-wizard-payload.ts
      review-wizard/
        ReviewWizardPage.tsx
        ReviewWizardExitDialog.tsx
        ReviewObservationsStep.tsx
        ReviewObservationCard.tsx
        ReviewRequestsStep.tsx
        ReviewRequestCard.tsx
        ReviewRequestSummary.tsx
        RequestedDocumentsEditor.tsx # «Agregar documento…»: modal con buscador, catálogo multiselección y «Otro documento»; Renombrar/Quitar en la tarjeta
        ReviewReportStep.tsx
        ReviewSummaryStep.tsx
  pages/requestable-documents/
    RequestableDocumentsListPage.tsx
    RequestableDocumentFormDialog.tsx
    requestable-document-error-messages.ts
test/
  review-wizard-model.test.mjs
  review-wizard-steps.test.mjs
  review-wizard-payload.test.mjs
```

Los helpers puros `review-wizard-model.ts`, `review-wizard-steps.ts` y `review-wizard-payload.ts` cubren expansión, validación, permisos, navegación y restauración del borrador. Sus pruebas `test/review-wizard-*.test.mjs` se ejecutan con `node --test test/review-wizard-*.test.mjs`, también incluidas en la verificación general indicada abajo.

## Componentes de selección (Combobox / MultiCombobox)

Los campos de selección con búsqueda usan `src/components/shared/Combobox.tsx` (selección única) o `MultiCombobox.tsx` (múltiple), construidos sobre `Dialog` centrado e `Input` del kit, con `SharedDialogBody` para atrapar y restaurar el foco. Ambos muestran un buscador; el múltiple incluye chips removibles y cierra con «Listo». Conservan navegación por teclado, foco y alta anidada mediante `onCreateNew`; deben recibir un `label` descriptivo. Los adaptadores `FormCombobox` / `FormMultiCombobox` los conectan a react-hook-form; `FormSelect` usa `Input kind="select"` del kit para opciones fijas sin búsqueda. `FormInput type="date"` usa `Input kind="date"` del kit sobre un campo nativo, con `FormKitControl` para ref/atributos y valor ISO.

## Estructura de UI y rutas de código

- Convención de subida: un archivo = `SingleFileSlot` (dropzone ↔ tarjeta con Ver/Descargar/Quitar); varios archivos = `AttachmentFilePicker` (zona de arrastre única con contador n de máx.).

- Protocolos vive en `src/features/protocolos/{components,schemas,hooks}`. Sus helpers de estado, errores, búsqueda, borradores y correcciones están en `components/`, y los pasos en `components/steps/`. Los clientes siguen en `src/api/protocols.ts` y `protocol-reviews.ts`, los tipos compartidos en `src/types/` y el comprobante en `src/lib/comprobante.ts`.
- Los demás módulos conservan `src/pages/<recurso>/`, `src/hooks/` y `src/schemas/`. Investigadores solo tiene un helper de errores en `pages/researchers/`; auditoría sigue sin ruta.
- `src/layouts/AppShellLayout.tsx` usa `AppShell` del kit (`brand="OADI"`, `themeKey="hrl.theme"`) para navegación, cabecera y breadcrumbs, con contenido en `.ex-shell-page`. `PageActions`, reexportado del kit en `components/shared/page-header.tsx`, publica acciones en la cabecera.
- Registro (`/protocolos/nuevo`) y edición (`/protocolos/:id/editar`, `/comite/:id/editar`) usan `src/components/layout/FocusLayout.tsx`, fuera de los shells y con las mismas guardas: sin barra lateral ni búsqueda global, con main desplazable y acciones centradas en un pie siempre visible, alineado con el contenido en escritorio. La cabecera ofrece cambio de tema y Salir; `FormStepper` compone `Steps` del kit y progreso accesible, con estilos en `src/styles/focus.css` y animaciones/transiciones desactivadas con movimiento reducido.
- El registro usa FormStepper con 6 pasos, sin encabezados de grupo: Tipo de registro · Expediente y líneas · Equipo e institución · Pago y Técnicas e Instrumentos · Documentos adjuntados · Revisión final. Las líneas HRL y Meta 2030 se capturan en Expediente mediante `LineasInvestigacionFields`; `EquipoInstitucionStep` y `PagoTecnicasStep` componen los pasos compartidos con edición. Los botones Editar de la revisión final permiten volver al paso correspondiente y regresar al resumen; los pasos aún no alcanzados permanecen deshabilitados.
- FormStepper muestra el progreso «Paso X de N · n completados» y compone `Steps` del kit. Los completados usan `ok` («Completado»); los pendientes, `empty` («Pendiente»); el actual, los incompletos y los que requieren revisión, `partial` («Paso actual», «Falta completar» y «Por revisar»); los errores, `error` («Con errores»). Un paso activo con error anuncia «Paso actual · Con errores». En escritorio los pasos se disponen verticalmente y muestran etiquetas de estado; en móvil se muestra además el nombre del paso actual, con etiquetas accesibles para cada botón.
- El borrador local se autoguarda con 400 ms de espera; AutosaveBadge informa guardado, pausa o fallo. El formato actual es v3: `protocol-draft.schema.ts` acepta v1/v2/v3 y usa `protocol-draft-migration.ts` para remapear el progreso antiguo a los 6 pasos. Si un borrador v1/v2 estaba en Equipo y le faltan líneas, vuelve a Expediente sin reducir el máximo alcanzado. La migración conserva los índices v3; una versión anterior del frontend puede considerar incompatible el borrador v3.
- Salir y el breadcrumb Protocolos abren «Salir del registro» con dos acciones: «Descartar y salir» (sin segunda confirmación desde este modal) y «Guardar borrador y salir», que recibe el foco inicial. Para seguir editando se cierra con la X, Esc o clic fuera; el cuerpo incluye esa indicación, los avisos de cambios en otra pestaña y los errores de guardado.
- La edición usa 4 pasos habilitados: Expediente y líneas · Equipo e institución · Pago y Técnicas e Instrumentos · Documentos adjuntados. El último reúne los adjuntos y la constancia ética histórica cuando corresponde. Los estados siguen la precedencia error → actual → incompleto → completado: `useProtocolCorrectionForm` expone el esquema y `ProtocolEditPage` evalúa los valores con `safeParse`, sin bloquear la navegación. Los pasos montados se ocultan al quedar inactivos; la edición confirma la salida con cambios sin guardar y no tiene autoguardado.
- Formularios modales compartidos: `FormDialog` compone `Dialog` del kit con `SharedDialogBody` y CSS propio para tamaños, variante sheet, foco atrapado y scroll; `ConfirmDialog` usa el mismo puente con semántica de alerta. `FormAlert` presenta errores de formulario, Alert avisos de pantalla y Skeleton estados de carga. Los avisos globales usan `notify` mediante la cola propia y `NotifyHost`.

## Configuración del entorno

```bash
cp .env.example .env
```

| Variable | Descripción | Default |
|---|---|---|
| `VITE_API_URL` | URL base de la API (incluye el prefijo `/api/v1`). En desarrollo se deja como ruta relativa y el dev server de Vite la reenvía al backend local (`server.proxy` en `vite.config.ts`, hoy apuntando a `http://localhost:3002`); en producción debe apuntar a la URL pública de la API o configurarse vía proxy del hosting. | `/api/v1` |

No existe validación de entorno en build time: si `VITE_API_URL` no está definida, el cliente cae a `http://localhost:3000/api/v1` (`src/api/client.ts`).

## Instalación

El kit se fija en `git+https://github.com/DevHRL/hrl-core-ui.git#v2.1.2`, pero npm guarda `git+ssh://` en el lockfile. En máquinas sin llave SSH, configura estas reglas HTTPS antes de instalar (como hace el Dockerfile), o utiliza credenciales:

```bash
git config --global url."https://github.com/".insteadOf "ssh://git@github.com/"
git config --global --add url."https://github.com/".insteadOf "git@github.com:"
```

Si el repositorio del kit pasa a privado, `npm ci` en Docker necesitará un token como secret.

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
npx oxlint src && node --test test/*.test.mjs && npm run build
```

Las pruebas de Node verifican las observaciones pendientes de la etapa activa (excluyendo las ya subsanadas) y la migración del progreso de borradores: mapas v1/v2, conservación de v3, límites de índices antiguos y retorno a Expediente cuando faltan líneas. También comprueban la validez de los pasos cuando llegan valores ausentes, las reglas y límites de los archivos de subsanación (`correction-submission-files.test.mjs`: ítems, multipart, 20/100 MB, 11 archivos, reservas, tope de 10 documentos, etiquetas de versión, contingencia OADI y mensajes de error), el borrador de filas y el contador de adjuntos (`correction-entry-drafts.test.mjs`), los modos de vínculo observación-documento y el PATCH que quita el vínculo (`observation-document-link.test.mjs`), el historial por documento y el aviso de promoción al aceptar (`document-version-history.test.mjs`) y la edición de dictámenes, incluidas las observaciones con vínculo (`protocol-review-edit.test.mjs`). También se cubren los permisos de subsanación, las reglas de archivos, la zona de arrastre del wizard y el zoom del visor. El asistente de subsanación se cubre en `correction-wizard-tasks.test.mjs`, `correction-wizard-steps.test.mjs` (visibilidad, validez, estados del stepper, atajos, clamp) y `correction-wizard-payload.test.mjs` (payload de borrador, restauración, tareas sin cubrir, cambios de datos, observación por URL). Los campos editables del protocolo y su propuesta de datos se cubren en `protocol-editable-fields.test.mjs` (lista blanca, sugerencias por tipo, borrador, validación y formato). También se prueban fechas UTC/Lima, traducción de errores, alcance atómico de evaluación, historial de ediciones, filtro de revisados y notificaciones. Son pruebas de helpers puros; no hay pruebas DOM ni se necesita levantar servidores para estas comprobaciones.

## Licencia

Proyecto privado, sin licencia pública.
