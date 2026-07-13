# Phase 2 — Implementation Backlog

This backlog covers the second delivery phase of the Pausas Activas API:

- Admin web authentication
- Admin CRUD endpoints
- Devices monitoring
- Reminder reports

---

## Scope

Endpoints included in Phase 2:

- `POST /auth/login`
- `POST /auth/refresh` *(extended to support admin web sessions too)*
- `POST /auth/logout` *(shared session revocation flow)*
- `GET /admin/schedules`
- `POST /admin/schedules`
- `PATCH /admin/schedules/:id`
- `POST /admin/schedules/:id/activate`
- `DELETE /admin/schedules/:id`
- `GET /admin/messages`
- `POST /admin/messages`
- `PATCH /admin/messages/:id`
- `DELETE /admin/messages/:id`
- `GET /admin/users`
- `POST /admin/users`
- `PATCH /admin/users/:id`
- `DELETE /admin/users/:id`
- `GET /admin/devices`
- `GET /admin/reports/reminders`

---

## 1. Admin web authentication model

### Goal
Add a credential-based authentication flow for the web admin panel without breaking the existing desktop device-based authentication.

### Tasks
- [ ] Add `POST /auth/login` for web admin authentication.
- [ ] Support login by `email` or `username`.
- [ ] Validate password against `password_hash`.
- [ ] Use `bcrypt` for password hashing and verification.
- [ ] Reuse the JWT access token model from Phase 1.
- [ ] Reuse DB-backed refresh-token sessions.
- [ ] Distinguish session origin/type: `desktop` vs `web-admin`.
- [ ] Ensure `POST /auth/refresh` works for admin web sessions.
- [ ] Ensure `POST /auth/logout` revokes admin sessions too.

### Deliverables
- Web admin login flow implemented.
- Shared session model with clear client-type separation.

---

## 2. User model hardening for web access

### Goal
Prepare user records for real password-based admin authentication.

### Tasks
- [ ] Confirm `users.password_hash` is always present for admin-created users.
- [ ] Define behavior for Phase 1 users created only by email and no password.
- [ ] Prevent desktop-created users from accessing admin by default.
- [ ] Keep `email` immutable after creation.
- [ ] Keep `username` unique.
- [ ] Decide and document whether admin login accepts both `email` and `username`.

### Recommended policy
- Admin login accepts **email or username**.
- Only explicitly created admin users with a password can access the admin panel.
- Device-bootstrap users from Phase 1 do not automatically gain admin login capability.

### Deliverables
- Clear separation between desktop users and admin-capable users.

---

## 3. Admin authorization middleware

### Goal
Protect all `/admin/*` routes with role-based authorization.

### Tasks
- [ ] Implement `requireAdmin` middleware.
- [ ] Reuse `authenticate` middleware from Phase 1.
- [ ] Reuse active-user validation.
- [ ] Return `401` for missing/invalid token.
- [ ] Return `403` for authenticated non-admin users.

### Deliverables
- All admin routes protected by auth + role check.

---

## 4. Admin schedules management

### Goal
Manage schedules from the web backoffice.

### Tasks
- [ ] Implement `GET /admin/schedules` with pagination.
- [ ] Implement `POST /admin/schedules`.
- [ ] Implement `PATCH /admin/schedules/:id`.
- [ ] Implement `POST /admin/schedules/:id/activate`.
- [ ] Implement `DELETE /admin/schedules/:id`.
- [ ] Ensure only one schedule can be active at a time.
- [ ] Prevent editing the active schedule directly.
- [ ] Prevent deleting the active schedule.
- [ ] Activate/deactivate schedules in a transaction.

### Deliverables
- Safe schedule lifecycle management.

---

## 5. Admin messages management

### Goal
Manage the pool of active reminder messages.

### Tasks
- [ ] Implement `GET /admin/messages` with pagination and `isActive` filter.
- [ ] Implement `POST /admin/messages`.
- [ ] Implement `PATCH /admin/messages/:id`.
- [ ] Implement `DELETE /admin/messages/:id`.
- [ ] Validate message length constraints.
- [ ] Preserve reminder log history when deleting messages.
- [ ] Reuse existing `ON DELETE SET NULL` behavior if already aligned with Phase 1 schema.

### Deliverables
- Admin message CRUD with consistent history preservation.

---

## 6. Admin users management

### Goal
Allow the backoffice to manage users safely.

### Tasks
- [ ] Implement `GET /admin/users`.
- [ ] Implement `POST /admin/users`.
- [ ] Implement `PATCH /admin/users/:id`.
- [ ] Implement `DELETE /admin/users/:id` as soft delete / deactivation.
- [ ] Enforce unique `username`.
- [ ] Enforce unique `email`.
- [ ] Enforce password minimum length.
- [ ] Disallow changing `email` after creation.
- [ ] Prevent an admin from deleting or deactivating themself.
- [ ] Define role change policy between admins/users.

### Recommended policy
- Allow role updates by admin.
- Do not allow self-delete.
- Do not allow self-deactivation.
- Do not allow email changes.

### Deliverables
- Safe admin-facing user management.

---

## 7. Admin devices monitoring

### Goal
Provide operational visibility into registered desktop devices.

### Tasks
- [ ] Implement `GET /admin/devices`.
- [ ] Add `status` filter: `active` / `inactive`.
- [ ] Add `userId` filter.
- [ ] Add pagination.
- [ ] Derive device status from `last_seen`.

### Business rule
- `active` means `last_seen < 2 hours`.

### Deliverables
- Admin device monitoring endpoint ready for the web dashboard.

---

## 8. Reminder reports

### Goal
Expose reminder activity data for audit and reporting.

### Tasks
- [ ] Implement `GET /admin/reports/reminders`.
- [ ] Add filters: `from`, `to`, `deviceId`, `userId`, `page`, `limit`.
- [ ] Join `reminder_logs` with `messages`, `devices`, and `users`.
- [ ] Return nested response objects per SPEC.
- [ ] Add summary data: `totalReminders`, `uniqueDevices`, `periodFrom`, `periodTo`.

### Deliverables
- Reporting endpoint suitable for admin UI dashboards and audits.

---

## 9. Validation, filtering, and pagination

### Goal
Keep admin contracts predictable and easy to consume from the frontend.

### Tasks
- [ ] Add request schemas for all admin payloads.
- [ ] Add query validation for filters and pagination.
- [ ] Standardize pagination response shape.
- [ ] Standardize sorting defaults where needed.
- [ ] Return consistent `404`, `409`, `422`, `401`, and `403` errors.

### Deliverables
- Consistent API ergonomics across all admin endpoints.

---

## 10. Web-session security and frontend integration

### Goal
Support the web frontend securely.

### Tasks
- [ ] Define admin web token transport strategy.
- [ ] Decide whether refresh token is returned in body or cookie.
- [ ] Configure CORS for the admin panel origin.
- [ ] Review session expiration values for admin sessions.
- [ ] Optionally add basic login rate limiting.
- [ ] Ensure logout semantics are correct for browser usage.

### Recommended strategy
- Preferred: refresh token in **httpOnly secure cookie**.
- Simpler initial delivery: bearer tokens managed by frontend.

### Deliverables
- Explicit security model for web admin sessions.

---

## 11. Testing

### Goal
Cover the key business and security behavior for the admin panel.

### Tasks
- [ ] Test successful admin login.
- [ ] Test invalid password login.
- [ ] Test disabled admin login.
- [ ] Test non-admin access to `/admin/*` returns `403`.
- [ ] Test schedule creation.
- [ ] Test schedule activation deactivates previous active schedule.
- [ ] Test editing active schedule returns `409`.
- [ ] Test deleting active schedule returns `409`.
- [ ] Test duplicate user creation returns `409`.
- [ ] Test email update is rejected.
- [ ] Test self-delete / self-deactivation is rejected.
- [ ] Test devices filter by `active` / `inactive`.
- [ ] Test reports filtering and summary.

### Deliverables
- Regression coverage for the most failure-prone admin flows.

---

## Suggested implementation order

1. Admin web authentication model
2. User model hardening
3. Admin authorization middleware
4. Admin users management
5. Admin schedules management
6. Admin messages management
7. Admin devices monitoring
8. Reminder reports
9. Validation, filtering, and pagination
10. Web-session security details
11. Testing

---

## Definition of done for Phase 2

- [ ] Admin web login works with password-based authentication.
- [ ] Admin and desktop auth flows coexist without ambiguity.
- [ ] All `/admin/*` routes require authenticated admin users.
- [ ] Schedule activation rules are enforced transactionally.
- [ ] User email immutability is enforced.
- [ ] Admin self-delete / self-deactivation is blocked.
- [ ] Devices endpoint supports operational filtering.
- [ ] Reports endpoint returns correct filters + summary data.
- [ ] Critical Phase 2 tests pass.
