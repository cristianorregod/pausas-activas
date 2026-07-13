# Fase 1 — Implementation Backlog

Este backlog cubre la **Fase 1** del proyecto:

- Auth
- Config
- Devices
- Reminder logs

## Scope

Endpoints incluidos:

- `POST /auth/register-device`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /config`
- `POST /devices/register`
- `PATCH /devices/heartbeat`
- `POST /reminder-logs`

---

## 1. Project bootstrap

### Goal
Dejar lista la base técnica del API.

### Tasks
- [ ] Crear estructura base del proyecto Express.
- [ ] Configurar carga de variables de entorno.
- [ ] Configurar conexión a PostgreSQL.
- [ ] Definir estructura por capas: `routes`, `controllers`, `services`, `repositories`, `middlewares`, `schemas`.
- [ ] Agregar middleware global de manejo de errores.
- [ ] Agregar middleware para `404` de rutas no encontradas.
- [ ] Estandarizar respuestas JSON de éxito y error según `SPEC.md`.

### Deliverables
- App inicial ejecutando.
- Base architecture lista para crecer.

---

## 2. Database schema and migrations

### Goal
Implementar el esquema mínimo para Fase 1.

### Tasks
- [ ] Crear migración para tabla `users`.
- [ ] Crear migración para tabla `devices`.
- [ ] Crear migración para tabla `schedules`.
- [ ] Crear migración para tabla `messages`.
- [ ] Crear migración para tabla `reminder_logs`.
- [ ] Crear migración para tabla `auth_sessions`.
- [ ] Agregar índice único `devices(user_id, machine_name)`.
- [ ] Agregar índice único de `users.email`.
- [ ] Agregar índice parcial `one_active_schedule`.
- [ ] Agregar índices de soporte para `auth_sessions`.

### Deliverables
- Migraciones ejecutables.
- Schema alineado con el SPEC actualizado.

---

## 3. Shared domain and validation

### Goal
Centralizar reglas reutilizables antes de exponer endpoints.

### Tasks
- [ ] Definir tipos/modelos de dominio base para `User`, `Device`, `Schedule`, `Message`, `AuthSession`, `ReminderLog`.
- [ ] Definir schemas de validación para requests de auth.
- [ ] Definir schemas de validación para requests de devices.
- [ ] Definir schemas de validación para `reminder-logs`.
- [ ] Definir serializer/mappers camelCase para responses.
- [ ] Estandarizar códigos de error (`401`, `403`, `404`, `409`, `422`, `500`).

### Deliverables
- Validaciones consistentes.
- Contratos de entrada/salida listos para usar.

---

## 4. Authentication infrastructure

### Goal
Implementar autenticación por sesión de dispositivo sin Redis.

### Tasks
- [ ] Implementar generación de access token JWT.
- [ ] Implementar generación de refresh token seguro.
- [ ] Implementar hash de refresh token antes de persistirlo.
- [ ] Implementar verificación de access token.
- [ ] Implementar middleware `authenticate`.
- [ ] Implementar validación de usuario activo (`isActive`).
- [ ] Implementar servicio de creación de sesión (`auth_sessions`).
- [ ] Implementar servicio de revocación de sesión.
- [ ] Implementar rotación de refresh token.

### Deliverables
- Infra auth reusable.
- Sesiones persistidas y revocables.

---

## 5. Endpoint — POST /auth/register-device

### Goal
Resolver el bootstrap inicial del usuario y del dispositivo.

### Tasks
- [ ] Validar payload: `email`, `machineName`, `appVersion`, `ipAddress`.
- [ ] Buscar usuario por email.
- [ ] Crear usuario si no existe.
- [ ] Rechazar usuario inactivo.
- [ ] Buscar dispositivo por `user_id + machine_name`.
- [ ] Actualizar dispositivo si ya existe.
- [ ] Crear dispositivo si no existe.
- [ ] Crear sesión en `auth_sessions`.
- [ ] Devolver `accessToken`, `refreshToken`, `user`, `device`.
- [ ] Responder `201` o `200` según corresponda.

### Edge cases
- [ ] Email inválido.
- [ ] `machineName` faltante.
- [ ] Usuario existente con dispositivo nuevo.
- [ ] Usuario existente con dispositivo existente.

### Deliverables
- Endpoint operativo para primer registro y re-registro de dispositivo.

---

## 6. Endpoint — POST /auth/refresh

### Goal
Renovar sesión sin intervención del usuario.

### Tasks
- [ ] Validar payload `refreshToken`.
- [ ] Buscar sesión por hash del refresh token.
- [ ] Validar expiración.
- [ ] Validar que no esté revocada.
- [ ] Rotar refresh token.
- [ ] Actualizar `last_used_at`.
- [ ] Emitir nuevo access token.
- [ ] Devolver nuevo refresh token.

### Edge cases
- [ ] Token inválido.
- [ ] Token expirado.
- [ ] Token revocado.
- [ ] Usuario inactivo.

### Deliverables
- Refresh flow completo y seguro.

---

## 7. Endpoint — POST /auth/logout

### Goal
Revocar la sesión actual.

### Tasks
- [ ] Identificar sesión actual a partir del contexto autenticado.
- [ ] Marcar `revoked_at`.
- [ ] Garantizar idempotencia razonable del logout.
- [ ] Responder `204` sin cuerpo.

### Deliverables
- Revocación real de sesión en PostgreSQL.

---

## 8. Endpoint — GET /config

### Goal
Entregar a la desktop la configuración operativa completa.

### Tasks
- [ ] Exigir JWT válido.
- [ ] Obtener schedule activo.
- [ ] Retornar `404` si no existe schedule activo.
- [ ] Obtener mensajes activos.
- [ ] Si no hay mensajes activos, devolver mensaje genérico por defecto.
- [ ] Serializar respuesta con `schedule` + `messages`.

### Edge cases
- [ ] Schedule inexistente.
- [ ] Cero mensajes activos.
- [ ] Usuario autenticado pero inactivo.

### Deliverables
- Endpoint listo para polling de la desktop.

---

## 9. Endpoint — POST /devices/register

### Goal
Permitir registrar o actualizar un dispositivo ya autenticado.

### Tasks
- [ ] Validar payload.
- [ ] Exigir JWT válido.
- [ ] Reutilizar lógica de upsert de dispositivo.
- [ ] Actualizar `appVersion`, `ipAddress`, `lastSeen`.
- [ ] Responder `201` o `200`.

### Deliverables
- Registro explícito de dispositivo desacoplado del bootstrap inicial.

---

## 10. Endpoint — PATCH /devices/heartbeat

### Goal
Actualizar presencia del dispositivo.

### Tasks
- [ ] Validar payload: `deviceId`, `appVersion`.
- [ ] Exigir JWT válido.
- [ ] Verificar que el `deviceId` pertenece al usuario autenticado.
- [ ] Actualizar `last_seen`.
- [ ] Actualizar `app_version` si corresponde.
- [ ] Responder `200` con `lastSeen`.

### Edge cases
- [ ] Device inexistente.
- [ ] Device de otro usuario.
- [ ] Usuario inactivo.

### Deliverables
- Heartbeat seguro y auditable.

---

## 11. Endpoint — POST /reminder-logs

### Goal
Registrar los recordatorios mostrados por la app.

### Tasks
- [ ] Validar payload: `deviceId`, `messageId`, `shownAt`.
- [ ] Exigir JWT válido.
- [ ] Verificar que el device pertenece al usuario autenticado.
- [ ] Insertar registro en `reminder_logs`.
- [ ] Responder `201` con `id`.

### Edge cases
- [ ] Device inexistente.
- [ ] Device ajeno.
- [ ] `shownAt` inválido.

### Deliverables
- Base de auditoría lista para reports futuros.

---

## 12. Testing

### Goal
Cubrir la lógica crítica de negocio y seguridad.

### Tasks
- [ ] Testear creación de usuario en `register-device`.
- [ ] Testear reuse de usuario existente.
- [ ] Testear update de dispositivo existente.
- [ ] Testear rechazo de usuario inactivo.
- [ ] Testear refresh token rotation.
- [ ] Testear logout con sesión revocada.
- [ ] Testear `GET /config` sin schedule activo.
- [ ] Testear `GET /config` con fallback de mensaje genérico.
- [ ] Testear heartbeat sobre dispositivo ajeno.
- [ ] Testear creación de reminder log válida.

### Deliverables
- Suite mínima de regresión para Fase 1.

---

## Suggested implementation order

1. Project bootstrap
2. Database schema and migrations
3. Shared domain and validation
4. Authentication infrastructure
5. `POST /auth/register-device`
6. `POST /auth/refresh`
7. `POST /auth/logout`
8. `GET /config`
9. `POST /devices/register`
10. `PATCH /devices/heartbeat`
11. `POST /reminder-logs`
12. Testing

---

## Definition of done for Phase 1

- [ ] Todos los endpoints de Fase 1 responden según el SPEC.
- [ ] JWT access + refresh flow funcionando.
- [ ] Revocación de sesión sin Redis.
- [ ] Fallback de mensaje genérico implementado.
- [ ] Re-registro de dispositivos soportado.
- [ ] Tests críticos pasando.
