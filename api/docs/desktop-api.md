# Desktop API

Integration guide for the desktop client flow.

## Quick path

1. Register a device with `POST /auth/register-device`.
2. Store `data.accessToken`, `data.refreshToken`, `data.user.id`, and `data.device.id` locally.
3. Poll `GET /config`, send `PATCH /devices/heartbeat`, and post `POST /reminder-logs` with the bearer token.
4. Refresh with `POST /auth/refresh` when needed and revoke with `POST /auth/logout` on sign-out.

## Base URL

`http://localhost:3000/v1`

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

`POST /auth/logout` returns `204 No Content` with no JSON body.

## Desktop authentication behavior

| Behavior | Detail |
| --- | --- |
| Session type | Desktop flows create a `desktop` session |
| First-run auth | `POST /auth/register-device` creates the user if the email does not exist |
| Re-registration | Reusing the same `email + machineName` updates the device and returns `200` |
| Access scope | Desktop tokens can use desktop endpoints only |
| Refresh transport | Refresh token is sent in JSON, not cookies |
| Logout | Revokes the current session and invalidates the access token |

## Required headers

| Header | Required for |
| --- | --- |
| `Content-Type: application/json` | All POST and PATCH requests with a body |
| `Authorization: Bearer <accessToken>` | `/config`, `/devices/*`, `/reminder-logs`, and `POST /auth/logout` |

## Authentication endpoints

### POST /auth/register-device

Creates or resumes a desktop session.

Request body:

```json
{
  "email": "qa.user@example.com",
  "machineName": "QA-DESKTOP-01",
  "appVersion": "1.0.0",
  "ipAddress": "192.168.10.20"
}
```

`ipAddress` is optional.

Example `201 Created` response:

```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.desktop-access",
    "accessTokenExpiresAt": "2026-07-12T16:45:00.000Z",
    "refreshToken": "rt_desktop_refresh_token",
    "refreshTokenExpiresAt": "2026-08-11T16:30:00.000Z",
    "user": {
      "id": "66666666-6666-6666-6666-666666666664",
      "email": "qa.user@example.com",
      "role": "user"
    },
    "device": {
      "id": "66666666-6666-6666-6666-666666666665",
      "machineName": "QA-DESKTOP-01",
      "appVersion": "1.0.0",
      "lastSeen": "2026-07-12T16:30:00.000Z"
    }
  },
  "meta": {
    "timestamp": "2026-07-12T16:30:00.000Z"
  }
}
```

Example `200 OK` response for re-registration of the same `email + machineName`:

```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.desktop-access-updated",
    "accessTokenExpiresAt": "2026-07-12T17:00:00.000Z",
    "refreshToken": "rt_desktop_refresh_token_updated",
    "refreshTokenExpiresAt": "2026-08-11T16:45:00.000Z",
    "user": {
      "id": "66666666-6666-6666-6666-666666666664",
      "email": "qa.user@example.com",
      "role": "user"
    },
    "device": {
      "id": "66666666-6666-6666-6666-666666666665",
      "machineName": "QA-DESKTOP-01",
      "appVersion": "1.1.0",
      "lastSeen": "2026-07-12T16:45:00.000Z"
    }
  },
  "meta": {
    "timestamp": "2026-07-12T16:45:00.000Z"
  }
}
```

### POST /auth/refresh

Rotates the refresh token for the current desktop session.

Request body:

```json
{
  "refreshToken": "rt_desktop_refresh_token"
}
```

Example response:

```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.desktop-access-rotated",
    "accessTokenExpiresAt": "2026-07-12T17:00:00.000Z",
    "refreshToken": "rt_desktop_refresh_token_rotated",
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

## Desktop endpoints

### GET /config

Returns the active schedule and the currently active reminder messages.

Example response:

```json
{
  "data": {
    "schedule": {
      "id": "11111111-1111-1111-1111-111111111111",
      "durationSeconds": 30,
      "label": "Standard schedule",
      "times": ["10:00", "12:00", "15:00"]
    },
    "messages": [
      {
        "id": "22222222-2222-2222-2222-222222222221",
        "content": "Time to stretch your neck and shoulders."
      },
      {
        "id": "22222222-2222-2222-2222-222222222222",
        "content": "Stand up and walk for a few minutes."
      }
    ]
  },
  "meta": {
    "timestamp": "2026-07-12T16:30:00.000Z"
  }
}
```

If no active messages exist, the API returns the built-in fallback message:

```json
{
  "data": {
    "schedule": {
      "id": "11111111-1111-1111-1111-111111111111",
      "durationSeconds": 30,
      "label": "Standard schedule",
      "times": ["10:00", "12:00", "15:00"]
    },
    "messages": [
      {
        "id": null,
        "content": "Es momento de tomar una pausa activa."
      }
    ]
  },
  "meta": {
    "timestamp": "2026-07-12T16:30:00.000Z"
  }
}
```

### POST /devices/register

Registers an extra device for the authenticated desktop user, or updates the existing device when `machineName` already belongs to that user.

Request body:

```json
{
  "machineName": "QA-DESKTOP-02",
  "appVersion": "1.0.0",
  "ipAddress": "192.168.10.21"
}
```

Example response:

```json
{
  "data": {
    "id": "44444444-4444-4444-4444-444444444442",
    "userId": "33333333-3333-3333-3333-333333333332",
    "machineName": "QA-DESKTOP-02",
    "appVersion": "1.0.0",
    "ipAddress": "192.168.10.21",
    "lastSeen": "2026-07-12T16:32:00.000Z",
    "createdAt": "2026-07-12T16:32:00.000Z",
    "updatedAt": "2026-07-12T16:32:00.000Z"
  },
  "meta": {
    "timestamp": "2026-07-12T16:32:00.000Z"
  }
}
```

### PATCH /devices/heartbeat

Updates `lastSeen` and `appVersion` for an owned device.

Request body:

```json
{
  "deviceId": "44444444-4444-4444-4444-444444444441",
  "appVersion": "1.2.1"
}
```

Example response:

```json
{
  "data": {
    "id": "44444444-4444-4444-4444-444444444441",
    "userId": "33333333-3333-3333-3333-333333333332",
    "machineName": "QA-DESKTOP-01",
    "appVersion": "1.2.1",
    "ipAddress": "192.168.10.10",
    "lastSeen": "2026-07-12T16:35:00.000Z",
    "createdAt": "2026-07-12T14:10:00.000Z",
    "updatedAt": "2026-07-12T16:35:00.000Z"
  },
  "meta": {
    "timestamp": "2026-07-12T16:35:00.000Z"
  }
}
```

### POST /reminder-logs

Stores a reminder display event for an owned device.

Request body:

```json
{
  "deviceId": "44444444-4444-4444-4444-444444444441",
  "messageId": "22222222-2222-2222-2222-222222222221",
  "shownAt": "2026-07-12T16:40:00.000Z"
}
```

`messageId` can be `null` when the client showed a local fallback message.

Example response:

```json
{
  "data": {
    "id": "77777777-7777-7777-7777-777777777771"
  },
  "meta": {
    "timestamp": "2026-07-12T16:40:00.000Z"
  }
}
```

## Business rules that matter

| Rule | Result |
| --- | --- |
| Reusing the same `email + machineName` updates the current device | The endpoint returns `200 OK` instead of `201 Created` |
| Desktop routes require a `desktop` session | Admin web tokens fail with `403 FORBIDDEN` |
| `deviceId` must belong to the authenticated user | Ownership failures return `403 FORBIDDEN` |
| `GET /config` requires one active schedule | No active schedule returns `404 NOT_FOUND` |
| Refresh tokens rotate on every successful refresh | Reusing an old refresh token returns `401 UNAUTHORIZED` |

## Common errors

| Status | Code | Typical reason |
| --- | --- | --- |
| `401` | `UNAUTHORIZED` | Missing bearer token, invalid access token, invalid refresh token, or revoked session |
| `403` | `FORBIDDEN` | Account is disabled, device ownership check failed, or a non-desktop session hit a desktop route |
| `404` | `NOT_FOUND` | No active schedule exists or the target device does not exist |
| `422` | `VALIDATION_ERROR` | Invalid email, UUID, app version, datetime, or request body |
