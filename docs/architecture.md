# System Architecture — Mobile Number Tracker

## Overview

MobileTracker is a consent-based device location sharing platform. Users register, verify a mobile number, link a device, and share GPS location voluntarily. **A phone number alone cannot provide GPS location**; only a registered device that explicitly grants permission broadcasts its location.

---

## Architecture Layers

```
┌─────────────────────────────────────────────────────────┐
│                  Presentation Layer                      │
│  Next.js App Router Pages + React Components            │
│  (TailwindCSS, shadcn/ui, Leaflet Maps)                 │
├─────────────────────────────────────────────────────────┤
│                  API / Controller Layer                  │
│  Next.js Route Handlers  (/src/app/api/**)              │
│  Input validation (Zod) · Auth middleware               │
├─────────────────────────────────────────────────────────┤
│              Business Logic / Service Layer             │
│  /src/lib/services/**                                   │
│  Pure TypeScript — no HTTP, no DB calls                 │
├─────────────────────────────────────────────────────────┤
│           Data Access / Repository Layer                │
│  /src/lib/repositories/**                               │
│  Mongoose wrappers — isolated DB queries                │
├─────────────────────────────────────────────────────────┤
│                    Database Layer                       │
│  MongoDB (Mongoose ODM) + Redis (sessions / cache)      │
└─────────────────────────────────────────────────────────┘
```

---

## Folder Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── dashboard/page.tsx
│   │   ├── devices/
│   │   │   ├── page.tsx
│   │   │   └── add/page.tsx
│   │   ├── tracking/page.tsx
│   │   ├── history/page.tsx
│   │   ├── profile/page.tsx
│   │   └── privacy/page.tsx
│   ├── api/
│   │   ├── auth/
│   │   │   ├── register/route.ts
│   │   │   ├── login/route.ts
│   │   │   └── logout/route.ts
│   │   ├── devices/
│   │   │   ├── route.ts
│   │   │   └── [deviceId]/
│   │   │       ├── route.ts
│   │   │       ├── location/route.ts
│   │   │       └── consent/route.ts
│   │   ├── users/
│   │   │   └── profile/route.ts
│   │   ├── location/
│   │   │   └── history/route.ts
│   │   └── health/route.ts
│   ├── globals.css
│   └── layout.tsx
├── components/
│   ├── ui/           (shadcn primitives)
│   ├── layout/       (Sidebar, Header)
│   ├── devices/      (DeviceCard, DeviceList)
│   ├── map/          (TrackingMap, LocationMarker)
│   ├── auth/         (LoginForm, RegisterForm)
│   └── shared/       (LoadingSkeleton, ErrorBoundary, EmptyState)
├── lib/
│   ├── db/
│   │   └── mongoose.ts
│   ├── models/
│   │   ├── User.ts
│   │   ├── Device.ts
│   │   └── LocationEvent.ts
│   ├── repositories/
│   │   ├── user.repository.ts
│   │   ├── device.repository.ts
│   │   └── location.repository.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── device.service.ts
│   │   └── location.service.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   └── rateLimit.middleware.ts
│   ├── validations/
│   │   ├── auth.schema.ts
│   │   ├── device.schema.ts
│   │   └── location.schema.ts
│   ├── types/
│   │   ├── auth.types.ts
│   │   ├── device.types.ts
│   │   └── api.types.ts
│   └── utils/
│       ├── response.ts
│       ├── logger.ts
│       └── token.ts
├── hooks/
│   ├── useAuth.ts
│   ├── useDevices.ts
│   └── useLocation.ts
└── providers/
    ├── QueryProvider.tsx
    └── AuthProvider.tsx
```

---

## Real-Time Communication

- **Device → Server**: Device pushes GPS coords via Socket.IO or SSE
- **Server → Dashboard**: Server fans out location updates to authenticated owner sessions
- **Consent gate**: Server checks `device.consentGranted === true` before processing any location push

## Security Boundaries

| Concern | Solution |
|---|---|
| Auth | JWT (HttpOnly cookie) |
| CSRF | SameSite=Strict cookie |
| Rate limiting | In-memory / Redis token bucket |
| Input | Zod schemas on every route |
| Secrets | .env.local (never committed) |
| Device ownership | DB check: `device.userId === session.userId` |
