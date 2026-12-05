# API Specification — Mobile Number Tracker

**Base URL**: `/api`  
**Auth**: HttpOnly JWT cookie (`auth_token`)

---

## Standard Response Shapes

```json
// Success
{ "success": true, "message": "...", "data": {}, "meta": null }

// Error
{ "success": false, "message": "...", "error": { "code": "ERROR_CODE", "details": [] } }
```

---

## Authentication

### POST /api/auth/register
**Body**: `{ name, email, password }`  
**Response 201**: `{ success, message, data: { id, name, email } }`

### POST /api/auth/login
**Body**: `{ email, password }`  
**Response 200**: Sets `auth_token` cookie. `{ success, message, data: { id, name, email } }`

### POST /api/auth/logout
**Auth required**  
**Response 200**: Clears cookie.

### GET /api/auth/me
**Auth required**  
**Response 200**: `{ success, data: { id, name, email, phone, phoneVerified } }`

---

## Users

### GET /api/users/profile
**Auth required**  
**Response 200**: Full user profile

### PATCH /api/users/profile
**Auth required**  
**Body**: `{ name?, phone? }`  
**Response 200**: Updated profile

### POST /api/users/verify-phone
**Auth required**  
**Body**: `{ phone }`  
**Response 200**: Sends OTP (mock)

### POST /api/users/confirm-phone
**Auth required**  
**Body**: `{ code }`  
**Response 200**: Sets `phoneVerified = true`

---

## Devices

### GET /api/devices
**Auth required**  
**Response 200**: `{ data: Device[] }`

### POST /api/devices
**Auth required**  
**Body**: `{ name, platform }`  
**Response 201**: `{ data: { id, name, token, platform, consentGranted } }`

### GET /api/devices/:deviceId
**Auth required + owner**  
**Response 200**: Single device

### PATCH /api/devices/:deviceId
**Auth required + owner**  
**Body**: `{ name?, isActive? }`  
**Response 200**: Updated device

### DELETE /api/devices/:deviceId
**Auth required + owner**  
**Response 200**: Deleted

### POST /api/devices/:deviceId/consent
**Auth required + owner**  
**Body**: `{ granted: boolean }`  
**Response 200**: Consent updated

### GET /api/devices/:deviceId/location
**Auth required + owner**  
**Response 200**: Last known location

---

## Location

### POST /api/location/push
**Device token auth** (Bearer token in Authorization header)  
**Body**: `{ latitude, longitude, accuracy?, altitude?, speed?, heading?, timestamp }`  
**Response 200**: Location saved

### GET /api/location/history
**Auth required**  
**Query**: `deviceId, from?, to?, limit?`  
**Response 200**: `{ data: LocationEvent[] }`

---

## System

### GET /api/health
**Public**  
**Response 200**: `{ status: "ok", db: "connected", timestamp }`

---

## Error Codes

| Code | HTTP |
|---|---|
| VALIDATION_ERROR | 400 |
| UNAUTHORIZED | 401 |
| FORBIDDEN | 403 |
| NOT_FOUND | 404 |
| CONFLICT | 409 |
| RATE_LIMITED | 429 |
| INTERNAL_ERROR | 500 |
