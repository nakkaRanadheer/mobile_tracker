import { AxiosError } from 'axios';

/** Extract a human-readable message from Axios, Fetch, or unknown errors. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
    if (error instanceof AxiosError) {
        const data = error.response?.data as { message?: string } | undefined;
        if (data?.message) return data.message;
        if (error.message) return error.message;
    }
    if (error instanceof Error && error.message) {
        return error.message;
    }
    if (typeof error === 'object' && error !== null && 'message' in error) {
        const msg = (error as { message?: unknown }).message;
        if (typeof msg === 'string' && msg) return msg;
    }
    return fallback;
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
