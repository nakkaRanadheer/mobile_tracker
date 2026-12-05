# Development Plan — Mobile Number Tracker

## Phase Checklist

### ✅ Phase 1 — Analysis & Architecture
- [x] Requirements analysis
- [x] System architecture (docs/architecture.md)
- [x] Database design (docs/database-design.md)
- [x] API specification (docs/api-specification.md)
- [x] Security plan (docs/security.md)

### ✅ Phase 2 — Project Setup
- [x] Next.js App Router + TypeScript
- [x] TailwindCSS + shadcn/ui
- [x] ESLint + Prettier
- [x] Environment variables
- [x] MongoDB/Mongoose connection utility
- [x] JWT utilities
- [x] Error handling + response helpers
- [x] Logger

### 🔄 Phase 3 — Backend Implementation
- [ ] Auth service + routes (register, login, logout)
- [ ] User model + repository
- [ ] Device model + repository + service + routes
- [ ] Location model + repository + service + routes
- [ ] OTP model (phone verification — mock SMS provider)
- [ ] Auth middleware
- [ ] Rate limiting middleware
- [ ] Health check endpoint

### 🔄 Phase 4 — Frontend Implementation
- [ ] Design system (globals.css, cn utility)
- [ ] Auth pages (Login, Register)
- [ ] Dashboard layout (Sidebar, Header)
- [ ] Dashboard home
- [ ] Devices list + Add Device
- [ ] Tracking Map (Leaflet)
- [ ] Location History
- [ ] Profile Settings
- [ ] Privacy Settings

### 🔄 Phase 5 — Integration
- [ ] TanStack Query setup + QueryProvider
- [ ] API client (axios instance with interceptors)
- [ ] Auth context + provider
- [ ] Real-time location via SSE
- [ ] Map markers + live updates

### 🔄 Phase 6 — Testing
- [ ] Auth tests
- [ ] Device ownership tests
- [ ] Location access tests

### 🔄 Phase 7 — Production Readiness
- [ ] Security headers in next.config
- [ ] Docker + docker-compose
- [ ] .env.example
- [ ] README with deployment instructions

## Assumptions

1. **SMS verification** — No real SMS provider credentials available. A mock OTP service logs the code to the server console. In production, replace with Twilio/AWS SNS.
2. **Redis** — Rate limiting uses in-memory store by default. Set `REDIS_URL` env var to enable Redis.
3. **Device SDK** — The "device" is any browser or mobile app that calls `POST /api/devices/:id/location` with the device token. A simple web page client is included.
4. **Maps** — Leaflet with OpenStreetMap tiles (no API key required).
