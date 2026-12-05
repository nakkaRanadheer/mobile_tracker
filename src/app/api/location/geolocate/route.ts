/**
 * POST /api/location/geolocate
 * GET  /api/location/geolocate
 *
 * Uses Google Geolocation API (when GOOGLE_MAPS_API_KEY / NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set)
 * to estimate device coordinates from Wi-Fi access points, cell towers, or IP (`considerIp: true`).
 * Falls back to ip-api.com if no Google key is configured or if Google Geolocation fails.
 */
import { NextRequest, NextResponse } from 'next/server';
import { errorResponse, handleApiError, successResponse } from '@/lib/utils/response';
import { logger } from '@/lib/utils/logger';

const EXTERNAL_TIMEOUT_MS = 8000;

export interface GeolocateResult {
    lat: number;
    lng: number;
    accuracy: number;
    provider: 'google-geolocation' | 'ip-api';
    city?: string;
    region?: string;
    country?: string;
    isp?: string;
}

function getGoogleServerKey(): string {
    return (
        process.env.GOOGLE_MAPS_API_KEY?.trim() ||
        process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ||
        ''
    );
}

async function geolocateWithGoogle(
    body: Record<string, unknown>,
    apiKey: string
): Promise<GeolocateResult> {
    const res = await fetch(
        `https://www.googleapis.com/geolocation/v1/geolocate?key=${encodeURIComponent(apiKey)}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ considerIp: true, ...body }),
            signal: AbortSignal.timeout(EXTERNAL_TIMEOUT_MS),
        }
    );

    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Google Geolocation HTTP ${res.status}: ${text}`);
    }

    const data = (await res.json()) as {
        location?: { lat?: number; lng?: number };
        accuracy?: number;
    };

    if (
        typeof data.location?.lat !== 'number' ||
        typeof data.location?.lng !== 'number' ||
        !Number.isFinite(data.location.lat) ||
        !Number.isFinite(data.location.lng)
    ) {
        throw new Error('Google Geolocation returned invalid coordinates');
    }

    return {
        lat: data.location.lat,
        lng: data.location.lng,
        accuracy: typeof data.accuracy === 'number' && Number.isFinite(data.accuracy) ? data.accuracy : 1000,
        provider: 'google-geolocation',
    };
}

async function geolocateWithIp(req: NextRequest): Promise<GeolocateResult> {
    const ip =
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
        req.headers.get('x-real-ip') ??
        '8.8.8.8';

    const res = await fetch(
        `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,message,country,regionName,city,lat,lon,isp`,
        {
            next: { revalidate: 60 },
            signal: AbortSignal.timeout(EXTERNAL_TIMEOUT_MS),
        }
    );
    if (!res.ok) {
        throw new Error(`IP geolocation HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
        status: string;
        message?: string;
        country?: string;
        regionName?: string;
        city?: string;
        lat?: number;
        lon?: number;
        isp?: string;
    };

    if (data.status !== 'success' || typeof data.lat !== 'number' || typeof data.lon !== 'number') {
        throw new Error(data.message ?? 'IP geolocation failed');
    }

    return {
        lat: data.lat,
        lng: data.lon,
        accuracy: 5000,
        provider: 'ip-api',
        city: data.city,
        region: data.regionName,
        country: data.country,
        isp: data.isp,
    };
}

async function handleGeolocate(req: NextRequest, body: Record<string, unknown>) {
    try {
        const googleKey = getGoogleServerKey();

        if (googleKey) {
            try {
                const result = await geolocateWithGoogle(body, googleKey);
                return successResponse(result, 'Location estimated');
            } catch (err) {
                logger.warn('Geolocate Google fallback to IP', err);
            }
        }

        try {
            const fallback = await geolocateWithIp(req);
            return successResponse(fallback, 'Location estimated via IP');
        } catch (err) {
            logger.error('Geolocate service failed', err);
            return errorResponse('Geolocation service unavailable', 'SERVICE_UNAVAILABLE', 503);
        }
    } catch (err) {
        return handleApiError(err);
    }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    return handleGeolocate(req, body);
}

export async function GET(req: NextRequest): Promise<NextResponse> {
    return handleGeolocate(req, {});
}
