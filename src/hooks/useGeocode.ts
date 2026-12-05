'use client';
import { useQuery } from '@tanstack/react-query';
import { parseJsonSafely } from '@/lib/utils/errorMessage';

export interface GeocodeData {
    lat: number;
    lng: number;
    display: string;
    road: string;
    suburb: string;
    city: string;
    state: string;
    country: string;
    postcode: string;
    placeId?: string;
    provider: 'google' | 'nominatim' | 'fallback';
}

/** Reverse-geocode coordinates via /api/location/geocode (Google Geocoding API with Nominatim fallback). */
export function useReverseGeocode(lat?: number | null, lng?: number | null) {
    const enabled =
        typeof lat === 'number' &&
        typeof lng === 'number' &&
        Number.isFinite(lat) &&
        Number.isFinite(lng);

    return useQuery<GeocodeData | null>({
        queryKey: ['geocode', enabled ? lat!.toFixed(5) : null, enabled ? lng!.toFixed(5) : null],
        queryFn: async ({ signal }) => {
            try {
                const res = await fetch(`/api/location/geocode?lat=${lat}&lng=${lng}`, { signal });
                if (!res.ok) return null;
                const body = await parseJsonSafely<{ data?: GeocodeData }>(res, {});
                return body.data ?? null;
            } catch (err) {
                if (err instanceof DOMException && err.name === 'AbortError') throw err;
                return null;
            }
        },
        enabled,
        staleTime: 5 * 60 * 1000,
        retry: false,
    });
}
