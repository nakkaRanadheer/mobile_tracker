# Security — Mobile Number Tracker

## Authentication

- **JWT** stored in an **HttpOnly, Secure, SameSite=Strict** cookie
- Tokens expire after **24 hours**; refresh via `/api/auth/refresh`
- Passwords hashed with **bcrypt** (cost factor 12)

## Authorization

Every protected route handler calls `requireAuth(request)` middleware which:
1. Reads the `auth_token` cookie
2. Verifies JWT signature and expiry
3. Attaches `session.userId` to the request context

Device ownership is checked at the service layer:
```typescript
if (device.userId.toString() !== session.userId) throw new ForbiddenError()
```

## Input Validation

All request bodies are parsed through **Zod** schemas before reaching service layer. Invalid payloads receive `400 VALIDATION_ERROR` with field-level details.

## Rate Limiting

| Endpoint | Limit |
|---|---|
| POST /api/auth/login | 5 req / 15 min per IP |
| POST /api/auth/register | 3 req / hour per IP |
| POST device location push | 1 req / 5 sec per device token |
| All other routes | 200 req / min per IP |

Implementation: in-memory sliding window (upgradable to Redis).

## Security Headers (next.config)

```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(self)
```

## Secrets Management

- All secrets in `.env.local` (gitignored)
- Required variables documented in `.env.example`
- Never hardcoded; accessed only via `process.env`

## Consent Model

- A device **cannot** send location data unless `device.consentGranted === true`
- Consent can be revoked by the device or owner at any time
- All consent events are timestamped

## Known Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Device token theft | Short rotation, revocation endpoint |
| Replay attacks on location | Server-side timestamp deduplication |
| Enumeration via login errors | Generic "invalid credentials" message |
| XSS | HttpOnly cookies + CSP headers |
