/**
 * GET /api/location/geocode?lat=28.6139&lng=77.2090
 * GET /api/location/geocode?address=Connaught+Place+New+Delhi
 *
 * Geocoding proxy — converts lat/lng to a human-readable address (reverse),
 * or an address/place query to coordinates (forward).
 *
 * Provider priority:
 *  1. Google Maps Geocoding API (when GOOGLE_MAPS_API_KEY or NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set)
 *  2. OpenStreetMap Nominatim (free fallback when no Google key is configured or on Google error)
 */
import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, handleApiError, successResponse } from '@/lib/utils/response';
import { logger } from '@/lib/utils/logger';

const EXTERNAL_TIMEOUT_MS = 8000;

export interface GeocodeResult {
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

interface GoogleAddressComponent {
    long_name: string;
    short_name: string;
    types: string[];
}

interface GoogleGeocodeResponse {
    status: string;
    error_message?: string;
    results: Array<{
        place_id: string;
        formatted_address: string;
        address_components: GoogleAddressComponent[];
        geometry: {
            location: { lat: number; lng: number };
        };
    }>;
}

function getGoogleServerKey(): string {
    return (
        process.env.GOOGLE_MAPS_API_KEY?.trim() ||
        process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ||
        ''
    );
}

function pickComponent(components: GoogleAddressComponent[], types: string[]): string {
    for (const type of types) {
        const match = components.find((c) => c.types.includes(type));
        if (match?.long_name) return match.long_name;
    }
    return '';
}

function mapGoogleResult(
    item: GoogleGeocodeResponse['results'][number],
    fallbackLat?: number,
    fallbackLng?: number
): GeocodeResult {
    const comps = item.address_components ?? [];
    return {
        lat: fallbackLat ?? item.geometry.location.lat,
        lng: fallbackLng ?? item.geometry.location.lng,
        display: item.formatted_address,
        road: pickComponent(comps, ['route', 'street_address', 'premise']),
        suburb: pickComponent(comps, ['sublocality_level_1', 'sublocality', 'neighborhood']),
        city: pickComponent(comps, ['locality', 'administrative_area_level_2', 'administrative_area_level_3']),
        state: pickComponent(comps, ['administrative_area_level_1']),
        country: pickComponent(comps, ['country']),
        postcode: pickComponent(comps, ['postal_code']),
        placeId: item.place_id,
        provider: 'google',
    };
}

async function geocodeWithGoogle(
    params: { lat: number; lng: number } | { address: string },
    apiKey: string
): Promise<GeocodeResult | null> {
    const qs =
        'address' in params
            ? `address=${encodeURIComponent(params.address)}`
            : `latlng=${params.lat},${params.lng}`;

    const url = `https://maps.googleapis.com/maps/api/geocode/json?${qs}&language=en&key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(EXTERNAL_TIMEOUT_MS),
    });
    if (!res.ok) {
        throw new Error(`Google Geocoding HTTP ${res.status}`);
    }

    const data = (await res.json()) as GoogleGeocodeResponse;
    if (data.status === 'ZERO_RESULTS' || data.results.length === 0) {
        return null;
    }
    if (data.status !== 'OK') {
        throw new Error(`Google Geocoding ${data.status}: ${data.error_message ?? 'Unknown error'}`);
    }

    return mapGoogleResult(
        data.results[0],
        'lat' in params ? params.lat : undefined,
        'lng' in params ? params.lng : undefined
    );
}

async function reverseWithNominatim(lat: number, lng: number): Promise<GeocodeResult> {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=jsonv2`;
    const res = await fetch(url, {
        headers: {
            'User-Agent': 'MobileTracker/1.0 (consent-based tracking app)',
            'Accept-Language': 'en',
        },
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(EXTERNAL_TIMEOUT_MS),
    });

    if (!res.ok) throw new Error(`Nominatim returned ${res.status}`);

    const data = (await res.json()) as {
        display_name?: string;
        address?: {
            road?: string;
            suburb?: string;
            neighbourhood?: string;
            city?: string;
            town?: string;
            village?: string;
            county?: string;
            state?: string;
            country?: string;
            postcode?: string;
        };
    };

    const a = data.address ?? {};
    return {
        lat,
        lng,
        display: data.display_name ?? `${lat}, ${lng}`,
        road: a.road ?? '',
        suburb: a.suburb ?? a.neighbourhood ?? '',
        city: a.city ?? a.town ?? a.village ?? a.county ?? '',
        state: a.state ?? '',
        country: a.country ?? '',
        postcode: a.postcode ?? '',
        provider: 'nominatim',
    };
}

async function forwardWithNominatim(address: string): Promise<GeocodeResult | null> {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=jsonv2&addressdetails=1&limit=1`;
    const res = await fetch(url, {
        headers: {
            'User-Agent': 'MobileTracker/1.0 (consent-based tracking app)',
            'Accept-Language': 'en',
        },
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(EXTERNAL_TIMEOUT_MS),
    });

    if (!res.ok) throw new Error(`Nominatim search returned ${res.status}`);

    const items = (await res.json()) as Array<{
        lat: string;
        lon: string;
        display_name: string;
        address?: {
            road?: string;
            suburb?: string;
            neighbourhood?: string;
            city?: string;
            town?: string;
            village?: string;
            county?: string;
            state?: string;
            country?: string;
            postcode?: string;
        };
    }>;

    if (!Array.isArray(items) || !items.length) return null;
    const item = items[0];
    const parsedLat = parseFloat(item.lat);
    const parsedLng = parseFloat(item.lon);
    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) return null;

    const a = item.address ?? {};
    return {
        lat: parsedLat,
        lng: parsedLng,
        display: item.display_name,
        road: a.road ?? '',
        suburb: a.suburb ?? a.neighbourhood ?? '',
        city: a.city ?? a.town ?? a.village ?? a.county ?? '',
        state: a.state ?? '',
        country: a.country ?? '',
        postcode: a.postcode ?? '',
        provider: 'nominatim',
    };
}

export async function GET(req: NextRequest): Promise<NextResponse> {
    try {
        const address = req.nextUrl.searchParams.get('address')?.trim();
        const lat = req.nextUrl.searchParams.get('lat');
        const lng = req.nextUrl.searchParams.get('lng');
        const googleKey = getGoogleServerKey();

        if (address) {
            try {
                if (googleKey) {
                    try {
                        const result = await geocodeWithGoogle({ address }, googleKey);
                        if (result) return successResponse(result, 'Address geocoded');
                    } catch (err) {
                        logger.warn('Geocode Google forward fallback', err);
                    }
                }

                const nom = await forwardWithNominatim(address);
                if (!nom) {
                    return errorResponse('Address not found', 'NOT_FOUND', 404);
                }
                return successResponse(nom, 'Address geocoded');
            } catch (err) {
                logger.error('Geocode forward lookup failed', err);
                return errorResponse('Geocoding service unavailable', 'SERVICE_UNAVAILABLE', 503);
            }
        }

        if (!lat || !lng) {
            return errorResponse('Either lat & lng or address is required', 'VALIDATION_ERROR', 400);
        }

        const latN = parseFloat(lat);
        const lngN = parseFloat(lng);

        if (Number.isNaN(latN) || Number.isNaN(lngN) || latN < -90 || latN > 90 || lngN < -180 || lngN > 180) {
            return errorResponse(
                'lat (-90..90) and lng (-180..180) must be valid numbers',
                'VALIDATION_ERROR',
                400
            );
        }

        if (googleKey) {
            try {
                const googleResult = await geocodeWithGoogle({ lat: latN, lng: lngN }, googleKey);
                if (googleResult) {
                    return successResponse(googleResult, 'Coordinates reverse-geocoded');
                }
            } catch (err) {
                logger.warn('Geocode Google reverse fallback', err);
            }
        }

        try {
            const result = await reverseWithNominatim(latN, lngN);
            return successResponse(result, 'Coordinates reverse-geocoded');
        } catch (err) {
            logger.error('Geocode reverse lookup failed', err);
            return NextResponse.json(
                {
                    success: false,
                    message: 'Reverse geocoding service unavailable',
                    error: { code: 'SERVICE_UNAVAILABLE', details: [] },
                    data: {
                        lat: latN,
                        lng: lngN,
                        display: `${latN.toFixed(4)}, ${lngN.toFixed(4)}`,
                        road: '',
                        suburb: '',
                        city: '',
                        state: '',
                        country: '',
                        postcode: '',
                        provider: 'fallback',
                    } satisfies GeocodeResult,
                },
                { status: 200 }
            );
        }
    } catch (err) {
        return handleApiError(err);
    }
}
