'use client';
import { useSyncExternalStore } from 'react';

const emptySubscribe = () => () => {};

/** SSR-safe browser origin reader without setState-in-effect. */
export function useOrigin(fallback = ''): string {
    return useSyncExternalStore(
        emptySubscribe,
        () => window.location.origin,
        () => fallback
    );
}
