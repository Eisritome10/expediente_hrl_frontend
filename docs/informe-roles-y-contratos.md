# Informe breve: roles y flujo de protocolos

- El backend emplea usuarios con perfiles y admite los roles SUPERADMIN, ADMIN, CIC, CIEI e INVESTIGADOR. Una cuenta puede tener varios roles y el rol de investigador no se puede quitar una vez asignado.
- SUPERADMIN administra los usuarios. ADMIN puede crear usuarios desde el flujo de protocolos y subsanar expedientes observados. CIC y CIEI acceden a los protocolos correspondientes a su etapa.
- CIC puede observar, subsanar y aprobar protocolos. La subsanación permite enviar un comentario y, opcionalmente, editar el expediente. Al aprobar, el protocolo pasa a CIEI.
- CIEI establece el nivel de riesgo y el tipo de revisión EXPEDITA o COMPLETA antes de emitir su dictamen.
- Las migraciones adaptan los nombres físicos de tablas y columnas al español con snake_case. El formulario de corrección precarga los datos registrados.

## Validación

Las compilaciones de backend y frontend finalizaron correctamente. Se ejecutaron 70 pruebas focalizadas sobre dictámenes, permisos de tipos de revisión y corrección de protocolos. Se comprobó en el navegador la carga de los datos del expediente con una sesión de CIC.
