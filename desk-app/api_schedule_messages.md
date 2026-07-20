# API de mensajes para desktop

Esta documentación cubre solo cómo la aplicación desktop recibe mensajes activos desde `GET /v1/config`. El endpoint requiere autenticación o sesión de tipo desktop.

## Obtener configuración con mensajes

`GET /v1/config`

No recibe query params ni body. Devuelve la configuración de agenda y la lista de mensajes activos ordenados por fecha de creación ascendente.

### Ejemplo

```http
GET /v1/config
```

### Respuesta 200

```json
{
  "data": {
    "schedule": {
      "id": "d8a5fa2e-43de-4d47-81f2-2eb8e4df0f2a",
      "durationSeconds": 300,
      "label": "Pausa activa",
      "times": ["09:30", "11:30", "15:30"]
    },
    "messages": [
      {
        "id": "7a6d2eb8-96b8-4a53-9ed8-0d9f3cce0c35",
        "title": "Pausa para movilidad",
        "content": "Dedica unos minutos a mover cuello, hombros y espalda.",
        "exercises": ["Movilidad de cuello", "Rotación de hombros", "Estiramiento de espalda"]
      }
    ]
  },
  "meta": {
    "timestamp": "2026-07-17T12:00:00.000Z"
  }
}
```

## Campos devueltos

### `data.schedule`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | uuid | Identificador de la agenda configurada. |
| `durationSeconds` | integer | Duración de la pausa en segundos. |
| `label` | string | Etiqueta visible de la pausa. |
| `times` | string[] | Horarios configurados para disparar pausas. |

### `data.messages[]`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | uuid \| null | Identificador del mensaje. Es `null` solo en el fallback. |
| `title` | string | Título del mensaje. |
| `content` | string | Contenido mostrado al usuario. |
| `exercises` | string[] | Lista de ejercicios sugeridos. |

## Fallback sin mensajes activos

Si no hay mensajes activos, `messages` contiene un único mensaje por defecto.

```json
{
  "data": {
    "schedule": {
      "id": "d8a5fa2e-43de-4d47-81f2-2eb8e4df0f2a",
      "durationSeconds": 300,
      "label": "Pausa activa",
      "times": ["09:30", "11:30", "15:30"]
    },
    "messages": [
      {
        "id": null,
        "title": "Active pause",
        "exercises": [],
        "content": "Es momento de tomar una pausa activa."
      }
    ]
  },
  "meta": {
    "timestamp": "2026-07-17T12:00:00.000Z"
  }
}
```

## Error general

Los errores usan el formato general de la API.

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "No autorizado"
  }
}
```
