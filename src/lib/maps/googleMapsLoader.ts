/**
 * Singleton loader for Google Maps JavaScript API v3.
 * Handles script injection, deduplication, and authentication failure detection.
 */

import type { GoogleMapsNamespace } from '@/types/google-maps';

let loadPromise: Promise<GoogleMapsNamespace> | null = null;
let loadedKey = '';

const authListeners = new Set<() => void>();

export function onGoogleMapsAuthFailure(cb: () => void): () => void {
    authListeners.add(cb);
    return () => {
        authListeners.delete(cb);
    };
}

export function loadGoogleMaps(apiKey: string): Promise<GoogleMapsNamespace> {
    if (typeof window === 'undefined') {
        return Promise.reject(new Error('Google Maps can only be loaded in the browser'));
    }

    const key = apiKey.trim();
    if (!key) {
        return Promise.reject(new Error('Missing Google Maps API key'));
    }

    if (window.google?.maps && loadedKey === key) {
        return Promise.resolve(window.google.maps);
    }

    if (loadPromise && loadedKey === key) {
        return loadPromise;
    }

    loadedKey = key;

    loadPromise = new Promise((resolve, reject) => {
        // Attach global auth failure hook before loading script
        window.gm_authFailure = () => {
            authListeners.forEach((cb) => cb());
            reject(new Error('Google Maps authentication failed — check API key, billing, and allowed HTTP referrers.'));
        };

        const existing = document.querySelector<HTMLScriptElement>('script[data-google-maps-loader="true"]');
        if (existing) {
            if (window.google?.maps) {
                resolve(window.google.maps);
                return;
            }
            existing.addEventListener('load', () => {
                if (window.google?.maps) resolve(window.google.maps);
                else reject(new Error('Google Maps failed to initialize'));
            });
            existing.addEventListener('error', () => reject(new Error('Failed to load Google Maps script')));
            return;
        }

        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly`;
        script.async = true;
        script.defer = true;
        script.dataset.googleMapsLoader = 'true';

        script.onload = () => {
            if (window.google?.maps) {
                resolve(window.google.maps);
            } else {
                loadPromise = null;
                reject(new Error('Google Maps loaded without google.maps namespace'));
            }
        };

        script.onerror = () => {
            loadPromise = null;
            reject(new Error('Network error loading Google Maps JavaScript API'));
        };

        document.head.appendChild(script);
    });

    return loadPromise;
}
