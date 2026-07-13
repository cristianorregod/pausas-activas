# Desktop Config API Changes

This document summarizes the breaking API changes for the desktop client after replacing interval-based reminders with fixed daily times.

## What changed

The `/config` response no longer returns `frequencyMinutes`.

It now returns:

- `durationSeconds`
- `times: string[]`

Example:

```json
{
  "label": "Standard schedule",
  "durationSeconds": 30,
  "times": ["10:00", "12:00", "15:00"]
}
```

---

## GET /config

### Old response shape

```json
{
  "data": {
    "schedule": {
      "id": "11111111-1111-1111-1111-111111111111",
      "frequencyMinutes": 45,
      "durationSeconds": 30,
      "label": "Standard schedule"
    },
    "messages": [
      {
        "id": "22222222-2222-2222-2222-222222222221",
        "content": "Time to stretch your neck and shoulders."
      }
    ]
  }
}
```

### New response shape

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
        "content": "Stand up and walk for five minutes."
      }
    ]
  },
  "meta": {
    "timestamp": "2026-07-12T16:30:00.000Z"
  }
}
```

---

## New contract rules for desktop

| Field | Meaning |
| --- | --- |
| `schedule.times` | Daily reminder times in `HH:mm` format |
| `schedule.durationSeconds` | Popup duration |
| `schedule.label` | Human-readable schedule name |

---

## Desktop client impact

The desktop app must stop using interval-based logic like:

- `schedule.frequencyMinutes`
- "show again in X minutes"

It must now:

1. Read `schedule.times`
2. Parse each entry as a daily local time
3. Compute the next upcoming time for the current day
4. If all times already passed today, schedule the first one for the next day

---

## Example schedule payload

```json
{
  "schedule": {
    "id": "11111111-1111-1111-1111-111111111111",
    "label": "Standard schedule",
    "durationSeconds": 30,
    "times": ["10:00", "12:00", "15:00"]
  }
}
```

---

## Breaking change checklist for desktop clients

- Remove all reads of `schedule.frequencyMinutes`
- Parse `schedule.times` instead
- Rework local reminder planning to use explicit daily times
- Keep using `durationSeconds` as before
