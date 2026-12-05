/**
 * POST /api/location/geolocate
 * GET  /api/location/geolocate
 *
 * Uses Google Geolocation API (when GOOGLE_MAPS_API_KEY / NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set)
 * to estimate device coordinates from Wi-Fi access points, cell towers, or IP (`considerIp: true`).
 * Falls back to ip-api.com if no Google key is configured or if Google Geolocation fails.
 */
import { NextRequest, NextResponse } from 'next/server';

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
        }
    );

    if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Google Geolocation HTTP ${res.status}: ${text}`);
    }

    const data = (await res.json()) as {
        location: { lat: number; lng: number };
        accuracy: number;
    };

    return {
        lat: data.location.lat,
        lng: data.location.lng,
        accuracy: data.accuracy,
        provider: 'google-geolocation',
    };
}

async function geolocateWithIp(req: NextRequest): Promise<GeolocateResult> {
    const ip =
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
        req.headers.get('x-real-ip') ??
        '8.8.8.8';

    const res = await fetch(
        `http://ip-api.com/json/${ip}?fields=status,message,country,regionName,city,lat,lon,isp`,
        { next: { revalidate: 60 } }
    );
    const data = (await res.json()) as {
        status: string;
        message?: string;
        country?: string;
        regionName?: string;
        city?: string;
        lat: number;
        lon: number;
        isp?: string;
    };

    if (data.status !== 'success') {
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
    const googleKey = getGoogleServerKey();

    if (googleKey) {
        try {
            const result = await geolocateWithGoogle(body, googleKey);
            return NextResponse.json({ success: true, data: result });
        } catch (err) {
            console.warn('[Geolocate][Google fallback to IP]', err);
        }
    }

    try {
        const fallback = await geolocateWithIp(req);
        return NextResponse.json({ success: true, data: fallback });
    } catch (err) {
        console.error('[Geolocate]', err);
        return NextResponse.json(
            { success: false, message: 'Geolocation service unavailable' },
            { status: 503 }
        );
    }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    return handleGeolocate(req, body);
}

export async function GET(req: NextRequest): Promise<NextResponse> {
    return handleGeolocate(req, {});
}
