# Phase 2 — Execution Tasks

This file turns the Phase 2 backlog into an execution-ready task sequence.

## Workstream 1 — Admin authentication foundation

### T2-1. Extend user auth model
- [ ] Review current Phase 1 auth/session implementation.
- [ ] Define how `web-admin` sessions coexist with `desktop` sessions.
- [ ] Add session-type support in the auth/session layer.
- [ ] Confirm token payload fields needed for admin authorization.

### T2-2. Add password hashing support
- [ ] Install and configure `bcrypt`.
- [ ] Create password hash helper.
- [ ] Create password verification helper.
- [ ] Add guardrails for users without usable password hashes.

### T2-3. Add admin login endpoint
- [ ] Create `POST /auth/login` route.
- [ ] Create login request schema.
- [ ] Support login by `email` or `username`.
- [ ] Validate password.
- [ ] Reject inactive users.
- [ ] Reject non-admin users.
- [ ] Issue access token + refresh token for `web-admin` sessions.

### T2-4. Extend refresh/logout flows
- [ ] Ensure `POST /auth/refresh` supports `web-admin` sessions.
- [ ] Ensure refresh rotation works for admin sessions.
- [ ] Ensure `POST /auth/logout` revokes admin sessions correctly.
- [ ] Add tests for mixed desktop/admin session behavior.

---

## Workstream 2 — Authorization and admin route protection

### T2-5. Add admin authorization middleware
- [ ] Implement `requireAdmin` middleware.
- [ ] Reuse `authenticate` middleware.
- [ ] Reuse active-user validation.
- [ ] Return `401` for missing/invalid auth.
- [ ] Return `403` for authenticated non-admin users.

### T2-6. Mount admin route group
- [ ] Create `/admin` route module.
- [ ] Apply shared admin middleware at route-group level.
- [ ] Keep route registration modular by resource.

---

## Workstream 3 — Admin user management

### T2-7. Prepare user repository/services for admin use
- [ ] Add lookup by `username`.
- [ ] Add uniqueness checks for `email` and `username`.
- [ ] Add create-user flow with password hashing.
- [ ] Add update-user flow with immutable-email enforcement.
- [ ] Add self-protection checks for admin self-delete/self-disable.

### T2-8. Implement `GET /admin/users`
- [ ] Create route.
- [ ] Create controller.
- [ ] Create service.
- [ ] Return user list in API response envelope.

### T2-9. Implement `POST /admin/users`
- [ ] Create request schema.
- [ ] Validate `username`, `email`, `password`, `role`.
- [ ] Hash password before persistence.
- [ ] Return created user without `password_hash`.
- [ ] Return `409` on duplicate username/email.

### T2-10. Implement `PATCH /admin/users/:id`
- [ ] Create request schema.
- [ ] Forbid `email` changes.
- [ ] Allow controlled updates to `role`, `isActive`, and allowed fields.
- [ ] Block self-deactivation.

### T2-11. Implement `DELETE /admin/users/:id`
- [ ] Soft delete / deactivate user.
- [ ] Block self-delete.
- [ ] Return `204`.

---

## Workstream 4 — Admin schedules management

### T2-12. Implement `GET /admin/schedules`
- [ ] Create route.
- [ ] Create controller.
- [ ] Create service.
- [ ] Add pagination.
- [ ] Return active schedule first.

### T2-13. Implement `POST /admin/schedules`
- [ ] Create request schema.
- [ ] Validate `label`, `durationSeconds`, and daily `times`.
- [ ] Persist `created_by` from authenticated admin.

### T2-14. Implement `PATCH /admin/schedules/:id`
- [ ] Create request schema.
- [ ] Allow partial updates.
- [ ] Return `409` when editing the active schedule.

### T2-15. Implement `POST /admin/schedules/:id/activate`
- [ ] Activate target schedule.
- [ ] Deactivate previous active schedule.
- [ ] Wrap in a transaction.
- [ ] Return both `activated` and `deactivated` objects.

### T2-16. Implement `DELETE /admin/schedules/:id`
- [ ] Prevent deletion of active schedule.
- [ ] Return `409` when blocked.
- [ ] Return `204` on success.

---

## Workstream 5 — Admin messages management

### T2-17. Implement `GET /admin/messages`
- [ ] Create route.
- [ ] Create controller.
- [ ] Create service.
- [ ] Add pagination.
- [ ] Add `isActive` filter.

### T2-18. Implement `POST /admin/messages`
- [ ] Create request schema.
- [ ] Validate content length and `isActive`.
- [ ] Persist message.

### T2-19. Implement `PATCH /admin/messages/:id`
- [ ] Create request schema.
- [ ] Allow partial updates of content and active state.

### T2-20. Implement `DELETE /admin/messages/:id`
- [ ] Delete message.
- [ ] Preserve reminder log history through existing FK behavior.
- [ ] Return `204`.

---

## Workstream 6 — Admin devices monitoring

### T2-21. Implement `GET /admin/devices`
- [ ] Create route.
- [ ] Create controller.
- [ ] Create service.
- [ ] Join devices with user data.
- [ ] Add `status` filter.
- [ ] Add `userId` filter.
- [ ] Add pagination.
- [ ] Derive `active` / `inactive` from `last_seen < 2h`.

---

## Workstream 7 — Reminder reports

### T2-22. Implement `GET /admin/reports/reminders`
- [ ] Create route.
- [ ] Create controller.
- [ ] Create service.
- [ ] Add filters: `from`, `to`, `deviceId`, `userId`, `page`, `limit`.
- [ ] Join reminder logs with messages, devices, and users.
- [ ] Return nested objects matching the spec.
- [ ] Add summary block.

---

## Workstream 8 — Shared validation and query ergonomics

### T2-23. Add admin request schemas
- [ ] Schedules schemas.
- [ ] Messages schemas.
- [ ] Users schemas.
- [ ] Login schema.

### T2-24. Add shared query validation
- [ ] Pagination schema.
- [ ] Boolean query parsing.
- [ ] Date-range parsing for reports.
- [ ] Enum parsing for device status.

### T2-25. Standardize pagination/meta responses
- [ ] Reuse a shared pagination builder.
- [ ] Ensure consistent `meta.pagination` shape.
- [ ] Add timestamps where required.

---

## Workstream 9 — Web admin session security

### T2-26. Define token transport strategy
- [ ] Decide body vs cookie transport for refresh token.
- [ ] If cookies are used, add cookie handling support.
- [ ] Document expected frontend integration.

### T2-27. Configure admin web security settings
- [ ] Add/adjust CORS for admin frontend origin.
- [ ] Review TTL values for web-admin sessions.
- [ ] Optionally add login rate limiting hook or placeholder.

---

## Workstream 10 — Testing

### T2-28. Auth and authorization tests
- [ ] Test successful admin login.
- [ ] Test invalid password.
- [ ] Test inactive admin rejected.
- [ ] Test non-admin rejected from `/admin/*`.
- [ ] Test refresh/logout for web-admin session.

### T2-29. Admin CRUD tests
- [ ] Test create user.
- [ ] Test duplicate username/email conflict.
- [ ] Test immutable email rejection.
- [ ] Test self-delete blocked.
- [ ] Test self-deactivation blocked.
- [ ] Test create schedule.
- [ ] Test activate schedule deactivates previous one.
- [ ] Test edit active schedule blocked.
- [ ] Test delete active schedule blocked.
- [ ] Test create/update/delete message.

### T2-30. Devices and reports tests
- [ ] Test devices filter by `active`.
- [ ] Test devices filter by `inactive`.
- [ ] Test devices filter by `userId`.
- [ ] Test reports date filtering.
- [ ] Test reports summary payload.

---

## Suggested execution order

1. T2-1 → T2-4
2. T2-5 → T2-6
3. T2-7 → T2-11
4. T2-12 → T2-16
5. T2-17 → T2-20
6. T2-21 → T2-22
7. T2-23 → T2-27
8. T2-28 → T2-30

---

## First implementation slice

If you want the critical path first, start here:

1. T2-1
2. T2-2
3. T2-3
4. T2-4
5. T2-5
6. T2-6
7. T2-7
8. T2-9
9. T2-28

That gives you the admin login foundation and the first secure admin capability.
