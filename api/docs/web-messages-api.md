# API de mensajes para web/admin

Esta documentación cubre solo los endpoints de administración de mensajes bajo `/v1/admin/messages`. Todos requieren autenticación de administrador.

## Modelo de mensaje

```json
{
  "id": "7a6d2eb8-96b8-4a53-9ed8-0d9f3cce0c35",
  "title": "Pausa para movilidad",
  "content": "Dedica unos minutos a mover cuello, hombros y espalda.",
  "exercises": ["Movilidad de cuello", "Rotación de hombros", "Estiramiento de espalda"],
  "isActive": true,
  "createdAt": "2026-07-17T12:00:00.000Z",
  "updatedAt": "2026-07-17T12:00:00.000Z"
}
```

Las respuestas exitosas usan el formato:

```json
{
  "data": {},
  "meta": {
    "timestamp": "2026-07-17T12:00:00.000Z"
  }
}
```

Los errores usan el formato general:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Los datos enviados no son válidos",
    "details": []
  }
}
```

## Listar mensajes

`GET /v1/admin/messages`

Recibe filtros de paginación y estado. Devuelve mensajes con metadatos de paginación.

### Query

| Campo | Tipo | Reglas | Valor por defecto |
|-------|------|--------|-------------------|
| `page` | integer | Mayor o igual a `1` | `1` |
| `limit` | integer | Entre `1` y `100` | `20` |
| `isActive` | string | Opcional. `true` o `false` | Sin filtro |

### Ejemplo

```http
GET /v1/admin/messages?page=1&limit=20&isActive=true
```

### Respuesta 200

```json
{
  "data": [
    {
      "id": "7a6d2eb8-96b8-4a53-9ed8-0d9f3cce0c35",
      "title": "Pausa para movilidad",
      "content": "Dedica unos minutos a mover cuello, hombros y espalda.",
      "exercises": ["Movilidad de cuello", "Rotación de hombros", "Estiramiento de espalda"],
      "isActive": true,
      "createdAt": "2026-07-17T12:00:00.000Z",
      "updatedAt": "2026-07-17T12:00:00.000Z"
    }
  ],
  "meta": {
    "timestamp": "2026-07-17T12:00:00.000Z",
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 1
    }
  }
}
```

## Crear mensaje

`POST /v1/admin/messages`

Recibe los datos del mensaje. Devuelve el mensaje creado con estado HTTP `201`.

### Body

| Campo | Tipo | Reglas |
|-------|------|--------|
| `title` | string | Requerido. Se recorta. Entre `1` y `120` caracteres. |
| `content` | string | Requerido. Se recorta. Entre `10` y `300` caracteres. |
| `exercises` | string[] | Requerido. Cada elemento se recorta y debe tener entre `1` y `200` caracteres. |
| `isActive` | boolean | Opcional. Valor por defecto: `true`. |

### Request

```json
{
  "title": "Pausa para movilidad",
  "content": "Dedica unos minutos a mover cuello, hombros y espalda.",
  "exercises": ["Movilidad de cuello", "Rotación de hombros", "Estiramiento de espalda"],
  "isActive": true
}
```

### Respuesta 201

```json
{
  "data": {
    "id": "7a6d2eb8-96b8-4a53-9ed8-0d9f3cce0c35",
    "title": "Pausa para movilidad",
    "content": "Dedica unos minutos a mover cuello, hombros y espalda.",
    "exercises": ["Movilidad de cuello", "Rotación de hombros", "Estiramiento de espalda"],
    "isActive": true,
    "createdAt": "2026-07-17T12:00:00.000Z",
    "updatedAt": "2026-07-17T12:00:00.000Z"
  },
  "meta": {
    "timestamp": "2026-07-17T12:00:00.000Z"
  }
}
```

## Actualizar mensaje

`PATCH /v1/admin/messages/:id`

Recibe un UUID en `id` y un subconjunto no vacío de campos editables. Devuelve el mensaje actualizado. Si el mensaje no existe, devuelve `404`.

### Params

| Campo | Tipo | Reglas |
|-------|------|--------|
| `id` | uuid | Requerido. |

### Body

Puede incluir cualquier subconjunto no vacío de `title`, `content`, `exercises` e `isActive`. Las validaciones son las mismas que en creación.

### Request

```json
{
  "content": "Levanta la mirada de la pantalla y realiza una pausa breve con respiración profunda.",
  "isActive": false
}
```

### Respuesta 200

```json
{
  "data": {
    "id": "7a6d2eb8-96b8-4a53-9ed8-0d9f3cce0c35",
    "title": "Pausa para movilidad",
    "content": "Levanta la mirada de la pantalla y realiza una pausa breve con respiración profunda.",
    "exercises": ["Movilidad de cuello", "Rotación de hombros", "Estiramiento de espalda"],
    "isActive": false,
    "createdAt": "2026-07-17T12:00:00.000Z",
    "updatedAt": "2026-07-17T12:05:00.000Z"
  },
  "meta": {
    "timestamp": "2026-07-17T12:05:00.000Z"
  }
}
```

### Respuesta 404

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Mensaje no encontrado"
  }
}
```

## Eliminar mensaje

`DELETE /v1/admin/messages/:id`

Recibe un UUID en `id`. Elimina el mensaje y devuelve `204` sin cuerpo. Si el mensaje no existe, devuelve `404`.

### Params

| Campo | Tipo | Reglas |
|-------|------|--------|
| `id` | uuid | Requerido. |

### Ejemplo

```http
DELETE /v1/admin/messages/7a6d2eb8-96b8-4a53-9ed8-0d9f3cce0c35
```

### Respuesta 204

Sin cuerpo.

### Respuesta 404

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Mensaje no encontrado"
  }
}
```
