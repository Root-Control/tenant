# RCSA NestJS Legacy Auth

Backend NestJS con autenticación legacy usando MongoDB local y JWT, además de endpoints internos para el flujo JIT con WorkOS.

## Configuración

### Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto con las siguientes variables:

```env
# MongoDB URI (default: REGNUM)
DB_REGNUM_MONGODB_URI=mongodb://127.0.0.1:27017/regnum-christi

# JWT Configuration (default: REGNUM)
DB_REGNUM_JWT_SECRET=dev_secret_change_me
DB_REGNUM_JWT_EXPIRES_IN=1d

# Internal API Key (default: REGNUM)
DB_REGNUM_INTERNAL_API_KEY=dev_internal_key
```

**Nota:** El sistema usa variables con prefijo `DB_REGNUM_*` para la configuración por defecto. También acepta variables sin prefijo (`JWT_SECRET`, `JWT_EXPIRES_IN`) como fallback.

### Instalación

```bash
npm install
```

### Ejecutar la aplicación

```bash
# Modo desarrollo (watch)
npm run start:dev

# Modo producción
npm run start:prod
```

La aplicación se ejecuta en `http://localhost:3000`

## Seed Automático

Al iniciar la aplicación, se crea automáticamente un usuario seed si no existe:

- **service**: `regnum`
- **email**: `l2oot.control@gmail.com`
- **username**: `l2oot.control`
- **password**: `Secretsystem1@`
- **has_admin_role**: `true`
- **is_migrated**: `false`

Este usuario se crea de forma idempotente (si ya existe, no se vuelve a crear).

## Endpoints

### 1. POST /auth/register

Registra un nuevo usuario.

**Request:**
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "username": "user",
    "password": "plaintext",
    "has_admin_role": false,
    "metadata": {}
  }'
```

**Response 201:**
```json
{
  "id": "<mongo_id>",
  "service": "rcsa",
  "email": "user@example.com",
  "username": "user",
  "has_admin_role": false,
  "is_migrated": false,
  "provider_user_id": null,
  "metadata": {}
}
```

**Errores:**
- `409`: `{ "error": "conflict", "code": "USER_EXISTS" }` - Usuario ya existe

### 2. POST /auth/login

Inicia sesión y obtiene un JWT.

**Request:**
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "plaintext"
  }'
```

**Response 200:**
```json
{
  "access_token": "jwt_token_here",
  "user": {
    "id": "<mongo_id>",
    "service": "rcsa",
    "email": "user@example.com",
    "username": "user",
    "has_admin_role": false,
    "is_migrated": false,
    "provider_user_id": null,
    "metadata": {}
  }
}
```

**Errores:**
- `401`: `{ "error": "invalid_credentials", "code": "INVALID_CREDENTIALS" }`

### 3. GET /auth/me

Obtiene la información del usuario autenticado (requiere JWT).

**Request:**
```bash
curl -X GET http://localhost:3000/auth/me \
  -H "Authorization: Bearer <jwt_token>"
```

**Response 200:**
```json
{
  "id": "<mongo_id>",
  "service": "rcsa",
  "email": "user@example.com",
  "username": "user",
  "has_admin_role": false,
  "is_migrated": false,
  "provider_user_id": null,
  "metadata": {}
}
```

### 4. POST /auth/password-check

Verifica credenciales (usado por el lambda SSO). No devuelve JWT.

**Request:**
```bash
curl -X POST http://localhost:3000/auth/password-check \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "plaintext"
  }'
```

**Response 200 (usuario migrado):**
```json
{
  "user_id": "<mongo_id>",
  "has_admin_role": false,
  "provider_user_id": "user_01...",
  "is_migrated": true,
  "metadata": {}
}
```

**Response 200 (usuario no migrado):**
```json
{
  "user_id": "<mongo_id>",
  "has_admin_role": false,
  "provider_user_id": null,
  "is_migrated": false,
  "metadata": {}
}
```

**Errores:**
- `401`: `{ "error": "invalid_credentials", "code": "LEGACY_AUTH_FAILED" }`

### 5. PATCH /internal/users/mark-migrated

Marca un usuario como migrado a WorkOS (requiere header `x-internal-key`).

**Request:**
```bash
curl -X PATCH http://localhost:3000/internal/users/mark-migrated \
  -H "Content-Type: application/json" \
  -H "x-internal-key: <DB_REGNUM_INTERNAL_API_KEY>" \
  -d '{
    "user_id": "<mongo_id>",
    "provider_user_id": "user_01ABCDEF..."
  }'
```

**Response 200:**
```json
{
  "status": "ok",
  "user_id": "<mongo_id>",
  "is_migrated": true,
  "provider_user_id": "user_01ABCDEF..."
}
```

**Errores:**
- `401`: `{ "error": "unauthorized", "code": "INVALID_INTERNAL_KEY" }` - Header x-internal-key inválido o faltante
- `404`: `{ "error": "not_found", "code": "USER_NOT_FOUND" }` - Usuario no encontrado
- `409`: `{ "error": "conflict", "code": "MIGRATION_CONFLICT" }` - Usuario ya migrado con diferente provider_user_id

## Estructura del Proyecto

```
src/
├── auth/              # Módulo de autenticación
│   ├── dto/           # DTOs de validación
│   ├── guards/        # Guards JWT
│   ├── strategies/    # Estrategia JWT
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   └── auth.module.ts
├── users/             # Módulo de usuarios
│   ├── schemas/       # Schema de MongoDB
│   ├── users.service.ts
│   └── users.module.ts
├── internal/          # Módulo de endpoints internos
│   ├── dto/
│   ├── guards/        # Guard de API key interna
│   ├── internal.controller.ts
│   └── internal.module.ts
├── seed/              # Módulo de seed
│   ├── seed.service.ts
│   └── seed.module.ts
├── common/            # Utilidades comunes
│   ├── normalize.ts   # Helper de normalización
│   └── errors.ts      # Clases de error personalizadas
├── app.module.ts
└── main.ts
```

## Características

- ✅ MongoDB local con Mongoose
- ✅ Passwords hasheados con bcrypt
- ✅ JWT para autenticación
- ✅ DTOs con class-validator
- ✅ Normalización automática (lowercase + trim)
- ✅ Errores consistentes `{ error, code }`
- ✅ No se loggean passwords
- ✅ Seed automático en OnModuleInit
- ✅ Índices únicos en MongoDB
- ✅ Endpoints internos protegidos con API key

## Requisitos

- Node.js >= 18
- MongoDB local ejecutándose en `mongodb://127.0.0.1:27017`
