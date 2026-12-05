'use client';
import { useQuery } from '@tanstack/react-query';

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
    const enabled = typeof lat === 'number' && typeof lng === 'number' && !Number.isNaN(lat) && !Number.isNaN(lng);

    return useQuery<GeocodeData | null>({
        queryKey: ['geocode', enabled ? lat!.toFixed(5) : null, enabled ? lng!.toFixed(5) : null],
        queryFn: async () => {
            const res = await fetch(`/api/location/geocode?lat=${lat}&lng=${lng}`);
            if (!res.ok) return null;
            const body = (await res.json()) as { data?: GeocodeData };
            return body.data ?? null;
        },
        enabled,
        staleTime: 5 * 60 * 1000,
        retry: false,
    });
}
