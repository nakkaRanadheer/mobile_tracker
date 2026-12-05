import { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/lib/types/api.types';

/**
 * Extract a human-readable message from Axios, Fetch, Geolocation, or unknown errors.
 */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
    if (error instanceof AxiosError) {
        const data = error.response?.data as Partial<ApiErrorResponse> | undefined;
        const firstDetail = data?.error?.details?.find((d) => d.message)?.message;
        if (firstDetail && data?.message === 'Validation failed') {
            return firstDetail;
        }
        if (data?.message) return data.message;

        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
            return 'Request timed out. Please try again.';
        }
        if (error.code === 'ERR_NETWORK' || !error.response) {
            return 'Network error. Please check your internet connection.';
        }
        if (error.response.status === 429) {
            return 'Too many requests. Please wait a moment and try again.';
        }
        if (error.response.status >= 500) {
            return 'Server error. Please try again in a moment.';
        }
        if (error.message) return error.message;
    }

    if (typeof error === 'object' && error !== null && 'code' in error && 'PERMISSION_DENIED' in error) {
        const geoErr = error as GeolocationPositionError;
        if (geoErr.code === 1) return 'Location permission was denied.';
        if (geoErr.code === 2) return 'Location information is unavailable.';
        if (geoErr.code === 3) return 'Location request timed out.';
    }

    if (error instanceof Error && error.message) {
        return error.message;
    }

    if (typeof error === 'object' && error !== null && 'message' in error) {
        const msg = (error as { message?: unknown }).message;
        if (typeof msg === 'string' && msg.trim()) return msg;
    }

    if (typeof error === 'string' && error.trim()) {
        return error;
    }

    return fallback;
}

/** Parse JSON from a Fetch Response safely without throwing on malformed payloads. */
export async function parseJsonSafely<T>(res: Response, fallback: T): Promise<T> {
    try {
        return (await res.json()) as T;
    } catch {
        return fallback;
    }
}

/** Copy text to clipboard safely, returning true on success or false if blocked. */
export async function copyTextSafely(text: string): Promise<boolean> {
    try {
        if (!navigator?.clipboard?.writeText) return false;
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
}
