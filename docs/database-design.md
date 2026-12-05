# Database Design — Mobile Number Tracker

## Technology: MongoDB + Mongoose ODM

---

## Collections

### 1. `users`

```typescript
{
  _id: ObjectId,
  name: string,               // Display name
  email: string,              // Unique, lowercase
  passwordHash: string,       // bcrypt hash
  phone: string | null,       // Verified mobile number
  phoneVerified: boolean,     // OTP confirmation flag
  role: 'user' | 'admin',
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**: `email` (unique), `phone`

---

### 2. `devices`

```typescript
{
  _id: ObjectId,
  userId: ObjectId,           // Ref → users._id (owner)
  name: string,               // Human-friendly label eg. "My iPhone"
  token: string,              // Unique UUID — device authenticates with this
  consentGranted: boolean,    // Must be true before location is accepted
  consentAt: Date | null,     // When consent was last granted
  lastSeen: Date | null,      // Last successful location push
  isActive: boolean,
  platform: 'ios' | 'android' | 'web' | 'other',
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes**: `userId`, `token` (unique)

---

### 3. `location_events`

```typescript
{
  _id: ObjectId,
  deviceId: ObjectId,         // Ref → devices._id
  userId: ObjectId,           // Denormalized for fast owner queries
  latitude: number,
  longitude: number,
  accuracy: number | null,    // meters
  altitude: number | null,    // meters
  speed: number | null,       // m/s
  heading: number | null,     // degrees
  timestamp: Date,            // Client-reported time
  createdAt: Date             // Server-received time
}
```

**Indexes**: `deviceId + timestamp` (compound, descending), `userId + timestamp`
**TTL Index**: `createdAt` — auto-delete after 90 days

---

### 4. `otp_codes` (ephemeral)

```typescript
{
  _id: ObjectId,
  userId: ObjectId,
  phone: string,
  code: string,               // 6-digit hashed OTP
  expiresAt: Date,            // TTL — 10 minutes
  used: boolean
}
```

**TTL Index**: `expiresAt`

---

## Relationships

```
users  1 ──< devices  1 ──< location_events
users  1 ──< otp_codes
```

---

## Data Retention Policy

- **Location events**: 90 days (TTL index)
- **OTP codes**: 10 minutes (TTL index)
- **User data**: Until account deletion
