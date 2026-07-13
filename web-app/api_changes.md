# Admin Schedule API Changes

This document summarizes the breaking API changes for admin schedule management after replacing interval-based reminders with fixed daily times.

## What changed

The schedule model no longer uses `frequencyMinutes`.

It now uses:

- `durationSeconds`
- `times: string[]`

Each entry in `times` must use `HH:mm` format.

Example:

```json
{
  "label": "Office schedule",
  "durationSeconds": 30,
  "times": ["10:00", "12:00", "15:00"]
}
```

---

## Validation rules

| Field | Rule |
| --- | --- |
| `label` | Required string |
| `durationSeconds` | Integer between `5` and `300` |
| `times` | Required non-empty array |
| `times[]` | `HH:mm` format |
| `times[]` | No duplicates allowed |

---

## GET /admin/schedules

### Old shape

```json
{
  "id": "...",
  "label": "Standard schedule",
  "frequencyMinutes": 45,
  "durationSeconds": 30,
  "isActive": true
}
```

### New shape

```json
{
  "data": [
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
      "total": 1
    }
  }
}
```

---

## POST /admin/schedules

### Old request

```json
{
  "label": "Standard schedule",
  "frequencyMinutes": 45,
  "durationSeconds": 30
}
```

### New request

```json
{
  "label": "Standard schedule",
  "durationSeconds": 30,
  "times": ["10:00", "12:00", "15:00"]
}
```

### New response

```json
{
  "data": {
    "id": "66666666-6666-6666-6666-666666666661",
    "label": "Standard schedule",
    "durationSeconds": 30,
    "times": ["10:00", "12:00", "15:00"],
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

---

## PATCH /admin/schedules/:id

### Old request

```json
{
  "label": "Standard schedule v2",
  "frequencyMinutes": 30
}
```

### New request

```json
{
  "label": "Standard schedule v2",
  "times": ["09:00", "11:30", "15:30"]
}
```

### New response

```json
{
  "data": {
    "id": "11111111-1111-1111-1111-111111111111",
    "label": "Standard schedule v2",
    "durationSeconds": 30,
    "times": ["09:00", "11:30", "15:30"],
    "isActive": false,
    "createdBy": {
      "id": "33333333-3333-3333-3333-333333333331",
      "username": "dev-admin"
    },
    "createdAt": "2026-07-12T14:00:00.000Z",
    "updatedAt": "2026-07-12T16:35:00.000Z"
  },
  "meta": {
    "timestamp": "2026-07-12T16:35:00.000Z"
  }
}
```

---

## POST /admin/schedules/:id/activate

### New response

```json
{
  "data": {
    "activated": {
      "id": "11111111-1111-1111-1111-111111111112",
      "label": "Focus sprint schedule",
      "durationSeconds": 45,
      "times": ["09:30", "13:00", "16:30"],
      "isActive": true
    },
    "deactivated": {
      "id": "11111111-1111-1111-1111-111111111111",
      "label": "Standard schedule",
      "durationSeconds": 30,
      "times": ["10:00", "12:00", "15:00"],
      "isActive": false
    }
  },
  "meta": {
    "timestamp": "2026-07-12T16:40:00.000Z"
  }
}
```

---

## Breaking change checklist for admin clients

- Remove all use of `frequencyMinutes`
- Send `times` when creating schedules
- Send `times` when updating schedules
- Read `times` from schedule list/detail responses
- Validate time inputs as `HH:mm`
