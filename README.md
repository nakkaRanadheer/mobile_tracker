# MobileTracker 📡

A **consent-based**, privacy-first device location tracking application built with Next.js 16, TypeScript, MongoDB, and Leaflet.

> **Important**: A phone number alone cannot provide GPS location. Only a registered device that explicitly grants permission broadcasts its location.

---

## Features

- 🔐 JWT-based authentication (HttpOnly cookie)
- 📱 Device registration with unique bearer tokens
- ✅ Explicit consent model — no tracking without device permission
- 🗺 Live tracking map with Leaflet + dark CARTO tiles
- 📋 90-day location history with polyline visualization
- 🔒 Privacy settings per device
- ⚡ TanStack Query with 10-second polling
- 🛡 Security headers + rate limiting

---

## Quick Start

### Prerequisites

- Node.js 20+
- MongoDB (local or Atlas)

### 1. Clone and install

```bash
cd mobile_tracker
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
# Edit .env.local with your MongoDB URI and JWT secret
```

### 3. Run dev server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

---

## Docker

```bash
docker-compose up --build
```

---

## Location Push API

After registering a device, use its token to push location:

```bash
curl -X POST http://localhost:3000/api/location/push \
  -H "Authorization: Bearer <device-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "latitude": 28.6139,
    "longitude": 77.2090,
    "accuracy": 15,
    "timestamp": "2026-11-02T14:00:00.000Z"
  }'
```

---

## Architecture

See [docs/architecture.md](docs/architecture.md) for full system design.

| Layer | Technology |
|---|---|
| Frontend | Next.js App Router, TypeScript, Tailwind, Leaflet |
| Backend | Next.js Route Handlers, Zod, JWT |
| Database | MongoDB + Mongoose, TTL indexes |
| State | TanStack Query |
| Auth | HttpOnly JWT cookie |

---

## API Endpoints

See [docs/api-specification.md](docs/api-specification.md) for full API spec.

| Method | Path | Description |
|---|---|---|
| POST | /api/auth/register | Register account |
| POST | /api/auth/login | Login |
| POST | /api/auth/logout | Logout |
| GET | /api/auth/me | Current user |
| GET | /api/devices | List devices |
| POST | /api/devices | Add device |
| POST | /api/devices/:id/consent | Toggle consent |
| GET | /api/devices/:id/location | Last location |
| POST | /api/location/push | Push location (device token) |
| GET | /api/location/history | Location history |
| GET | /api/health | Health check |

---

## Security

See [docs/security.md](docs/security.md) for security details.
