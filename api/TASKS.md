# Phase 1 — Execution Tasks

Este archivo baja el backlog a un orden de ejecución real para empezar a implementar.

## Workstream 1 — Foundation

### T1. Initialize API project
- [ ] Crear `package.json`
- [ ] Instalar dependencias base de runtime
- [ ] Instalar dependencias de desarrollo
- [ ] Crear estructura inicial de carpetas

### T2. Configure application bootstrap
- [ ] Crear entrypoint de Express
- [ ] Configurar lectura de variables de entorno
- [ ] Configurar middlewares base (`json`, CORS, request logging si aplica)
- [ ] Configurar health route mínima

### T3. Standardize API responses
- [ ] Crear helper de respuesta exitosa
- [ ] Crear helper de respuesta de error
- [ ] Implementar middleware global de errores
- [ ] Implementar handler para rutas inexistentes

---

## Workstream 2 — Persistence

### T4. Set up PostgreSQL access
- [ ] Elegir capa de acceso (`Kysely` o `Knex`)
- [ ] Configurar cliente/conexión
- [ ] Crear módulo compartido de DB

### T5. Create initial migrations
- [ ] Migración `users`
- [ ] Migración `devices`
- [ ] Migración `schedules`
- [ ] Migración `messages`
- [ ] Migración `reminder_logs`
- [ ] Migración `auth_sessions`

### T6. Seed minimum local data
- [ ] Seed de un schedule activo
- [ ] Seed de mensajes activos
- [ ] Seed opcional para pruebas manuales

---

## Workstream 3 — Shared domain

### T7. Define domain contracts
- [ ] Tipos/interfaces para `User`
- [ ] Tipos/interfaces para `Device`
- [ ] Tipos/interfaces para `Schedule`
- [ ] Tipos/interfaces para `Message`
- [ ] Tipos/interfaces para `AuthSession`
- [ ] Tipos/interfaces para `ReminderLog`

### T8. Define request validation
- [ ] Schema `register-device`
- [ ] Schema `refresh`
- [ ] Schema `devices/register`
- [ ] Schema `devices/heartbeat`
- [ ] Schema `reminder-logs`

### T9. Define repository layer
- [ ] `users.repository`
- [ ] `devices.repository`
- [ ] `schedules.repository`
- [ ] `messages.repository`
- [ ] `auth-sessions.repository`
- [ ] `reminder-logs.repository`

---

## Workstream 4 — Authentication core

### T10. Implement token services
- [ ] Generar JWT access token
- [ ] Generar refresh token seguro
- [ ] Hashear refresh token antes de persistir
- [ ] Verificar JWT access token

### T11. Implement auth session service
- [ ] Crear sesión
- [ ] Buscar sesión por refresh token hash
- [ ] Revocar sesión
- [ ] Rotar refresh token
- [ ] Actualizar `last_used_at`

### T12. Implement auth middleware
- [ ] Middleware `authenticate`
- [ ] Resolver usuario autenticado
- [ ] Rechazar usuario inactivo

---

## Workstream 5 — Auth endpoints

### T13. Implement `POST /auth/register-device`
- [ ] Crear route
- [ ] Crear controller
- [ ] Crear service
- [ ] Buscar o crear usuario por email
- [ ] Crear o actualizar dispositivo
- [ ] Crear sesión
- [ ] Responder con tokens + user + device

### T14. Implement `POST /auth/refresh`
- [ ] Crear route
- [ ] Crear controller
- [ ] Crear service
- [ ] Validar refresh token
- [ ] Rotar refresh token
- [ ] Responder con nuevos tokens

### T15. Implement `POST /auth/logout`
- [ ] Crear route
- [ ] Crear controller
- [ ] Crear service
- [ ] Revocar sesión actual
- [ ] Responder `204`

---

## Workstream 6 — Operational endpoints

### T16. Implement `GET /config`
- [ ] Crear route
- [ ] Crear controller
- [ ] Crear service
- [ ] Obtener schedule activo
- [ ] Obtener mensajes activos
- [ ] Aplicar fallback de mensaje genérico

### T17. Implement `POST /devices/register`
- [ ] Crear route
- [ ] Crear controller
- [ ] Crear service
- [ ] Reutilizar lógica de upsert de dispositivo

### T18. Implement `PATCH /devices/heartbeat`
- [ ] Crear route
- [ ] Crear controller
- [ ] Crear service
- [ ] Verificar ownership del dispositivo
- [ ] Actualizar `last_seen`

### T19. Implement `POST /reminder-logs`
- [ ] Crear route
- [ ] Crear controller
- [ ] Crear service
- [ ] Verificar ownership del dispositivo
- [ ] Persistir reminder log

---

## Workstream 7 — Testing

### T20. Testing setup
- [ ] Configurar test runner
- [ ] Configurar entorno de test
- [ ] Definir estrategia de DB de test

### T21. Auth tests
- [ ] Test de creación de usuario en register-device
- [ ] Test de reuse de usuario
- [ ] Test de update de dispositivo
- [ ] Test de rechazo de usuario inactivo
- [ ] Test de refresh rotation
- [ ] Test de logout

### T22. Config and device tests
- [ ] Test de `GET /config` sin schedule activo
- [ ] Test de fallback de mensaje genérico
- [ ] Test de heartbeat con device ajeno
- [ ] Test de reminder log válido

---

## Suggested execution order

1. T1 → T3
2. T4 → T6
3. T7 → T9
4. T10 → T12
5. T13 → T15
6. T16 → T19
7. T20 → T22

---

## First implementation slice

Si querés empezar por el camino crítico, el primer slice real debería ser:

1. T1
2. T2
3. T4
4. T5
5. T8
6. T10
7. T11
8. T12
9. T13

Con eso ya tendrías el núcleo de autenticación funcionando.
