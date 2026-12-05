import { RateLimitError } from '@/lib/types/api.types';

interface WindowEntry {
    count: number;
    resetAt: number;
}

// In-memory store — upgrade to Redis with ioredis for multi-instance
const store = new Map<string, WindowEntry>();
const MAX_STORE_SIZE = 10_000;

function pruneExpired(now: number) {
    for (const [k, entry] of store.entries()) {
        if (now > entry.resetAt) store.delete(k);
    }
}

export function rateLimit(key: string, limit: number, windowMs: number): void {
    // Disable rate limiting in test/development to avoid blocking local scripts
    if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') return;

    const now = Date.now();
    if (store.size > MAX_STORE_SIZE) {
        pruneExpired(now);
    }

    const entry = store.get(key);

    if (!entry || now > entry.resetAt) {
        store.set(key, { count: 1, resetAt: now + windowMs });
        return;
    }

    entry.count++;
    if (entry.count > limit) {
        throw new RateLimitError('Too many requests. Please try again later.');
    }
}

// Convenience wrappers
export function loginRateLimit(ip: string) {
    rateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
}

export function registerRateLimit(ip: string) {
    rateLimit(`register:${ip}`, 10, 60 * 60 * 1000);
}

export function locationPushRateLimit(token: string) {
    rateLimit(`location:${token}`, 60, 60 * 1000); // 60 per minute per device in dev
}
