# Admin Web API

Integration guide for the admin web client.

## Quick path

1. Run `pnpm run migrate` and `pnpm run seed`.
2. Log in with `dev-admin@local.test` and `dev-admin-1234`.
3. Copy `data.accessToken` into `Authorization: Bearer <token>`.
4. Use `data.refreshToken` with `POST /auth/refresh` when the access token expires.

## Base URL

`http://localhost:3000/v1`

## Seed credentials

| Field | Value |
| --- | --- |
| Username | `dev-admin` |
| Email | `dev-admin@local.test` |
| Password | `dev-admin-1234` |
| Role | `admin` |

## Response envelope

Successful JSON responses use this shape:

```json
{
  "data": {},
  "meta": {
    "timestamp": "2026-07-12T16:30:00.000Z"
  }
}
```

Paginated admin lists add `meta.pagination`. `POST /auth/logout` and `DELETE` endpoints return `204 No Content` with no JSON body.

## Authentication

### POST /auth/login

Creates an admin web session. Login accepts `email + password` only.

Request body:

```json
{
  "email": "dev-admin@local.test",
  "password": "dev-admin-1234"
}
```

Example response:

```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.admin-access",
    "accessTokenExpiresAt": "2026-07-12T16:45:00.000Z",
    "refreshToken": "rt_admin_web_refresh_token",
    "refreshTokenExpiresAt": "2026-08-11T16:30:00.000Z",
    "user": {
      "id": "33333333-3333-3333-3333-333333333331",
      "username": "dev-admin",
      "email": "dev-admin@local.test",
      "role": "admin"
    }
  },
  "meta": {
    "timestamp": "2026-07-12T16:30:00.000Z"
  }
}
```

### POST /auth/refresh

Rotates the refresh token for the current admin session.

Request body:

```json
{
  "refreshToken": "rt_admin_web_refresh_token"
}
```

Example response:

```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.admin-access-rotated",
    "accessTokenExpiresAt": "2026-07-12T17:00:00.000Z",
    "refreshToken": "rt_admin_web_refresh_token_rotated",
    "refreshTokenExpiresAt": "2026-08-11T16:45:00.000Z"
  },
  "meta": {
    "timestamp": "2026-07-12T16:45:00.000Z"
  }
}
```

### POST /auth/logout

Revokes the authenticated session.

Headers:

```text
Authorization: Bearer <accessToken>
```

Example response:

```text
204 No Content
```

## Required headers

| Header | Required for |
| --- | --- |
| `Content-Type: application/json` | All POST and PATCH requests with a body |
| `Authorization: Bearer <accessToken>` | All `/admin/*` routes and `POST /auth/logout` |

## Admin endpoints

### GET /admin/schedules?page=1&limit=20

Lists schedules.

Example response:

```json
{
  "data": [
    {
      "id": "11111111-1111-1111-1111-111111111112",
      "label": "Focus sprint schedule",
      "durationSeconds": 45,
      "times": ["09:30", "13:00", "16:30"],
      "isActive": false,
      "createdBy": {
        "id": "33333333-3333-3333-3333-333333333331",
        "username": "dev-admin"
      },
      "createdAt": "2026-07-12T15:00:00.000Z",
      "updatedAt": "2026-07-12T15:00:00.000Z"
    },
    {
      "id": "11111111-1111-1111-1111-111111111111",
      "label": "Standard schedule",
      "durationSeconds": 30,
      "times": ["10:00", "12:00", "15:00"],
      "isActive": true,
      "createdBy": {
        "id": "33333333-3333-3333-3333-333333333331",
        "username": "dev-admin"
      },
      "createdAt": "2026-07-12T14:00:00.000Z",
      "updatedAt": "2026-07-12T14:00:00.000Z"
    }
  ],
  "meta": {
    "timestamp": "2026-07-12T16:30:00.000Z",
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 2
    }
  }
}
```

### POST /admin/schedules

Creates a new inactive schedule.

Request body:

```json
{
  "label": "Deep work afternoon",
  "durationSeconds": 40,
  "times": ["10:00", "12:30", "15:30"]
}
```

Example response:

```json
{
  "data": {
    "id": "66666666-6666-6666-6666-666666666661",
    "label": "Deep work afternoon",
    "durationSeconds": 40,
    "times": ["10:00", "12:30", "15:30"],
    "isActive": false,
    "createdBy": {
      "id": "33333333-3333-3333-3333-333333333331",
      "username": "dev-admin"
    },
    "createdAt": "2026-07-12T16:31:00.000Z",
    "updatedAt": "2026-07-12T16:31:00.000Z"
  },
  "meta": {
    "timestamp": "2026-07-12T16:31:00.000Z"
  }
}
```

### PATCH /admin/schedules/:id

Updates an inactive schedule only.

Request body:

```json
{
  "label": "Deep work afternoon v2",
  "times": ["08:30", "14:30"]
}
```

Example response:

```json
{
  "data": {
    "id": "11111111-1111-1111-1111-111111111112",
    "label": "Deep work afternoon v2",
    "durationSeconds": 45,
    "times": ["08:30", "14:30"],
    "isActive": false,
    "createdBy": {
      "id": "33333333-3333-3333-3333-333333333331",
      "username": "dev-admin"
    },
    "createdAt": "2026-07-12T15:00:00.000Z",
    "updatedAt": "2026-07-12T16:35:00.000Z"
  },
  "meta": {
    "timestamp": "2026-07-12T16:35:00.000Z"
  }
}
```

### POST /admin/schedules/:id/activate

Activates the requested schedule and deactivates the previous active schedule when needed.

Example response:

```json
{
  "data": {
    "activated": {
      "id": "11111111-1111-1111-1111-111111111112",
      "label": "Focus sprint schedule",
      "durationSeconds": 45,
      "times": ["09:30", "13:00", "16:30"],
      "isActive": true,
      "createdBy": {
        "id": "33333333-3333-3333-3333-333333333331",
        "username": "dev-admin"
      },
      "createdAt": "2026-07-12T15:00:00.000Z",
      "updatedAt": "2026-07-12T16:40:00.000Z"
    },
    "deactivated": {
      "id": "11111111-1111-1111-1111-111111111111",
      "label": "Standard schedule",
      "durationSeconds": 30,
      "times": ["10:00", "12:00", "15:00"],
      "isActive": false,
      "createdBy": {
        "id": "33333333-3333-3333-3333-333333333331",
        "username": "dev-admin"
      },
      "createdAt": "2026-07-12T14:00:00.000Z",
      "updatedAt": "2026-07-12T16:40:00.000Z"
    }
  },
  "meta": {
    "timestamp": "2026-07-12T16:40:00.000Z"
  }
}
```

### DELETE /admin/schedules/:id

Deletes an inactive schedule.

Example response:

```text
204 No Content
```

### GET /admin/messages?page=1&limit=20&isActive=true

Lists messages. `isActive` is optional.

Example response:

```json
{
  "data": [
    {
      "id": "22222222-2222-2222-2222-222222222221",
      "content": "Time to stretch your neck and shoulders.",
      "isActive": true,
      "createdAt": "2026-07-12T14:05:00.000Z",
      "updatedAt": "2026-07-12T14:05:00.000Z"
    },
    {
      "id": "22222222-2222-2222-2222-222222222222",
      "content": "Stand up and walk for a few minutes.",
      "isActive": true,
      "createdAt": "2026-07-12T14:06:00.000Z",
      "updatedAt": "2026-07-12T14:06:00.000Z"
    }
  ],
  "meta": {
    "timestamp": "2026-07-12T16:30:00.000Z",
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 2
    }
  }
}
```

### POST /admin/messages

Creates a message.

Request body:

```json
{
  "content": "Look away from the screen for 20 seconds.",
  "isActive": true
}
```

Example response:

```json
{
  "data": {
    "id": "66666666-6666-6666-6666-666666666662",
    "content": "Look away from the screen for 20 seconds.",
    "isActive": true,
    "createdAt": "2026-07-12T16:41:00.000Z",
    "updatedAt": "2026-07-12T16:41:00.000Z"
  },
  "meta": {
    "timestamp": "2026-07-12T16:41:00.000Z"
  }
}
```

### PATCH /admin/messages/:id

Updates message content and/or active state.

Request body:

```json
{
  "isActive": false
}
```

Example response:

```json
{
  "data": {
    "id": "22222222-2222-2222-2222-222222222223",
    "content": "Take a short pause and drink a glass of water.",
    "isActive": false,
    "createdAt": "2026-07-12T14:07:00.000Z",
    "updatedAt": "2026-07-12T16:42:00.000Z"
  },
  "meta": {
    "timestamp": "2026-07-12T16:42:00.000Z"
  }
}
```

### DELETE /admin/messages/:id

Deletes a message.

Example response:

```text
204 No Content
```

### GET /admin/users?page=1&limit=20

Lists users.

Example response:

```json
{
  "data": [
    {
      "id": "33333333-3333-3333-3333-333333333331",
      "username": "dev-admin",
      "email": "dev-admin@local.test",
      "role": "admin",
      "isActive": true,
      "createdAt": "2026-07-12T14:00:00.000Z",
      "updatedAt": "2026-07-12T14:00:00.000Z"
    },
    {
      "id": "33333333-3333-3333-3333-333333333332",
      "username": "desktop-user",
      "email": "desktop-user@local.test",
      "role": "user",
      "isActive": true,
      "createdAt": "2026-07-12T14:01:00.000Z",
      "updatedAt": "2026-07-12T14:01:00.000Z"
    }
  ],
  "meta": {
    "timestamp": "2026-07-12T16:30:00.000Z",
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 2
    }
  }
}
```

### POST /admin/users

Creates a managed user.

Request body:

```json
{
  "username": "managed-user",
  "email": "managed-user@example.com",
  "password": "password123",
  "role": "user"
}
```

Example response:

```json
{
  "data": {
    "id": "66666666-6666-6666-6666-666666666663",
    "username": "managed-user",
    "email": "managed-user@example.com",
    "role": "user",
    "isActive": true,
    "createdAt": "2026-07-12T16:43:00.000Z",
    "updatedAt": "2026-07-12T16:43:00.000Z"
  },
  "meta": {
    "timestamp": "2026-07-12T16:43:00.000Z"
  }
}
```

### PATCH /admin/users/:id

Updates `username`, `role`, and/or `isActive`. `email` is immutable.

Request body:

```json
{
  "username": "managed-user-updated",
  "role": "admin"
}
```

Example response:

```json
{
  "data": {
    "id": "66666666-6666-6666-6666-666666666663",
    "username": "managed-user-updated",
    "email": "managed-user@example.com",
    "role": "admin",
    "isActive": true,
    "createdAt": "2026-07-12T16:43:00.000Z",
    "updatedAt": "2026-07-12T16:44:00.000Z"
  },
  "meta": {
    "timestamp": "2026-07-12T16:44:00.000Z"
  }
}
```

### DELETE /admin/users/:id

Soft-deletes a user by setting `isActive` to `false`.

Example response:

```text
204 No Content
```

### GET /admin/devices?page=1&limit=20&status=active

Lists devices. Optional filters: `status=active|inactive` and `userId=<uuid>`.

Example response:

```json
{
  "data": [
    {
      "id": "44444444-4444-4444-4444-444444444441",
      "machineName": "QA-DESKTOP-01",
      "ipAddress": "192.168.10.10",
      "appVersion": "1.2.0",
      "lastSeen": "2026-07-12T16:15:00.000Z",
      "status": "active",
      "user": {
        "id": "33333333-3333-3333-3333-333333333332",
        "username": "desktop-user",
        "email": "desktop-user@local.test"
      },
      "createdAt": "2026-07-12T14:10:00.000Z"
    }
  ],
  "meta": {
    "timestamp": "2026-07-12T16:30:00.000Z",
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 1
    }
  }
}
```

### GET /admin/reports/reminders?page=1&limit=20

Lists reminder log events. Optional filters: `from`, `to`, `deviceId`, and `userId`.

Example response:

```json
{
  "data": [
    {
      "id": "55555555-5555-5555-5555-555555555552",
      "shownAt": "2026-07-12T14:30:00.000Z",
      "message": {
        "id": "22222222-2222-2222-2222-222222222222",
        "content": "Stand up and walk for a few minutes."
      },
      "device": {
        "id": "44444444-4444-4444-4444-444444444441",
        "machineName": "QA-DESKTOP-01"
      },
      "user": {
        "id": "33333333-3333-3333-3333-333333333332",
        "username": "desktop-user"
      }
    },
    {
      "id": "55555555-5555-5555-5555-555555555551",
      "shownAt": "2026-07-11T16:30:00.000Z",
      "message": {
        "id": "22222222-2222-2222-2222-222222222221",
        "content": "Time to stretch your neck and shoulders."
      },
      "device": {
        "id": "44444444-4444-4444-4444-444444444441",
        "machineName": "QA-DESKTOP-01"
      },
      "user": {
        "id": "33333333-3333-3333-3333-333333333332",
        "username": "desktop-user"
      }
    }
  ],
  "meta": {
    "timestamp": "2026-07-12T16:30:00.000Z",
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 2
    },
    "summary": {
      "totalReminders": 2,
      "uniqueDevices": 1,
      "periodFrom": "2026-07-05T16:30:00.000Z",
      "periodTo": "2026-07-12T16:30:00.000Z"
    }
  }
}
```

## Business rules that matter

| Rule | Result |
| --- | --- |
| Admin login requires a valid email address | Non-email login payloads fail validation with `422 VALIDATION_ERROR` |
| Admin routes require an authenticated `web-admin` session | Desktop tokens cannot access `/admin/*` |
| Active schedules cannot be updated or deleted | Those requests return `409 CONFLICT` |
| User email is immutable | Changing `email` returns `409 CONFLICT` |
| Admins cannot deactivate or delete their own account | Those requests return `409 CONFLICT` |
| Refresh tokens rotate on every successful refresh | Reusing an old refresh token returns `401 UNAUTHORIZED` |

## Common errors

| Status | Code | Typical reason |
| --- | --- | --- |
| `401` | `UNAUTHORIZED` | Missing bearer token, invalid access token, invalid refresh token, or revoked session |
| `403` | `FORBIDDEN` | Authenticated user is not an admin, session is not `web-admin`, or account is disabled |
| `404` | `NOT_FOUND` | Schedule, message, or user does not exist |
| `409` | `CONFLICT` | Duplicate username, duplicate email, immutable email change, active schedule edit/delete, or self-protection rule |
| `422` | `VALIDATION_ERROR` | Invalid email, UUID, pagination, or request body |
